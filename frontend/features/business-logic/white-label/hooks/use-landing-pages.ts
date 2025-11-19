/**
 * useLandingPages Hook
 * React Query hook for landing page management
 */

import { useQuery, useMutation, useQueryClient, UseQueryResult } from '@tantml:@tanstack/react-query'
import { whiteLabelService } from '../services/white-label-api.service'
import type {
  LandingPage,
  PageSection,
  SectionTemplate,
  CreateLandingPageRequest,
  CreateLandingPageResponse,
  UpdateLandingPageRequest,
  UpdateLandingPageResponse,
  PublishLandingPageRequest,
  PublishLandingPageResponse,
  PageAnalytics,
  SectionType,
} from '../types'

// ============================================================================
// Query Keys
// ============================================================================

export const landingPageKeys = {
  all: ['landing-pages'] as const,
  lists: () => [...landingPageKeys.all, 'list'] as const,
  list: (filters: Record<string, any>) => [...landingPageKeys.lists(), filters] as const,
  details: () => [...landingPageKeys.all, 'detail'] as const,
  detail: (id: string) => [...landingPageKeys.details(), id] as const,
  analytics: (id: string) => [...landingPageKeys.all, 'analytics', id] as const,
  templates: () => [...landingPageKeys.all, 'templates'] as const,
}

// ============================================================================
// Get All Landing Pages
// ============================================================================

export interface UseLandingPagesOptions {
  enabled?: boolean
  refetchInterval?: number
}

/**
 * Hook to fetch all landing pages
 */
export const useLandingPages = (
  options: UseLandingPagesOptions = {}
): UseQueryResult<LandingPage[], Error> => {
  const { enabled = true, refetchInterval } = options

  return useQuery({
    queryKey: landingPageKeys.lists(),
    queryFn: () => whiteLabelService.getLandingPages(),
    enabled,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    refetchInterval,
    retry: 2,
  })
}

// ============================================================================
// Get Single Landing Page
// ============================================================================

export interface UseLandingPageOptions {
  enabled?: boolean
}

/**
 * Hook to fetch a single landing page
 */
export const useLandingPage = (
  pageId: string,
  options: UseLandingPageOptions = {}
): UseQueryResult<LandingPage, Error> => {
  const { enabled = true } = options

  return useQuery({
    queryKey: landingPageKeys.detail(pageId),
    queryFn: () => whiteLabelService.getLandingPage(pageId),
    enabled: enabled && !!pageId,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 2,
  })
}

// ============================================================================
// Get Section Templates
// ============================================================================

/**
 * Hook to fetch section templates
 */
export const useSectionTemplates = (
  options: UseLandingPageOptions = {}
): UseQueryResult<SectionTemplate[], Error> => {
  const { enabled = true } = options

  return useQuery({
    queryKey: landingPageKeys.templates(),
    queryFn: () => whiteLabelService.getSectionTemplates(),
    enabled,
    staleTime: 15 * 60 * 1000, // 15 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
  })
}

// ============================================================================
// Create Landing Page
// ============================================================================

export const useCreateLandingPage = () => {
  const queryClient = useQueryClient()

  return useMutation<CreateLandingPageResponse, Error, CreateLandingPageRequest>({
    mutationFn: (request) => whiteLabelService.createLandingPage(request),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: landingPageKeys.lists() })
      queryClient.invalidateQueries({ queryKey: ['white-label-config'] })
    },
  })
}

// ============================================================================
// Update Landing Page
// ============================================================================

export const useUpdateLandingPage = () => {
  const queryClient = useQueryClient()

  return useMutation<UpdateLandingPageResponse, Error, UpdateLandingPageRequest>({
    mutationFn: (request) => whiteLabelService.updateLandingPage(request),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: landingPageKeys.detail(variables.pageId),
      })
      queryClient.invalidateQueries({ queryKey: landingPageKeys.lists() })
    },
  })
}

// ============================================================================
// Publish Landing Page
// ============================================================================

export const usePublishLandingPage = () => {
  const queryClient = useQueryClient()

  return useMutation<PublishLandingPageResponse, Error, PublishLandingPageRequest>({
    mutationFn: (request) => whiteLabelService.publishLandingPage(request),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: landingPageKeys.detail(variables.pageId),
      })
      queryClient.invalidateQueries({ queryKey: landingPageKeys.lists() })
    },
  })
}

// ============================================================================
// Delete Landing Page
// ============================================================================

