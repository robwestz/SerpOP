/**
 * useBranding Hook
 * React Query hook for branding customization
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { whiteLabelService } from '../services/white-label-api.service'
import type {
  UpdateBrandingRequest,
  UpdateBrandingResponse,
  UploadLogoRequest,
  UploadLogoResponse,
  Logo,
  LogoValidation,
  ColorValidation,
  Theme,
} from '../types'

// ============================================================================
// Query Keys
// ============================================================================

export const brandingKeys = {
  all: ['branding'] as const,
  logos: () => [...brandingKeys.all, 'logos'] as const,
  logo: (id: string) => [...brandingKeys.logos(), id] as const,
  theme: () => [...brandingKeys.all, 'theme'] as const,
  validation: () => [...brandingKeys.all, 'validation'] as const,
}

// ============================================================================
// Upload Logo Mutation
// ============================================================================

export const useUploadLogo = () => {
  const queryClient = useQueryClient()

  return useMutation<UploadLogoResponse, Error, UploadLogoRequest>({
    mutationFn: (request) => whiteLabelService.uploadLogo(request),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: brandingKeys.logos() })
      queryClient.invalidateQueries({ queryKey: ['white-label-config'] })
    },
  })
}

// ============================================================================
// Delete Logo Mutation
// ============================================================================

export const useDeleteLogo = () => {
  const queryClient = useQueryClient()

  return useMutation<void, Error, string>({
    mutationFn: (logoId) => whiteLabelService.deleteLogo(logoId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: brandingKeys.logos() })
      queryClient.invalidateQueries({ queryKey: ['white-label-config'] })
    },
  })
}

// ============================================================================
// Validate Logo Mutation
// ============================================================================

export const useValidateLogo = () => {
  return useMutation<LogoValidation, Error, File>({
    mutationFn: (file) => whiteLabelService.validateLogo(file),
  })
}

// ============================================================================
// Update Branding Mutation
// ============================================================================

export const useUpdateBranding = () => {
  const queryClient = useQueryClient()

  return useMutation<UpdateBrandingResponse, Error, UpdateBrandingRequest>({
    mutationFn: (request) => whiteLabelService.updateBranding(request),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['white-label-config'] })
      queryClient.invalidateQueries({ queryKey: brandingKeys.all })
    },
  })
}

// ============================================================================
// Validate Color Contrast
// ============================================================================

export const useValidateColorContrast = () => {
  return useMutation<
    ColorValidation,
    Error,
    { foreground: string; background: string }
  >({
    mutationFn: ({ foreground, background }) =>
      whiteLabelService.validateColorContrast(foreground, background),
  })
}

// ============================================================================
// Generate Color Palette
// ============================================================================

export const useGenerateColorPalette = () => {
  return useMutation<any, Error, string>({
    mutationFn: (baseColor) =>
      whiteLabelService.generateColorPalette(baseColor),
  })
}

// ============================================================================
// Theme Management
// ============================================================================

export const useCreateTheme = () => {
  const queryClient = useQueryClient()

  return useMutation<Theme, Error, Partial<Theme>>({
    mutationFn: (theme) => whiteLabelService.createTheme(theme),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: brandingKeys.theme() })
      queryClient.invalidateQueries({ queryKey: ['white-label-config'] })
    },
  })
}

export const useUpdateTheme = () => {
  const queryClient = useQueryClient()

  return useMutation<Theme, Error, { themeId: string; theme: Partial<Theme> }>({
    mutationFn: ({ themeId, theme }) =>
      whiteLabelService.updateTheme(themeId, theme),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: brandingKeys.theme() })
      queryClient.invalidateQueries({ queryKey: ['white-label-config'] })
    },
  })
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Convert hex color to RGB
 */
export const hexToRgb = (hex: string): { r: number; g: number; b: number } | null => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : null
}

/**
 * Convert RGB to hex
 */
export const rgbToHex = (r: number, g: number, b: number): string => {
  return (
    '#' +
    [r, g, b]
      .map((x) => {
        const hex = x.toString(16)
        return hex.length === 1 ? '0' + hex : hex
      })
      .join('')
  )
}

/**
 * Calculate contrast ratio between two colors
 */
export const calculateContrastRatio = (
  foreground: string,
  background: string
): number => {
  const getLuminance = (hex: string): number => {
    const rgb = hexToRgb(hex)
    if (!rgb) return 0

    const [r, g, b] = [rgb.r, rgb.g, rgb.b].map((val) => {
      const sRGB = val / 255
      return sRGB <= 0.03928
        ? sRGB / 12.92
        : Math.pow((sRGB + 0.055) / 1.055, 2.4)
    })

    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }

  const l1 = getLuminance(foreground)
  const l2 = getLuminance(background)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)

  return (lighter + 0.05) / (darker + 0.05)
}

/**
 * Check if color meets WCAG AA standard
 */
export const meetsWCAGAA = (contrastRatio: number, large: boolean = false): boolean => {
  return large ? contrastRatio >= 3 : contrastRatio >= 4.5
}

/**
 * Check if color meets WCAG AAA standard
 */
export const meetsWCAGAAA = (contrastRatio: number, large: boolean = false): boolean => {
  return large ? contrastRatio >= 4.5 : contrastRatio >= 7
}

/**
 * Validate logo file
 */
export const validateLogoFile = (file: File): { valid: boolean; error?: string } => {
  const maxSize = 5 * 1024 * 1024 // 5MB
  const allowedFormats = ['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp']

  if (!allowedFormats.includes(file.type)) {
    return {
      valid: false,
      error: 'Invalid file format. Allowed: PNG, JPEG, SVG, WebP',
    }
  }

  if (file.size > maxSize) {
    return {
      valid: false,
      error: 'File size exceeds 5MB limit',
    }
  }

  return { valid: true }
}

/**
 * Get logo dimensions from file
 */
export const getImageDimensions = (file: File): Promise<{ width: number; height: number }> => {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)

    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve({ width: img.width, height: img.height })
    }

    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Failed to load image'))
    }

    img.src = url
  })
}

/**
 * Generate shades of a color
 */
export const generateColorShades = (
  baseColor: string
): Record<number, string> => {
  const rgb = hexToRgb(baseColor)
  if (!rgb) return {}

  const shades: Record<number, string> = {}
  const steps = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900]

  steps.forEach((step) => {
    const factor = step === 500 ? 1 : step < 500 ? step / 500 : (1000 - step) / 500
    const r = Math.round(rgb.r * factor)
    const g = Math.round(rgb.g * factor)
    const b = Math.round(rgb.b * factor)
    shades[step] = rgbToHex(r, g, b)
  })

  return shades
}
