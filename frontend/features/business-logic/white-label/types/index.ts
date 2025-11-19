/**
 * White-Label Customization Types & Interfaces
 * Comprehensive type definitions for white-label system
 */

// ============================================================================
// Branding Types
// ============================================================================

export enum LogoType {
  PRIMARY = 'PRIMARY',
  SECONDARY = 'SECONDARY',
  FAVICON = 'FAVICON',
  WATERMARK = 'WATERMARK',
}

export enum LogoPosition {
  LEFT = 'LEFT',
  CENTER = 'CENTER',
  RIGHT = 'RIGHT',
}

export interface Logo {
  id: string
  type: LogoType
  url: string
  urlDark?: string
  width: number
  height: number
  position: LogoPosition
  altText: string
  fileSize: number
  format: string
  uploadedAt: Date
}

export interface LogoConstraints {
  maxWidth: number
  maxHeight: number
  maxFileSize: number
  allowedFormats: string[]
  aspectRatio?: number
  requireDarkVersion?: boolean
}

// ============================================================================
// Color Scheme Types
// ============================================================================

export enum ColorSchemeType {
  LIGHT = 'LIGHT',
  DARK = 'DARK',
  AUTO = 'AUTO',
}

export interface Color {
  name: string
  hex: string
  rgb: string
  hsl: string
  opacity?: number
}

export interface ColorPalette {
  primary: Color
  secondary: Color
  accent: Color
  success: Color
  warning: Color
  error: Color
  info: Color
  neutral: {
    50: Color
    100: Color
    200: Color
    300: Color
    400: Color
    500: Color
    600: Color
    700: Color
    800: Color
    900: Color
  }
}

export interface ColorScheme {
  id: string
  name: string
  type: ColorSchemeType
  palette: ColorPalette
  background: Color
  foreground: Color
  border: Color
  muted: Color
  card: Color
  popover: Color
  createdAt: Date
  updatedAt: Date
}

export interface ContrastRatio {
  foreground: string
  background: string
  ratio: number
  wcagAA: boolean
  wcagAAA: boolean
}

// ============================================================================
// Typography Types
// ============================================================================

export enum FontWeight {
  THIN = '100',
  EXTRA_LIGHT = '200',
  LIGHT = '300',
  NORMAL = '400',
  MEDIUM = '500',
  SEMI_BOLD = '600',
  BOLD = '700',
  EXTRA_BOLD = '800',
  BLACK = '900',
}

export interface FontFamily {
  name: string
  family: string
  category: 'serif' | 'sans-serif' | 'monospace' | 'display' | 'handwriting'
  variants: string[]
  googleFontId?: string
  fallback: string
}

export interface Typography {
  id: string
  headingFont: FontFamily
  bodyFont: FontFamily
  monoFont: FontFamily
  fontSizeBase: number
  fontSizeScale: number
  lineHeight: number
  letterSpacing: number
  fontWeights: {
    heading: FontWeight
    body: FontWeight
    bold: FontWeight
  }
  createdAt: Date
  updatedAt: Date
}

// ============================================================================
// Theme Types
// ============================================================================

export interface Theme {
  id: string
  name: string
  description?: string
  logos: Logo[]
  colorSchemes: {
    light: ColorScheme
    dark: ColorScheme
  }
  typography: Typography
  borderRadius: number
  spacing: number
  shadowIntensity: number
  animationSpeed: number
  metadata?: Record<string, any>
  createdAt: Date
  updatedAt: Date
}

export interface ThemePreset {
  id: string
  name: string
  description: string
  thumbnail?: string
  theme: Theme
  popular?: boolean
  category: string
  tags: string[]
}

// ============================================================================
// Domain Management Types
// ============================================================================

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
  type: DNSRecordType
  name: string
  value: string
  ttl: number
  priority?: number
}

export interface SSLCertificate {
  id: string
  domain: string
  issuer: string
  validFrom: Date
  validTo: Date
  status: 'active' | 'expiring' | 'expired' | 'pending'
  autoRenew: boolean
}