export const useDeleteLandingPage = () => {
  const queryClient = useQueryClient()

  return useMutation<void, Error, string>({
    mutationFn: (pageId) => whiteLabelService.deleteLandingPage(pageId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: landingPageKeys.lists() })
      queryClient.invalidateQueries({ queryKey: ['white-label-config'] })
    },
  })
}

// ============================================================================
// Duplicate Landing Page
// ============================================================================

export const useDuplicateLandingPage = () => {
  const queryClient = useQueryClient()

  return useMutation<LandingPage, Error, string>({
    mutationFn: (pageId) => whiteLabelService.duplicateLandingPage(pageId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: landingPageKeys.lists() })
    },
  })
}

// ============================================================================
// Get Landing Page Analytics
// ============================================================================

export const useLandingPageAnalytics = (
  pageId: string,
  options: UseLandingPageOptions = {}
): UseQueryResult<PageAnalytics, Error> => {
  const { enabled = true } = options

  return useQuery({
    queryKey: landingPageKeys.analytics(pageId),
    queryFn: () => whiteLabelService.getLandingPageAnalytics(pageId),
    enabled: enabled && !!pageId,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 5 * 60 * 1000, // 5 minutes
    retry: 1,
  })
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Get published pages
 */
export const getPublishedPages = (pages: LandingPage[]): LandingPage[] => {
  return pages.filter((page) => page.published)
}

/**
 * Get draft pages
 */
export const getDraftPages = (pages: LandingPage[]): LandingPage[] => {
  return pages.filter((page) => !page.published)
}

/**
 * Sort sections by order
 */
export const sortSectionsByOrder = (sections: PageSection[]): PageSection[] => {
  return [...sections].sort((a, b) => a.order - b.order)
}

/**
 * Reorder sections
 */
export const reorderSections = (
  sections: PageSection[],
  fromIndex: number,
  toIndex: number
): PageSection[] => {
  const result = [...sections]
  const [removed] = result.splice(fromIndex, 1)
  result.splice(toIndex, 0, removed)

  return result.map((section, index) => ({
    ...section,
    order: index,
  }))
}

/**
 * Add section to page
 */
export const addSection = (
  sections: PageSection[],
  section: PageSection,
  position?: number
): PageSection[] => {
  const newSections = [...sections]
  const insertPosition = position ?? newSections.length

  newSections.splice(insertPosition, 0, section)

  return newSections.map((s, index) => ({
    ...s,
    order: index,
  }))
}

/**
 * Remove section from page
 */
export const removeSection = (
  sections: PageSection[],
  sectionId: string
): PageSection[] => {
  const filtered = sections.filter((section) => section.id !== sectionId)

  return filtered.map((section, index) => ({
    ...section,
    order: index,
  }))
}

/**
 * Update section content
 */
export const updateSectionContent = (
  sections: PageSection[],
  sectionId: string,
  content: Record<string, any>
): PageSection[] => {
  return sections.map((section) =>
    section.id === sectionId ? { ...section, content } : section
  )
}

/**
 * Toggle section visibility
 */
export const toggleSectionVisibility = (
  sections: PageSection[],
  sectionId: string
): PageSection[] => {
  return sections.map((section) =>
    section.id === sectionId
      ? { ...section, visible: !section.visible }
      : section
  )
}

/**
 * Get sections by type
 */
export const getSectionsByType = (
  sections: PageSection[],
  type: SectionType
): PageSection[] => {
  return sections.filter((section) => section.type === type)
}

/**
 * Validate landing page
 */
export const validateLandingPage = (
  page: Partial<LandingPage>
): { valid: boolean; errors: string[] } => {
  const errors: string[] = []

  if (!page.name?.trim()) {
    errors.push('Page name is required')
  }

  if (!page.slug?.trim()) {
    errors.push('Page slug is required')
  } else if (!isValidSlug(page.slug)) {
    errors.push('Invalid slug format (use lowercase letters, numbers, and hyphens)')
  }

  if (!page.sections || page.sections.length === 0) {
    errors.push('At least one section is required')
  }

  if (!page.seoSettings?.title?.trim()) {
    errors.push('SEO title is required')
  }

  if (!page.seoSettings?.description?.trim()) {
    errors.push('SEO description is required')
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

/**
 * Validate slug format
 */
export const isValidSlug = (slug: string): boolean => {
  const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
  return slugRegex.test(slug)
}

/**
 * Generate slug from name
 */
export const generateSlug = (name: string): string => {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * Check if slug is unique
 */
export const isSlugUnique = (
  pages: LandingPage[],
  slug: string,
  excludePageId?: string
): boolean => {
  return !pages.some(
    (page) => page.slug === slug && page.id !== excludePageId
  )
}

/**
 * Generate unique slug
 */
export const generateUniqueSlug = (
  pages: LandingPage[],
  baseName: string
): string => {
  let slug = generateSlug(baseName)
  let counter = 1

  while (!isSlugUnique(pages, slug)) {
    slug = `${generateSlug(baseName)}-${counter}`
    counter++
  }

  return slug
}

/**
 * Create section from template
 */
export const createSectionFromTemplate = (
  template: SectionTemplate,
  order: number
): PageSection => {
  return {
    id: `section-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    type: template.type,
    templateId: template.id,
    content: { ...template.defaultContent },
    order,
    visible: true,
  }
}

/**
 * Get visible sections
 */
export const getVisibleSections = (sections: PageSection[]): PageSection[] => {
  return sections.filter((section) => section.visible)
}

/**
 * Calculate page SEO score
 */
export const calculateSEOScore = (page: LandingPage): number => {
  let score = 0
  const maxScore = 100

  // Title (20 points)
  if (page.seoSettings.title) {
    const titleLength = page.seoSettings.title.length
    if (titleLength >= 30 && titleLength <= 60) {
      score += 20
    } else if (titleLength > 0) {
      score += 10
    }
  }

  // Description (20 points)
  if (page.seoSettings.description) {
    const descLength = page.seoSettings.description.length
    if (descLength >= 120 && descLength <= 160) {
      score += 20
    } else if (descLength > 0) {
      score += 10
    }
  }

  // Keywords (15 points)
  if (page.seoSettings.keywords && page.seoSettings.keywords.length > 0) {
    score += Math.min(15, page.seoSettings.keywords.length * 3)
  }

  // OG Image (15 points)
  if (page.seoSettings.ogImage) {
    score += 15
  }

  // Canonical URL (10 points)
  if (page.seoSettings.canonicalUrl) {
    score += 10
  }

  // No duplicate content (10 points)
  if (!page.seoSettings.noIndex && !page.seoSettings.noFollow) {
    score += 10
  }

  // Has sections (10 points)
  if (page.sections.length >= 3) {
    score += 10
  } else if (page.sections.length > 0) {
    score += 5
  }

  return Math.min(score, maxScore)
}

/**
 * Get SEO recommendations
 */
export const getSEORecommendations = (page: LandingPage): string[] => {
  const recommendations: string[] = []

  const titleLength = page.seoSettings.title?.length || 0
  if (titleLength < 30) {
    recommendations.push('Title is too short (recommended: 30-60 characters)')
  } else if (titleLength > 60) {
    recommendations.push('Title is too long (recommended: 30-60 characters)')
  }

  const descLength = page.seoSettings.description?.length || 0
  if (descLength < 120) {
    recommendations.push('Description is too short (recommended: 120-160 characters)')
  } else if (descLength > 160) {
    recommendations.push('Description is too long (recommended: 120-160 characters)')
  }

  if (!page.seoSettings.keywords || page.seoSettings.keywords.length === 0) {
    recommendations.push('Add keywords to improve discoverability')
  }

  if (!page.seoSettings.ogImage) {
    recommendations.push('Add Open Graph image for better social media sharing')
  }

  if (!page.seoSettings.canonicalUrl) {
    recommendations.push('Set canonical URL to avoid duplicate content issues')
  }

  if (page.sections.length < 3) {
    recommendations.push('Add more sections for better content structure')
  }

  return recommendations
}

/**
 * Format analytics data
 */
export const formatAnalyticsNumber = (num: number): string => {
  if (num >= 1000000) {
    return `${(num / 1000000).toFixed(1)}M`
  }
  if (num >= 1000) {
    return `${(num / 1000).toFixed(1)}K`
  }
  return num.toString()
}

/**
 * Calculate conversion rate
 */
export const calculateConversionRate = (
  conversions: number,
  visitors: number
): number => {
  if (visitors === 0) return 0
  return (conversions / visitors) * 100
}

/**
 * Get top referrer
 */
export const getTopReferrer = (
  analytics: PageAnalytics
): { source: string; visits: number } | undefined => {
  if (!analytics.topReferrers || analytics.topReferrers.length === 0) {
    return undefined
  }
  return analytics.topReferrers[0]
}
