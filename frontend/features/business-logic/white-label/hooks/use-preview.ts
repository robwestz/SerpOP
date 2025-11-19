/**
 * usePreview Hook
 * State management for white-label preview functionality
 */

import { useState, useCallback, useMemo } from 'react'
import type { PreviewMode, PreviewContext, PreviewSettings, Theme } from '../types'

// ============================================================================
// Preview Hook
// ============================================================================

export interface UsePreviewOptions {
  initialMode?: PreviewMode
  initialContext?: PreviewContext
  initialZoom?: number
}

export interface UsePreviewReturn {
  previewSettings: PreviewSettings
  setMode: (mode: PreviewMode) => void
  setContext: (context: PreviewContext) => void
  setZoom: (zoom: number) => void
  toggleGrid: () => void
  toggleRulers: () => void
  resetZoom: () => void
  zoomIn: () => void
  zoomOut: () => void
  getDeviceDimensions: () => { width: number; height: number }
  applyThemeToPreview: (theme: Theme) => void
}

/**
 * Hook for managing preview state and settings
 */
export const usePreview = (options: UsePreviewOptions = {}): UsePreviewReturn => {
  const {
    initialMode = 'DESKTOP',
    initialContext = 'DASHBOARD',
    initialZoom = 100,
  } = options

  const [previewSettings, setPreviewSettings] = useState<PreviewSettings>({
    mode: initialMode,
    context: initialContext,
    showGrid: false,
    showRulers: false,
    zoom: initialZoom,
  })

  const setMode = useCallback((mode: PreviewMode) => {
    setPreviewSettings((prev) => ({ ...prev, mode }))
  }, [])

  const setContext = useCallback((context: PreviewContext) => {
    setPreviewSettings((prev) => ({ ...prev, context }))
  }, [])

  const setZoom = useCallback((zoom: number) => {
    const clampedZoom = Math.max(25, Math.min(200, zoom))
    setPreviewSettings((prev) => ({ ...prev, zoom: clampedZoom }))
  }, [])

  const toggleGrid = useCallback(() => {
    setPreviewSettings((prev) => ({ ...prev, showGrid: !prev.showGrid }))
  }, [])

  const toggleRulers = useCallback(() => {
    setPreviewSettings((prev) => ({ ...prev, showRulers: !prev.showRulers }))
  }, [])

  const resetZoom = useCallback(() => {
    setPreviewSettings((prev) => ({ ...prev, zoom: 100 }))
  }, [])

  const zoomIn = useCallback(() => {
    setPreviewSettings((prev) => ({
      ...prev,
      zoom: Math.min(200, prev.zoom + 10),
    }))
  }, [])

  const zoomOut = useCallback(() => {
    setPreviewSettings((prev) => ({
      ...prev,
      zoom: Math.max(25, prev.zoom - 10),
    }))
  }, [])

  const getDeviceDimensions = useCallback((): {
    width: number
    height: number
  } => {
    const dimensions = {
      DESKTOP: { width: 1920, height: 1080 },
      TABLET: { width: 768, height: 1024 },
      MOBILE: { width: 375, height: 667 },
    }
    return dimensions[previewSettings.mode]
  }, [previewSettings.mode])

  const applyThemeToPreview = useCallback((theme: Theme) => {
    // This would apply CSS variables to preview container
    const root = document.documentElement
    const colorScheme = theme.colorSchemes.light

    root.style.setProperty('--preview-primary', colorScheme.palette.primary.hex)
    root.style.setProperty('--preview-secondary', colorScheme.palette.secondary.hex)
    root.style.setProperty('--preview-accent', colorScheme.palette.accent.hex)
    root.style.setProperty('--preview-background', colorScheme.background.hex)
    root.style.setProperty('--preview-foreground', colorScheme.foreground.hex)
    root.style.setProperty(
      '--preview-heading-font',
      theme.typography.headingFont.family
    )
    root.style.setProperty('--preview-body-font', theme.typography.bodyFont.family)
    root.style.setProperty(
      '--preview-border-radius',
      `${theme.borderRadius}px`
    )
  }, [])

  return {
    previewSettings,
    setMode,
    setContext,
    setZoom,
    toggleGrid,
    toggleRulers,
    resetZoom,
    zoomIn,
    zoomOut,
    getDeviceDimensions,
    applyThemeToPreview,
  }
}

// ============================================================================
// Device Frame Hook
// ============================================================================

export interface DeviceFrame {
  name: string
  width: number
  height: number
  bezelSize: number
  hasNotch: boolean
  statusBarHeight: number
}

