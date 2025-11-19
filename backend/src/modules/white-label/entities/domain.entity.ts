import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export enum DomainStatus {
  PENDING = 'PENDING',
  VERIFYING = 'VERIFYING',
  VERIFIED = 'VERIFIED',
  FAILED = 'FAILED',
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
}

export enum DNSRecordType {
  A = 'A',
  AAAA = 'AAAA',
  CNAME = 'CNAME',
  TXT = 'TXT',
  MX = 'MX',
}

export interface DNSRecord {
  type: DNSRecordType;
  name: string;
  value: string;
  ttl: number;
  priority?: number;
}

export interface SSLCertificate {
  id: string;
  domain: string;
  issuer: string;
  validFrom: Date;
  validTo: Date;
  status: 'active' | 'expiring' | 'expired' | 'pending';
  autoRenew: boolean;
}

@Entity('custom_domains')
@Index(['tenantId'])
@Index(['domain'], { unique: true })
@Index(['isPrimary', 'tenantId'])
export class CustomDomain {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  tenantId: string;

  @Column({ type: 'varchar', length: 255 })
  domain: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  subdomain?: string;

  @Column({ type: 'varchar', length: 255 })
  fullDomain: string;

  @Column({ type: 'enum', enum: DomainStatus, default: DomainStatus.PENDING })
  status: DomainStatus;

  @Column({ type: 'boolean', default: false })
  isPrimary: boolean;

  @Column({ type: 'enum', enum: ['txt', 'cname'], default: 'cname' })
  verificationMethod: 'txt' | 'cname';

  @Column({ type: 'varchar', length: 500 })
  verificationToken: string;

  @Column({ type: 'jsonb', nullable: true })
  dnsRecords?: DNSRecord[];

  @Column({ type: 'jsonb', nullable: true })
  sslCertificate?: SSLCertificate;

  @Column({ type: 'timestamp', nullable: true })
  lastCheckedAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  verifiedAt?: Date;

  @Column({ type: 'jsonb', nullable: true })
  metadata?: Record<string, any>;

  @CreateDateColumn()
  addedAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