export interface CustomDomain {
  id: string
  domain: string
  subdomain?: string
  fullDomain: string
  status: DomainStatus
  isPrimary: boolean
  verificationMethod: 'txt' | 'cname'
  verificationToken: string
  dnsRecords: DNSRecord[]
  sslCertificate?: SSLCertificate
  lastCheckedAt?: Date
  verifiedAt?: Date
  addedAt: Date
  metadata?: Record<string, any>
}

export interface DomainVerificationResult {
  domain: string
  verified: boolean
  errors?: string[]
  dnsRecordsFound: DNSRecord[]
  recommendations?: string[]
}

export interface DNSProvider {
  id: string
  name: string
  website: string
  logo: string
  instructions: string
  supportsAPI: boolean
}

// ============================================================================
// Email Template Types
// ============================================================================

export enum EmailTemplateType {
  WELCOME = 'WELCOME',
  PASSWORD_RESET = 'PASSWORD_RESET',
  EMAIL_VERIFICATION = 'EMAIL_VERIFICATION',
  INVOICE = 'INVOICE',
  PAYMENT_RECEIVED = 'PAYMENT_RECEIVED',
  PAYMENT_FAILED = 'PAYMENT_FAILED',
  SUBSCRIPTION_CREATED = 'SUBSCRIPTION_CREATED',
  SUBSCRIPTION_RENEWED = 'SUBSCRIPTION_RENEWED',
  SUBSCRIPTION_CANCELED = 'SUBSCRIPTION_CANCELED',
  REPORT_READY = 'REPORT_READY',
  ALERT = 'ALERT',
  CUSTOM = 'CUSTOM',
}

export interface EmailVariable {
  key: string
  label: string
  description: string
  example: string
  required: boolean
}

export interface EmailBlock {
  id: string
  type: 'header' | 'text' | 'button' | 'image' | 'divider' | 'footer' | 'social'
  content: string
  styles?: Record<string, any>
  order: number
}

export interface EmailTemplate {
  id: string
  type: EmailTemplateType
  name: string
  description: string
  subject: string
  preheader?: string
  fromName: string
  fromEmail: string
  replyTo?: string
  blocks: EmailBlock[]
  html?: string
  variables: EmailVariable[]
  version: number
  isDefault: boolean
  createdAt: Date
  updatedAt: Date
  metadata?: Record<string, any>
}

export interface EmailClient {
  id: string
  name: string
  icon: string
  previewAvailable: boolean
}

export interface EmailTestRequest {
  templateId: string
  recipientEmail: string
  variables: Record<string, any>
}

// ============================================================================
// Landing Page Types
// ============================================================================

export enum SectionType {
  HERO = 'HERO',
  FEATURES = 'FEATURES',
  PRICING = 'PRICING',
  TESTIMONIALS = 'TESTIMONIALS',
  FAQ = 'FAQ',
  CTA = 'CTA',
  CONTACT = 'CONTACT',
  FOOTER = 'FOOTER',
  CUSTOM = 'CUSTOM',
}

export interface SectionTemplate {
  id: string
  type: SectionType
  name: string
  description: string
  thumbnail: string
  defaultContent: Record<string, any>
  customizable: string[]
}

export interface PageSection {
  id: string
  type: SectionType
  templateId: string
  content: Record<string, any>
  styles?: Record<string, any>
  order: number
  visible: boolean
}

export interface CTAButton {
  text: string
  url: string
  style: 'primary' | 'secondary' | 'outline' | 'ghost'
  icon?: string
  openInNewTab: boolean
}

export interface SEOSettings {
  title: string
  description: string
  keywords: string[]
  ogImage?: string
  ogTitle?: string
  ogDescription?: string
  twitterCard?: 'summary' | 'summary_large_image' | 'app' | 'player'
  canonicalUrl?: string
  noIndex?: boolean
  noFollow?: boolean
}