export const useDeviceFrames = () => {
  const frames: Record<PreviewMode, DeviceFrame> = useMemo(
    () => ({
      DESKTOP: {
        name: 'Desktop',
        width: 1920,
        height: 1080,
        bezelSize: 0,
        hasNotch: false,
        statusBarHeight: 0,
      },
      TABLET: {
        name: 'iPad Pro',
        width: 1024,
        height: 1366,
        bezelSize: 16,
        hasNotch: false,
        statusBarHeight: 44,
      },
      MOBILE: {
        name: 'iPhone 14 Pro',
        width: 393,
        height: 852,
        bezelSize: 12,
        hasNotch: true,
        statusBarHeight: 59,
      },
    }),
    []
  )

  const getFrame = useCallback(
    (mode: PreviewMode): DeviceFrame => {
      return frames[mode]
    },
    [frames]
  )

  return {
    frames,
    getFrame,
  }
}

// ============================================================================
// Preview Context Hook
// ============================================================================

export interface PreviewContextData {
  title: string
  description: string
  mockData: Record<string, any>
}

export const usePreviewContext = (context: PreviewContext) => {
  const contextData: Record<PreviewContext, PreviewContextData> = useMemo(
    () => ({
      DASHBOARD: {
        title: 'Dashboard Preview',
        description: 'Preview your branding in the main dashboard',
        mockData: {
          metrics: [
            { label: 'Total Keywords', value: '1,234' },
            { label: 'Average Rank', value: '12.5' },
            { label: 'Backlinks', value: '5,678' },
            { label: 'Domain Authority', value: '65' },
          ],
        },
      },
      LOGIN: {
        title: 'Login Page Preview',
        description: 'Preview your branding on the login page',
        mockData: {
          formTitle: 'Welcome Back',
          formSubtitle: 'Sign in to your account',
          features: [
            'Secure Authentication',
            'Single Sign-On',
            'Multi-Factor Auth',
          ],
        },
      },
      EMAIL: {
        title: 'Email Preview',
        description: 'Preview your branding in email templates',
        mockData: {
          subject: 'Welcome to Our Platform',
          preheader: 'Get started with your account',
          recipientName: 'John Doe',
        },
      },
      LANDING_PAGE: {
        title: 'Landing Page Preview',
        description: 'Preview your custom landing page',
        mockData: {
          hero: {
            title: 'Transform Your SEO Strategy',
            subtitle: 'Powerful tools for modern marketers',
            cta: 'Get Started Free',
          },
        },
      },
    }),
    []
  )

  return contextData[context]
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Calculate scaled dimensions based on zoom
 */
export const calculateScaledDimensions = (
  width: number,
  height: number,
  zoom: number
): { width: number; height: number } => {
  const scale = zoom / 100
  return {
    width: Math.round(width * scale),
    height: Math.round(height * scale),
  }
}

/**
 * Get responsive breakpoint name
 */
export const getBreakpointName = (width: number): string => {
  if (width < 640) return 'xs'
  if (width < 768) return 'sm'
  if (width < 1024) return 'md'
  if (width < 1280) return 'lg'
  if (width < 1536) return 'xl'
  return '2xl'
}

/**
 * Check if device is mobile
 */
export const isMobileDevice = (mode: PreviewMode): boolean => {
  return mode === 'MOBILE'
}

/**
 * Check if device is tablet
 */
export const isTabletDevice = (mode: PreviewMode): boolean => {
  return mode === 'TABLET'
}

/**
 * Check if device is desktop
 */
export const isDesktopDevice = (mode: PreviewMode): boolean => {
  return mode === 'DESKTOP'
}

/**
 * Get device icon
 */
export const getDeviceIcon = (mode: PreviewMode): string => {
  const icons = {
    DESKTOP: 'Monitor',
    TABLET: 'Tablet',
    MOBILE: 'Smartphone',
  }
  return icons[mode]
}

/**
 * Generate preview URL with parameters
 */
export const generatePreviewUrl = (
  baseUrl: string,
  params: Record<string, string>
): string => {
  const url = new URL(baseUrl)
  Object.entries(params).forEach(([key, value]) => {
    url.searchParams.set(key, value)
  })
  return url.toString()
}

/**
 * Create preview snapshot
 */
export const createPreviewSnapshot = async (
  element: HTMLElement
): Promise<string> => {
  // This would use html2canvas or similar library
  // For now, return a placeholder
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve('data:image/png;base64,placeholder')
    }, 100)
  })
}

/**
 * Compare two themes for differences
 */
export const compareThemes = (
  theme1: Theme,
  theme2: Theme
): { changed: string[]; unchanged: string[] } => {
  const changed: string[] = []
  const unchanged: string[] = []

  const compare = (path: string, val1: any, val2: any) => {
    if (JSON.stringify(val1) !== JSON.stringify(val2)) {
      changed.push(path)
    } else {
      unchanged.push(path)
    }
  }

  compare('logos', theme1.logos, theme2.logos)
  compare('colorSchemes', theme1.colorSchemes, theme2.colorSchemes)
  compare('typography', theme1.typography, theme2.typography)
  compare('borderRadius', theme1.borderRadius, theme2.borderRadius)
  compare('spacing', theme1.spacing, theme2.spacing)

  return { changed, unchanged }
}
