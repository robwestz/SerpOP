/**
 * White-Label API Service
 * Handles all API communication for white-label features
 */

import axios, { AxiosInstance } from 'axios'
import type {
  GetWhiteLabelConfigRequest,
  GetWhiteLabelConfigResponse,
  UpdateBrandingRequest,
  UpdateBrandingResponse,
  UploadLogoRequest,
  UploadLogoResponse,
  CreateDomainRequest,
  CreateDomainResponse,
  VerifyDomainRequest,
  VerifyDomainResponse,
  CreateEmailTemplateRequest,
  CreateEmailTemplateResponse,
  UpdateEmailTemplateRequest,
  UpdateEmailTemplateResponse,
  SendTestEmailRequest,
  SendTestEmailResponse,
  CreateLandingPageRequest,
  CreateLandingPageResponse,
  UpdateLandingPageRequest,
  UpdateLandingPageResponse,
  PublishLandingPageRequest,
  PublishLandingPageResponse,
  ImportThemeRequest,
  ImportThemeResponse,
  ExportThemeRequest,
  ExportThemeResponse,
  CustomDomain,
  EmailTemplate,
  LandingPage,
  Theme,
  ThemePreset,
  DNSProvider,
  LogoValidation,
  ColorValidation,
  DomainValidation,
  GoogleFontsResponse,
  PageAnalytics,
  SectionTemplate,
} from '../types'

// ============================================================================
// API Client Configuration
// ============================================================================

class WhiteLabelAPIService {
  private client: AxiosInstance