export interface LandingPage {
  id: string
  name: string
  slug: string
  sections: PageSection[]
  seoSettings: SEOSettings
  customCSS?: string
  customJS?: string
  published: boolean
  publishedAt?: Date
  previewUrl: string
  liveUrl?: string
  version: number
  createdAt: Date
  updatedAt: Date
  metadata?: Record<string, any>
}

export interface PageAnalytics {
  pageId: string
  views: number
  uniqueVisitors: number
  bounceRate: number
  avgTimeOnPage: number
  conversions: number
  conversionRate: number
  topReferrers: { source: string; visits: number }[]
  deviceBreakdown: { device: string; percentage: number }[]
}

// ============================================================================
// White-Label Configuration Types
// ============================================================================

export interface WhiteLabelConfig {
  id: string
  tenantId: string
  brandName: string
  companyName: string
  supportEmail: string
  supportUrl?: string
  theme: Theme
  customDomains: CustomDomain[]
  emailTemplates: EmailTemplate[]
  landingPages: LandingPage[]
  features: {
    customDomain: boolean
    emailCustomization: boolean
    landingPages: boolean
    removeProviderBranding: boolean
    customCSS: boolean
    whitelistedIPs?: string[]
  }
  createdAt: Date
  updatedAt: Date
  metadata?: Record<string, any>
}

// ============================================================================
// Preview Types
// ============================================================================

export enum PreviewMode {
  DESKTOP = 'DESKTOP',
  TABLET = 'TABLET',
  MOBILE = 'MOBILE',
}

export enum PreviewContext {
  DASHBOARD = 'DASHBOARD',
  LOGIN = 'LOGIN',
  EMAIL = 'EMAIL',
  LANDING_PAGE = 'LANDING_PAGE',
}

export interface PreviewSettings {
  mode: PreviewMode
  context: PreviewContext
  showGrid: boolean
  showRulers: boolean
  zoom: number
}

export interface ThemeExport {
  version: string
  theme: Theme
  exportedAt: Date
  exportedBy: string
}

// ============================================================================
// Validation Types
// ============================================================================

export interface ValidationError {
  field: string
  message: string
  code: string
}

export interface ValidationResult {
  valid: boolean
  errors: ValidationError[]
  warnings?: string[]
}

export interface LogoValidation extends ValidationResult {
  dimensions?: { width: number; height: number }
  fileSize?: number
  format?: string
}

export interface ColorValidation extends ValidationResult {
  contrastRatios?: ContrastRatio[]
}

export interface DomainValidation extends ValidationResult {
  dnsPropagated?: boolean
  sslValid?: boolean
}

// ============================================================================
// API Request/Response Types
// ============================================================================

export interface GetWhiteLabelConfigRequest {
  tenantId?: string
  includeTheme?: boolean
  includeDomains?: boolean
  includeTemplates?: boolean
}

export interface GetWhiteLabelConfigResponse {
  config: WhiteLabelConfig
  analytics?: {
    totalCustomDomains: number
    activeDomains: number
    customTemplates: number
    landingPages: number
  }
}

export interface UpdateBrandingRequest {
  brandName?: string
  companyName?: string
  supportEmail?: string
  supportUrl?: string
  logos?: Partial<Logo>[]
  theme?: Partial<Theme>
}

export interface UpdateBrandingResponse {
  config: WhiteLabelConfig
  updated: string[]
}

export interface UploadLogoRequest {
  file: File
  type: LogoType
  position?: LogoPosition
  altText: string
}

export interface UploadLogoResponse {
  logo: Logo
  url: string
}

export interface CreateDomainRequest {
  domain: string
  subdomain?: string
  isPrimary?: boolean
  verificationMethod: 'txt' | 'cname'
}

export interface CreateDomainResponse {
  domain: CustomDomain
  verificationInstructions: string
  dnsRecords: DNSRecord[]
}

export interface VerifyDomainRequest {
  domainId: string
}

export interface VerifyDomainResponse {
  domain: CustomDomain
  result: DomainVerificationResult
}

