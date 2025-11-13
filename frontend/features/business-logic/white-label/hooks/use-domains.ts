/**
 * useDomains Hook
 * React Query hook for custom domain management
 */

import { useQuery, useMutation, useQueryClient, UseQueryResult } from '@tanstack/react-query'
import { whiteLabelService } from '../services/white-label-api.service'
import type {
  CustomDomain,
  CreateDomainRequest,
  CreateDomainResponse,
  VerifyDomainRequest,
  VerifyDomainResponse,
  DomainValidation,
  DNSProvider,
  DomainStatus,
} from '../types'

// ============================================================================
// Query Keys
// ============================================================================

export const domainKeys = {
  all: ['custom-domains'] as const,
  lists: () => [...domainKeys.all, 'list'] as const,
  list: (filters: Record<string, any>) => [...domainKeys.lists(), filters] as const,
  details: () => [...domainKeys.all, 'detail'] as const,
  detail: (id: string) => [...domainKeys.details(), id] as const,
  health: (id: string) => [...domainKeys.all, 'health', id] as const,
  providers: () => [...domainKeys.all, 'providers'] as const,
}

// ============================================================================
// Get All Custom Domains
// ============================================================================

export interface UseCustomDomainsOptions {
  enabled?: boolean
  refetchInterval?: number
}

/**
 * Hook to fetch all custom domains
 */
export const useCustomDomains = (
  options: UseCustomDomainsOptions = {}
): UseQueryResult<CustomDomain[], Error> => {
  const { enabled = true, refetchInterval } = options

  return useQuery({
    queryKey: domainKeys.lists(),
    queryFn: () => whiteLabelService.getCustomDomains(),
    enabled,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval,
    retry: 2,
  })
}

// ============================================================================
// Get Single Custom Domain
// ============================================================================

export interface UseCustomDomainOptions {
  enabled?: boolean
}

/**
 * Hook to fetch a single custom domain
 */
export const useCustomDomain = (
  domainId: string,
  options: UseCustomDomainOptions = {}
): UseQueryResult<CustomDomain, Error> => {
  const { enabled = true } = options

  return useQuery({
    queryKey: domainKeys.detail(domainId),
    queryFn: () => whiteLabelService.getCustomDomain(domainId),
    enabled: enabled && !!domainId,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
    retry: 2,
  })
}

// ============================================================================
// Create Custom Domain
// ============================================================================

export const useCreateDomain = () => {
  const queryClient = useQueryClient()

  return useMutation<CreateDomainResponse, Error, CreateDomainRequest>({
    mutationFn: (request) => whiteLabelService.createCustomDomain(request),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: domainKeys.lists() })
      queryClient.invalidateQueries({ queryKey: ['white-label-config'] })
    },
  })
}

// ============================================================================
// Verify Domain
// ============================================================================

export const useVerifyDomain = () => {
  const queryClient = useQueryClient()

  return useMutation<VerifyDomainResponse, Error, VerifyDomainRequest>({
    mutationFn: (request) => whiteLabelService.verifyDomain(request),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: domainKeys.detail(variables.domainId),
      })
      queryClient.invalidateQueries({ queryKey: domainKeys.lists() })
    },
  })
}

// ============================================================================
// Delete Domain
// ============================================================================

export const useDeleteDomain = () => {
  const queryClient = useQueryClient()

  return useMutation<void, Error, string>({
    mutationFn: (domainId) => whiteLabelService.deleteCustomDomain(domainId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: domainKeys.lists() })
      queryClient.invalidateQueries({ queryKey: ['white-label-config'] })
    },
  })
}

// ============================================================================
// Set Primary Domain
// ============================================================================

export const useSetPrimaryDomain = () => {
  const queryClient = useQueryClient()

  return useMutation<CustomDomain, Error, string>({
    mutationFn: (domainId) => whiteLabelService.setPrimaryDomain(domainId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: domainKeys.lists() })
      queryClient.invalidateQueries({ queryKey: ['white-label-config'] })
    },
  })
}

// ============================================================================
// Check Domain Health
// ============================================================================

export const useDomainHealth = (
  domainId: string,
  options: UseCustomDomainOptions = {}
): UseQueryResult<DomainValidation, Error> => {
  const { enabled = true } = options

  return useQuery({
    queryKey: domainKeys.health(domainId),
    queryFn: () => whiteLabelService.checkDomainHealth(domainId),
    enabled: enabled && !!domainId,
    staleTime: 1 * 60 * 1000, // 1 minute
    gcTime: 2 * 60 * 1000, // 2 minutes
    retry: 1,
  })
}

// ============================================================================
// Get DNS Providers
// ============================================================================