  constructor() {
    this.client = axios.create({
      baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api',
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    })

    // Request interceptor for auth
    this.client.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('auth_token')
        if (token) {
          config.headers.Authorization = `Bearer ${token}`
        }
        return config
      },
      (error) => Promise.reject(error)
    )

    // Response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          // Handle unauthorized access
          window.location.href = '/login'
        }
        return Promise.reject(error)
      }
    )
  }

  // ==========================================================================
  // White-Label Configuration
  // ==========================================================================

  /**
   * Get white-label configuration
   */
  async getWhiteLabelConfig(
    request: GetWhiteLabelConfigRequest = {}
  ): Promise<GetWhiteLabelConfigResponse> {
    const response = await this.client.get<GetWhiteLabelConfigResponse>(
      '/white-label/config',
      {
        params: request,
      }
    )
    return response.data
  }

  /**
   * Update branding configuration
   */
  async updateBranding(
    request: UpdateBrandingRequest
  ): Promise<UpdateBrandingResponse> {
    const response = await this.client.put<UpdateBrandingResponse>(
      '/white-label/branding',
      request
    )
    return response.data
  }

  // ==========================================================================
  // Logo Management
  // ==========================================================================

  /**
   * Upload logo
   */
  async uploadLogo(request: UploadLogoRequest): Promise<UploadLogoResponse> {
    const formData = new FormData()
    formData.append('file', request.file)
    formData.append('type', request.type)
    formData.append('altText', request.altText)
    if (request.position) {
      formData.append('position', request.position)
    }

    const response = await this.client.post<UploadLogoResponse>(
      '/white-label/logos/upload',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    )
    return response.data
  }

  /**
   * Delete logo
   */
  async deleteLogo(logoId: string): Promise<void> {
    await this.client.delete(`/white-label/logos/${logoId}`)
  }

  /**
   * Validate logo
   */
  async validateLogo(file: File): Promise<LogoValidation> {
    const formData = new FormData()
    formData.append('file', file)

    const response = await this.client.post<LogoValidation>(
      '/white-label/logos/validate',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    )
    return response.data
  }

  // ==========================================================================
  // Color Scheme Management
  // ==========================================================================

  /**
   * Validate color contrast
   */
  async validateColorContrast(
    foreground: string,
    background: string
  ): Promise<ColorValidation> {
    const response = await this.client.post<ColorValidation>(
      '/white-label/colors/validate-contrast',
      {
        foreground,
        background,
      }
    )
    return response.data
  }

  /**
   * Generate color palette variations
   */
  async generateColorPalette(baseColor: string): Promise<any> {
    const response = await this.client.post('/white-label/colors/generate', {
      baseColor,
    })
    return response.data
  }

  // ==========================================================================
  // Theme Management
  // ==========================================================================

  /**
   * Get theme presets
   */
  async getThemePresets(): Promise<ThemePreset[]> {
    const response = await this.client.get<ThemePreset[]>(
      '/white-label/themes/presets'
    )
    return response.data
  }

  /**
   * Get theme by ID
   */
  async getTheme(themeId: string): Promise<Theme> {
    const response = await this.client.get<Theme>(
      `/white-label/themes/${themeId}`
    )
    return response.data
  }

  /**
   * Create theme
   */
  async createTheme(theme: Partial<Theme>): Promise<Theme> {
    const response = await this.client.post<Theme>(
      '/white-label/themes',
      theme
    )
    return response.data
  }

  /**
   * Update theme
   */
  async updateTheme(themeId: string, theme: Partial<Theme>): Promise<Theme> {
    const response = await this.client.put<Theme>(
      `/white-label/themes/${themeId}`,
      theme
    )
    return response.data
  }

  /**
   * Export theme
   */
  async exportTheme(
    request: ExportThemeRequest
  ): Promise<ExportThemeResponse> {
    const response = await this.client.post<ExportThemeResponse>(
      '/white-label/themes/export',
      request
    )
    return response.data
  }

  /**
   * Import theme
   */
  async importTheme(
    request: ImportThemeRequest
  ): Promise<ImportThemeResponse> {
    const response = await this.client.post<ImportThemeResponse>(
      '/white-label/themes/import',
      request
    )
    return response.data
  }

  // ==========================================================================
  // Domain Management
  // ==========================================================================

  /**
   * Get all custom domains
   */
  async getCustomDomains(): Promise<CustomDomain[]> {
    const response = await this.client.get<CustomDomain[]>(
      '/white-label/domains'
    )
    return response.data
  }

  /**
   * Get domain by ID
   */
  async getCustomDomain(domainId: string): Promise<CustomDomain> {
    const response = await this.client.get<CustomDomain>(
      `/white-label/domains/${domainId}`
    )
    return response.data
  }

  /**
   * Create custom domain
   */
  async createCustomDomain(
    request: CreateDomainRequest
  ): Promise<CreateDomainResponse> {
    const response = await this.client.post<CreateDomainResponse>(
      '/white-label/domains',
      request
    )
    return response.data
  }

  /**
   * Verify domain
   */
  async verifyDomain(
    request: VerifyDomainRequest
  ): Promise<VerifyDomainResponse> {
    const response = await this.client.post<VerifyDomainResponse>(
      `/white-label/domains/${request.domainId}/verify`
    )
    return response.data
  }

  /**
   * Delete domain
   */
  async deleteCustomDomain(domainId: string): Promise<void> {
    await this.client.delete(`/white-label/domains/${domainId}`)
  }

  /**
   * Set primary domain
   */
  async setPrimaryDomain(domainId: string): Promise<CustomDomain> {
    const response = await this.client.post<CustomDomain>(
      `/white-label/domains/${domainId}/set-primary`
    )
    return response.data
  }

  /**
   * Check domain health
   */
  async checkDomainHealth(domainId: string): Promise<DomainValidation> {
    const response = await this.client.get<DomainValidation>(
      `/white-label/domains/${domainId}/health`
    )
    return response.data
  }

  /**
   * Get DNS providers
   */
  async getDNSProviders(): Promise<DNSProvider[]> {
    const response = await this.client.get<DNSProvider[]>(
      '/white-label/dns-providers'
    )
    return response.data
  }

  // ==========================================================================
  // Email Template Management
  // ==========================================================================

  /**
   * Get all email templates
   */
  async getEmailTemplates(): Promise<EmailTemplate[]> {
    const response = await this.client.get<EmailTemplate[]>(
      '/white-label/email-templates'
    )
    return response.data
  }

  /**
   * Get email template by ID
   */
  async getEmailTemplate(templateId: string): Promise<EmailTemplate> {
    const response = await this.client.get<EmailTemplate>(
      `/white-label/email-templates/${templateId}`
    )
    return response.data
  }

  /**
   * Create email template
   */
  async createEmailTemplate(
    request: CreateEmailTemplateRequest
  ): Promise<CreateEmailTemplateResponse> {
    const response = await this.client.post<CreateEmailTemplateResponse>(
      '/white-label/email-templates',
      request
    )
    return response.data
  }

  /**
   * Update email template
   */
  async updateEmailTemplate(
    request: UpdateEmailTemplateRequest
  ): Promise<UpdateEmailTemplateResponse> {
    const response = await this.client.put<UpdateEmailTemplateResponse>(
      `/white-label/email-templates/${request.templateId}`,
      request
    )
    return response.data
  }

  /**
   * Delete email template
   */
  async deleteEmailTemplate(templateId: string): Promise<void> {
    await this.client.delete(`/white-label/email-templates/${templateId}`)
  }

  /**
   * Send test email
   */
  async sendTestEmail(
    request: SendTestEmailRequest
  ): Promise<SendTestEmailResponse> {
    const response = await this.client.post<SendTestEmailResponse>(
      '/white-label/email-templates/send-test',
      request
    )
    return response.data
  }

  /**
   * Preview email template
   */
  async previewEmailTemplate(
    templateId: string,
    variables: Record<string, any>
  ): Promise<{ html: string; text: string }> {
    const response = await this.client.post<{ html: string; text: string }>(
      `/white-label/email-templates/${templateId}/preview`,
      { variables }
    )
    return response.data
  }

  // ==========================================================================
  // Landing Page Management
  // ==========================================================================

  /**
   * Get all landing pages
   */
  async getLandingPages(): Promise<LandingPage[]> {
    const response = await this.client.get<LandingPage[]>(
      '/white-label/landing-pages'
    )
    return response.data
  }

  /**
   * Get landing page by ID
   */
  async getLandingPage(pageId: string): Promise<LandingPage> {
    const response = await this.client.get<LandingPage>(
      `/white-label/landing-pages/${pageId}`
    )
    return response.data
  }

  /**
   * Get section templates
   */
  async getSectionTemplates(): Promise<SectionTemplate[]> {
    const response = await this.client.get<SectionTemplate[]>(
      '/white-label/section-templates'
    )
    return response.data
  }

  /**
   * Create landing page
   */
  async createLandingPage(
    request: CreateLandingPageRequest
  ): Promise<CreateLandingPageResponse> {
    const response = await this.client.post<CreateLandingPageResponse>(
      '/white-label/landing-pages',
      request
    )
    return response.data
  }

  /**
   * Update landing page
   */
  async updateLandingPage(
    request: UpdateLandingPageRequest
  ): Promise<UpdateLandingPageResponse> {
    const response = await this.client.put<UpdateLandingPageResponse>(
      `/white-label/landing-pages/${request.pageId}`,
      request
    )
    return response.data
  }

  /**
   * Publish/unpublish landing page
   */
  async publishLandingPage(
    request: PublishLandingPageRequest
  ): Promise<PublishLandingPageResponse> {
    const response = await this.client.post<PublishLandingPageResponse>(
      `/white-label/landing-pages/${request.pageId}/publish`,
      { publish: request.publish }
    )
    return response.data
  }

  /**
   * Delete landing page
   */
  async deleteLandingPage(pageId: string): Promise<void> {
    await this.client.delete(`/white-label/landing-pages/${pageId}`)
  }

  /**
   * Get landing page analytics
   */
  async getLandingPageAnalytics(pageId: string): Promise<PageAnalytics> {
    const response = await this.client.get<PageAnalytics>(
      `/white-label/landing-pages/${pageId}/analytics`
    )
    return response.data
  }

  /**
   * Duplicate landing page
   */
  async duplicateLandingPage(pageId: string): Promise<LandingPage> {
    const response = await this.client.post<LandingPage>(
      `/white-label/landing-pages/${pageId}/duplicate`
    )
    return response.data
  }

  // ==========================================================================
  // Google Fonts API
  // ==========================================================================

  /**
   * Get Google Fonts
   */
  async getGoogleFonts(): Promise<GoogleFontsResponse> {
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_FONTS_API_KEY
    const response = await axios.get<GoogleFontsResponse>(
      `https://www.googleapis.com/webfonts/v1/webfonts?key=${apiKey}&sort=popularity`
    )
    return response.data
  }

  /**
   * Load Google Font
   */
  async loadGoogleFont(fontFamily: string, variants: string[]): Promise<void> {
    const variantsQuery = variants.join(',')
    const fontUrl = `https://fonts.googleapis.com/css2?family=${fontFamily.replace(
      / /g,
      '+'
    )}:wght@${variantsQuery}&display=swap`

    // Check if already loaded
    const existingLink = document.querySelector(`link[href="${fontUrl}"]`)
    if (existingLink) return

    // Create and append link element
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = fontUrl
    document.head.appendChild(link)

    // Wait for font to load
    return new Promise((resolve, reject) => {
      link.onload = () => resolve()
      link.onerror = () => reject(new Error('Failed to load font'))
    })
  }
}

// ============================================================================
// Export Singleton Instance
// ============================================================================

export const whiteLabelService = new WhiteLabelAPIService()
export default whiteLabelService
