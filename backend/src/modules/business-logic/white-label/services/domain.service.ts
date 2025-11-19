import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  Inject,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import * as dns from 'dns';
import { promisify } from 'util';
import {
  CustomDomain,
  DomainStatus,
  DNSRecord,
  DNSRecordType,
} from '../../white-label/entities/domain.entity';

const resolveTxt = promisify(dns.resolveTxt);
const resolveCname = promisify(dns.resolveCname);
const resolveA = promisify(dns.resolveA);

/**
 * Domain Management Service
 * Handles custom domains, DNS verification, and SSL certificates
 */
@Injectable()
export class DomainService {
  private readonly logger = new Logger(DomainService.name);
  private readonly CACHE_PREFIX = 'domain';
  private readonly CACHE_TTL = 3600; // 1 hour

  constructor(
    @InjectRepository(CustomDomain)
    private domainRepository: Repository<CustomDomain>,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  /**
   * Get all custom domains for tenant
   */
  async getAllDomains(tenantId: string) {
    const domains = await this.domainRepository.find({
      where: { tenantId },
      order: { addedAt: 'DESC' },
    });

    return domains;
  }

  /**
   * Get domain by ID
   */
  async getDomainById(tenantId: string, domainId: string) {
    const domain = await this.domainRepository.findOne({
      where: { id: domainId, tenantId },
    });

    if (!domain) {
      throw new NotFoundException('Domain not found');
    }

    return domain;
  }

  /**
   * Add custom domain
   */
  async addCustomDomain(
    tenantId: string,
    domain: string,
    subdomain?: string,
    isPrimary: boolean = false,
    verificationMethod: 'txt' | 'cname' = 'cname',
  ) {
    this.logger.log(`Adding custom domain ${domain} for tenant ${tenantId}`);

    // Validate domain format
    this.validateDomainFormat(domain);

    // Check if domain is already in use
    const existing = await this.domainRepository.findOne({
      where: { domain },
    });

    if (existing && existing.tenantId !== tenantId) {
      throw new BadRequestException('Domain already in use');
    }

    const fullDomain = subdomain ? `${subdomain}.${domain}` : domain;
    const verificationToken = this.generateVerificationToken();

    // If setting as primary, unset other primary domains
    if (isPrimary) {
      await this.domainRepository.update(
        { tenantId, isPrimary: true },
        { isPrimary: false },
      );
    }

    const newDomain = this.domainRepository.create({
      tenantId,
      domain,
      subdomain,
      fullDomain,
      status: DomainStatus.PENDING,
      isPrimary,
      verificationMethod,
      verificationToken,
      dnsRecords: this.generateDNSRecords(fullDomain, verificationToken, verificationMethod),
    });

    const saved = await this.domainRepository.save(newDomain);
    await this.invalidateCache(tenantId);

    return {
      domain: saved,
      verificationInstructions: this.getVerificationInstructions(
        fullDomain,
        verificationMethod,
        verificationToken,
      ),
      dnsRecords: saved.dnsRecords,
    };
  }

  /**
   * Remove custom domain
   */
  async removeCustomDomain(tenantId: string, domainId: string) {
    this.logger.log(`Removing domain ${domainId} for tenant ${tenantId}`);

    const domain = await this.getDomainById(tenantId, domainId);

    // Cannot remove primary domain
    if (domain.isPrimary) {
      throw new BadRequestException('Cannot remove primary domain. Set another domain as primary first.');
    }

    await this.domainRepository.remove(domain);
    await this.invalidateCache(tenantId);

    return { success: true };
  }

  /**
   * Verify domain ownership
   */
  async verifyDomain(tenantId: string, domainId: string) {
    this.logger.log(`Verifying domain ${domainId} for tenant ${tenantId}`);

    const domain = await this.getDomainById(tenantId, domainId);

    if (domain.status === DomainStatus.VERIFIED || domain.status === DomainStatus.ACTIVE) {
      return { domain, verified: true };
    }

    try {
      domain.status = DomainStatus.VERIFYING;
      await this.domainRepository.save(domain);

      const verified = await this.performDNSVerification(
        domain.fullDomain,
        domain.verificationMethod,
        domain.verificationToken,
      );

      if (verified) {
        domain.status = DomainStatus.VERIFIED;
        domain.verifiedAt = new Date();

        // Attempt to get SSL certificate status
        domain.metadata = {
          ...(domain.metadata || {}),
          sslCheckDate: new Date(),
        };
      } else {
        domain.status = DomainStatus.FAILED;
      }

      const saved = await this.domainRepository.save(domain);
      await this.invalidateCache(tenantId);

      return {
        domain: saved,
        verified,
        result: {
          domain: domain.fullDomain,
          verified,
          dnsRecordsFound: domain.dnsRecords || [],
        },
      };
    } catch (error) {
      this.logger.error(`Domain verification failed: ${error.message}`);
      domain.status = DomainStatus.FAILED;
      domain.metadata = {
        ...(domain.metadata || {}),
        lastError: error.message,
      };
      await this.domainRepository.save(domain);

      return {
        domain,
        verified: false,
        result: {
          domain: domain.fullDomain,
          verified: false,
          errors: [error.message],
        },
      };
    }
  }

  /**
   * Set primary domain
   */
  async setPrimaryDomain(tenantId: string, domainId: string) {
    this.logger.log(`Setting primary domain ${domainId} for tenant ${tenantId}`);

    const domain = await this.getDomainById(tenantId, domainId);

    if (domain.status !== DomainStatus.VERIFIED && domain.status !== DomainStatus.ACTIVE) {
      throw new BadRequestException('Domain must be verified before setting as primary');
    }

    // Unset other primary domains
    await this.domainRepository.update(
      { tenantId, isPrimary: true },
      { isPrimary: false },
    );

    // Set this domain as primary
    domain.isPrimary = true;
    const saved = await this.domainRepository.save(domain);
    await this.invalidateCache(tenantId);

    return saved;
  }

  /**
   * Check domain health
   */
  async checkDomainHealth(tenantId: string, domainId: string) {
    const domain = await this.getDomainById(tenantId, domainId);

    const health = {
      domain: domain.fullDomain,
      valid: domain.status === DomainStatus.ACTIVE || domain.status === DomainStatus.VERIFIED,
      errors: [] as string[],
      dnsPropagated: false,
      sslValid: false,
    };

    try {
      // Check DNS records
      const aRecords = await resolveA(domain.fullDomain).catch(() => []);
      health.dnsPropagated = aRecords.length > 0;

      if (!health.dnsPropagated) {
        health.errors.push('DNS records not found or not propagated yet');
      }
    } catch (error) {
      health.errors.push(`DNS check failed: ${error.message}`);
    }

    // Check SSL certificate
    if (domain.sslCertificate) {
      const now = new Date();
      if (domain.sslCertificate.validTo > now) {
        health.sslValid = true;
      } else {
        health.errors.push('SSL certificate expired');
      }

      // Warn if expiring soon (30 days)
      const thirtyDaysFromNow = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      if (domain.sslCertificate.validTo < thirtyDaysFromNow) {
        health.errors.push('SSL certificate expiring soon');
      }
    }

    domain.lastCheckedAt = new Date();
    await this.domainRepository.save(domain);

    return health;
  }

  /**
   * Get DNS configuration guide
   */
  getDNSConfiguration(domain: CustomDomain) {
    return {
      domain: domain.fullDomain,
      verificationMethod: domain.verificationMethod,
      records: domain.dnsRecords,
      instructions: this.getVerificationInstructions(
        domain.fullDomain,
        domain.verificationMethod,
        domain.verificationToken,
      ),
    };
  }

  // Private helper methods

  private validateDomainFormat(domain: string) {
    const domainRegex = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i;

    if (!domainRegex.test(domain)) {
      throw new BadRequestException('Invalid domain format');
    }
  }

  private generateVerificationToken(): string {
    return `v${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateDNSRecords(
    domain: string,
    token: string,
    method: 'txt' | 'cname',
  ): DNSRecord[] {
    if (method === 'txt') {
      return [
        {
          type: DNSRecordType.TXT,
          name: domain,
          value: token,
          ttl: 3600,
        },
      ];
    } else {
      // CNAME verification
      return [
        {
          type: DNSRecordType.CNAME,
          name: domain,
          value: `${token}.domains.example.com`,
          ttl: 3600,
        },
      ];
    }
  }

  private async performDNSVerification(
    domain: string,
    method: 'txt' | 'cname',
    token: string,
  ): Promise<boolean> {
    try {
      if (method === 'txt') {
        const records = await resolveTxt(domain);
        return records.some((record) => record.some((r) => r.includes(token)));
      } else {
        const records = await resolveCname(domain);
        return records.some((r) => r.includes(token));
      }
    } catch (error) {
      this.logger.warn(`DNS verification check failed: ${error.message}`);
      return false;
    }
  }

  private getVerificationInstructions(
    domain: string,
    method: 'txt' | 'cname',
    token: string,
  ): string {
    if (method === 'txt') {
      return `Add a TXT record to your DNS provider:

Domain: ${domain}
Type: TXT
Value: ${token}
TTL: 3600

Changes may take up to 48 hours to propagate.`;
    } else {
      return `Add a CNAME record to your DNS provider:

Domain: ${domain}
Type: CNAME
Value: ${token}.domains.example.com
TTL: 3600

Changes may take up to 48 hours to propagate.`;
    }
  }

  private async invalidateCache(tenantId: string) {
    await this.cacheManager.del(`${this.CACHE_PREFIX}:${tenantId}`);
  }
}