export const useDNSProviders = (
  options: UseCustomDomainOptions = {}
): UseQueryResult<DNSProvider[], Error> => {
  const { enabled = true } = options

  return useQuery({
    queryKey: domainKeys.providers(),
    queryFn: () => whiteLabelService.getDNSProviders(),
    enabled,
    staleTime: 30 * 60 * 1000, // 30 minutes
    gcTime: 60 * 60 * 1000, // 1 hour
  })
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Get domain by status
 */
export const getDomainsByStatus = (
  domains: CustomDomain[],
  status: DomainStatus
): CustomDomain[] => {
  return domains.filter((domain) => domain.status === status)
}

/**
 * Get primary domain
 */
export const getPrimaryDomain = (
  domains: CustomDomain[]
): CustomDomain | undefined => {
  return domains.find((domain) => domain.isPrimary)
}

/**
 * Get verified domains
 */
export const getVerifiedDomains = (domains: CustomDomain[]): CustomDomain[] => {
  return domains.filter(
    (domain) => domain.status === 'VERIFIED' || domain.status === 'ACTIVE'
  )
}

/**
 * Get pending domains
 */
export const getPendingDomains = (domains: CustomDomain[]): CustomDomain[] => {
  return domains.filter(
    (domain) => domain.status === 'PENDING' || domain.status === 'VERIFYING'
  )
}

/**
 * Check if domain is verified
 */
export const isDomainVerified = (domain: CustomDomain): boolean => {
  return domain.status === 'VERIFIED' || domain.status === 'ACTIVE'
}

/**
 * Check if domain has SSL
 */
export const domainHasSSL = (domain: CustomDomain): boolean => {
  return !!domain.sslCertificate && domain.sslCertificate.status === 'active'
}

/**
 * Check if SSL is expiring soon
 */
export const isSSLExpiringSoon = (domain: CustomDomain): boolean => {
  if (!domain.sslCertificate) return false

  const daysUntilExpiry = Math.ceil(
    (new Date(domain.sslCertificate.validTo).getTime() - Date.now()) /
      (1000 * 60 * 60 * 24)
  )

  return daysUntilExpiry <= 30
}

/**
 * Get SSL status label
 */
export const getSSLStatusLabel = (domain: CustomDomain): string => {
  if (!domain.sslCertificate) return 'No SSL'

  const status = domain.sslCertificate.status
  if (status === 'active') return 'Active'
  if (status === 'expiring') return 'Expiring Soon'
  if (status === 'expired') return 'Expired'
  if (status === 'pending') return 'Pending'

  return 'Unknown'
}

/**
 * Format domain verification method
 */
export const formatVerificationMethod = (method: 'txt' | 'cname'): string => {
  return method === 'txt' ? 'TXT Record' : 'CNAME Record'
}

/**
 * Generate verification instructions
 */
export const generateVerificationInstructions = (
  domain: CustomDomain,
  provider?: DNSProvider
): string[] => {
  const method = formatVerificationMethod(domain.verificationMethod)
  const instructions: string[] = []

  instructions.push(
    `1. Log in to your DNS provider${provider ? ` (${provider.name})` : ''}`
  )
  instructions.push(`2. Navigate to DNS settings for ${domain.domain}`)

  if (domain.verificationMethod === 'txt') {
    instructions.push(
      `3. Add a new TXT record with the following details:`
    )
    instructions.push(`   - Name: ${domain.verificationToken.split('=')[0]}`)
    instructions.push(
      `   - Value: ${domain.verificationToken.split('=')[1]}`
    )
  } else {
    instructions.push(
      `4. Add a new CNAME record with the following details:`
    )
    instructions.push(`   - Name: ${domain.subdomain || '@'}`)
    instructions.push(`   - Value: ${domain.verificationToken}`)
  }

  instructions.push(`5. Wait for DNS propagation (up to 48 hours)`)
  instructions.push(`6. Click "Verify Domain" to complete the process`)

  return instructions
}

/**
 * Validate domain format
 */
export const validateDomainFormat = (domain: string): {
  valid: boolean
  error?: string
} => {
  const domainRegex = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/i

  if (!domain) {
    return { valid: false, error: 'Domain is required' }
  }

  if (!domainRegex.test(domain)) {
    return { valid: false, error: 'Invalid domain format' }
  }

  if (domain.length > 253) {
    return { valid: false, error: 'Domain is too long (max 253 characters)' }
  }

  return { valid: true }
}

/**
 * Extract subdomain from full domain
 */
export const extractSubdomain = (fullDomain: string): string | undefined => {
  const parts = fullDomain.split('.')
  if (parts.length > 2) {
    return parts[0]
  }
  return undefined
}

/**
 * Extract root domain from full domain
 */
export const extractRootDomain = (fullDomain: string): string => {
  const parts = fullDomain.split('.')
  if (parts.length > 2) {
    return parts.slice(-2).join('.')
  }
  return fullDomain
}

/**
 * Check if DNS has propagated
 */
export const checkDNSPropagation = async (
  domain: string,
  recordType: 'TXT' | 'CNAME'
): Promise<boolean> => {
  try {
    // This would use a DNS lookup service
    // For now, return a mock result
    return new Promise((resolve) => {
      setTimeout(() => resolve(true), 1000)
    })
  } catch {
    return false
  }
}
