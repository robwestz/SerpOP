/**
 * useWhiteLabelConfig Hook
 * React Query hook for white-label configuration management
 */

import { useQuery, useMutation, useQueryClient, UseQueryResult } from '@tanstack/react-query'
import { whiteLabelService } from '../services/white-label-api.service'
import type {
  GetWhiteLabelConfigRequest,
  GetWhiteLabelConfigResponse,
  WhiteLabelConfig,
  ThemePreset,
  ExportThemeRequest,
  ExportThemeResponse,
  ImportThemeRequest,
  ImportThemeResponse,
} from '../types'

// ============================================================================
// Query Keys
// ============================================================================

export const whiteLabelConfigKeys = {
  all: ['white-label-config'] as const,
  detail: (filters: GetWhiteLabelConfigRequest) =>
    [...whiteLabelConfigKeys.all, 'detail', filters] as const,
  presets: () => [...whiteLabelConfigKeys.all, 'presets'] as const,
  theme: (id: string) => [...whiteLabelConfigKeys.all, 'theme', id] as const,
}

// ============================================================================
// Get White-Label Configuration
// ============================================================================

export interface UseWhiteLabelConfigOptions extends GetWhiteLabelConfigRequest {
  enabled?: boolean
  refetchInterval?: number
}

/**
 * Hook to fetch white-label configuration
 */
export const useWhiteLabelConfig = (
  options: UseWhiteLabelConfigOptions = {}
): UseQueryResult<GetWhiteLabelConfigResponse, Error> => {
  const {
    tenantId,
    includeTheme = true,
    includeDomains = true,
    includeTemplates = true,
    enabled = true,
    refetchInterval,
  } = options

  return useQuery({
    queryKey: whiteLabelConfigKeys.detail({
      tenantId,
      includeTheme,
      includeDomains,
      includeTemplates,
    }),
    queryFn: () =>
      whiteLabelService.getWhiteLabelConfig({
        tenantId,
        includeTheme,
        includeDomains,
        includeTemplates,
      }),
    enabled,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    refetchInterval,
    retry: 2,
  })
}

// ============================================================================
// Get Theme Presets
// ============================================================================

export interface UseThemePresetsOptions {
  enabled?: boolean
}

/**
 * Hook to fetch theme presets
 */
export const useThemePresets = (
  options: UseThemePresetsOptions = {}
): UseQueryResult<ThemePreset[], Error> => {
  const { enabled = true } = options

  return useQuery({
    queryKey: whiteLabelConfigKeys.presets(),
    queryFn: () => whiteLabelService.getThemePresets(),
    enabled,
    staleTime: 15 * 60 * 1000, // 15 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
    retry: 2,
  })
}

// ============================================================================
// Export Theme
// ============================================================================

export const useExportTheme = () => {
  return useMutation<ExportThemeResponse, Error, ExportThemeRequest>({
    mutationFn: (request) => whiteLabelService.exportTheme(request),
  })
}

// ============================================================================
// Import Theme
// ============================================================================

export const useImportTheme = () => {
  const queryClient = useQueryClient()

  return useMutation<ImportThemeResponse, Error, ImportThemeRequest>({
    mutationFn: (request) => whiteLabelService.importTheme(request),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: whiteLabelConfigKeys.all })
    },
  })
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Check if white-label feature is enabled
 */
export const hasWhiteLabelFeature = (
  config: WhiteLabelConfig | undefined,
  feature: keyof WhiteLabelConfig['features']
): boolean => {
  return config?.features[feature] ?? false
}

/**
 * Get active custom domain
 */
export const getActiveDomain = (config: WhiteLabelConfig | undefined): string | undefined => {
  const primaryDomain = config?.customDomains.find(
    (domain) => domain.isPrimary && domain.status === 'ACTIVE'
  )
  return primaryDomain?.fullDomain
}

/**
 * Get total custom domains count
 */
export const getCustomDomainsCount = (config: WhiteLabelConfig | undefined): number => {
  return config?.customDomains?.length ?? 0
}

/**
 * Get active domains count
 */
export const getActiveDomainsCount = (config: WhiteLabelConfig | undefined): number => {
  return config?.customDomains.filter((d) => d.status === 'ACTIVE').length ?? 0
}

/**
 * Get custom templates count
 */
export const getCustomTemplatesCount = (config: WhiteLabelConfig | undefined): number => {
  return config?.emailTemplates.filter((t) => !t.isDefault).length ?? 0
}

/**
 * Get landing pages count
 */
export const getLandingPagesCount = (config: WhiteLabelConfig | undefined): number => {
  return config?.landingPages?.length ?? 0
}

/**
 * Get published landing pages count
 */
export const getPublishedLandingPagesCount = (
  config: WhiteLabelConfig | undefined
): number => {
  return config?.landingPages.filter((p) => p.published).length ?? 0
}

/**
 * Check if configuration is complete
 */
export const isConfigurationComplete = (config: WhiteLabelConfig | undefined): boolean => {
  if (!config) return false

  const hasLogo = config.theme.logos.length > 0
  const hasColors = !!config.theme.colorSchemes.light
  const hasTypography = !!config.theme.typography
  const hasActiveDomain = getActiveDomainsCount(config) > 0

  return hasLogo && hasColors && hasTypography && hasActiveDomain
}

/**
 * Get configuration completeness percentage
 */
export const getConfigurationCompleteness = (
  config: WhiteLabelConfig | undefined
): number => {
  if (!config) return 0

  let score = 0
  const maxScore = 7

  // Logo (1 point)
  if (config.theme.logos.length > 0) score++

  // Color scheme (1 point)
  if (config.theme.colorSchemes.light && config.theme.colorSchemes.dark) score++

  // Typography (1 point)
  if (config.theme.typography) score++

  // Custom domain (2 points)
  if (getActiveDomainsCount(config) > 0) score += 2

  // Email templates (1 point)
  if (getCustomTemplatesCount(config) > 0) score++

  // Landing pages (1 point)
  if (getPublishedLandingPagesCount(config) > 0) score++

  return Math.round((score / maxScore) * 100)
}

/**
 * Validate theme export data
 */
export const validateThemeExport = (data: any): boolean => {
  try {
    return (
      data &&
      typeof data === 'object' &&
      data.version &&
      data.theme &&
      data.exportedAt
    )
  } catch {
    return false
  }
}

/**
 * Format theme export for download
 */
export const formatThemeExport = (theme: ExportThemeResponse): string => {
  return JSON.stringify(theme.export, null, 2)
}

/**
 * Download theme as JSON file
 */
export const downloadThemeExport = (
  theme: ExportThemeResponse,
  filename: string = 'theme-export.json'
): void => {
  const json = formatThemeExport(theme)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

/**
 * Parse theme import file
 */
export const parseThemeImport = (file: File): Promise<any> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = (e) => {
      try {
        const json = JSON.parse(e.target?.result as string)
        if (validateThemeExport(json)) {
          resolve(json)
        } else {
          reject(new Error('Invalid theme export format'))
        }
      } catch (error) {
        reject(new Error('Failed to parse theme file'))
      }
    }

    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsText(file)
  })
}