export interface CreateEmailTemplateRequest {
  type: EmailTemplateType
  name: string
  description?: string
  subject: string
  fromName: string
  fromEmail: string
  blocks: EmailBlock[]
  variables?: EmailVariable[]
}

export interface CreateEmailTemplateResponse {
  template: EmailTemplate
}

export interface UpdateEmailTemplateRequest {
  templateId: string
  name?: string
  subject?: string
  blocks?: EmailBlock[]
  html?: string
}

export interface UpdateEmailTemplateResponse {
  template: EmailTemplate
  version: number
}

export interface SendTestEmailRequest {
  templateId: string
  recipientEmail: string
  variables: Record<string, any>
}

export interface SendTestEmailResponse {
  sent: boolean
  messageId: string
}

export interface CreateLandingPageRequest {
  name: string
  slug: string
  sections: Partial<PageSection>[]
  seoSettings: SEOSettings
}

export interface CreateLandingPageResponse {
  page: LandingPage
  previewUrl: string
}

export interface UpdateLandingPageRequest {
  pageId: string
  name?: string
  sections?: Partial<PageSection>[]
  seoSettings?: Partial<SEOSettings>
  customCSS?: string
  customJS?: string
}

export interface UpdateLandingPageResponse {
  page: LandingPage
  version: number
}

export interface PublishLandingPageRequest {
  pageId: string
  publish: boolean
}

export interface PublishLandingPageResponse {
  page: LandingPage
  liveUrl: string
}

export interface ImportThemeRequest {
  themeData: ThemeExport
  overwrite?: boolean
}

export interface ImportThemeResponse {
  theme: Theme
  imported: string[]
}

export interface ExportThemeRequest {
  themeId?: string
  includeLogos?: boolean
}

export interface ExportThemeResponse {
  export: ThemeExport
  downloadUrl: string
}

// ============================================================================
// UI State Types
// ============================================================================

export interface BrandingUIState {
  activeTab: 'logo' | 'colors' | 'typography' | 'preview'
  selectedLogo?: Logo
  editingColor?: string
  previewSettings: PreviewSettings
  unsavedChanges: boolean
  isLoading: boolean
  error?: string
}

export interface DomainUIState {
  showAddDomain: boolean
  showDNSGuide: boolean
  selectedDomain?: CustomDomain
  selectedProvider?: DNSProvider
  verifyingDomain?: string
  isLoading: boolean
  error?: string
}

export interface EmailTemplateUIState {
  activeTemplate?: EmailTemplate
  selectedBlock?: EmailBlock
  editorMode: 'visual' | 'html'
  previewClient: EmailClient
  showVariables: boolean
  isLoading: boolean
  error?: string
}

export interface LandingPageUIState {
  activePage?: LandingPage
  selectedSection?: PageSection
  previewSettings: PreviewSettings
  showSEOSettings: boolean
  isDragging: boolean
  isLoading: boolean
  error?: string
}

// ============================================================================
// Google Fonts API Types
// ============================================================================

export interface GoogleFont {
  family: string
  variants: string[]
  subsets: string[]
  category: string
  files: Record<string, string>
  kind: string
}

export interface GoogleFontsResponse {
  kind: string
  items: GoogleFont[]
}

// ============================================================================
// Export all types
// ============================================================================

export type {
  Logo,
  LogoConstraints,
  Color,
  ColorPalette,
  ColorScheme,
  ContrastRatio,
  FontFamily,
  Typography,
  Theme,
  ThemePreset,
  CustomDomain,
  DNSRecord,
  SSLCertificate,
  DomainVerificationResult,
  DNSProvider,
  EmailTemplate,
  EmailBlock,
  EmailVariable,
  EmailClient,
  EmailTestRequest,
  LandingPage,
  PageSection,
  SectionTemplate,
  CTAButton,
  SEOSettings,
  PageAnalytics,
  WhiteLabelConfig,
  PreviewSettings,
  ThemeExport,
  ValidationError,
  ValidationResult,
  LogoValidation,
  ColorValidation,
  DomainValidation,
  GoogleFont,
  GoogleFontsResponse,
}
