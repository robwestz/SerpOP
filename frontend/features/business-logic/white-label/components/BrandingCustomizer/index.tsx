/**
 * BrandingCustomizer Component
 * Comprehensive branding customization interface with logo, colors, typography, and preview
 */

'use client'

import React, { useState, useCallback, useEffect } from 'react'
import { Upload, X, Check, AlertCircle, Palette, Type, Image as ImageIcon } from 'lucide-react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { useWhiteLabelConfig } from '../../hooks/use-white-label-config'
import {
  useUploadLogo,
  useDeleteLogo,
  useValidateLogo,
  useUpdateBranding,
  useValidateColorContrast,
  calculateContrastRatio,
  meetsWCAGAA,
  meetsWCAGAAA,
} from '../../hooks/use-branding'
import { usePreview } from '../../hooks/use-preview'
import type { Logo, LogoType, LogoPosition, Color, Theme } from '../../types'

// ============================================================================
// Logo Upload Section Component
// ============================================================================

interface LogoUploadSectionProps {
  logos: Logo[]
  onUpload: (file: File, type: LogoType, position: LogoPosition, altText: string) => void
  onDelete: (logoId: string) => void
  isUploading: boolean
}

const LogoUploadSection: React.FC<LogoUploadSectionProps> = ({
  logos,
  onUpload,
  onDelete,
  isUploading,
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [logoType, setLogoType] = useState<LogoType>('PRIMARY')
  const [position, setPosition] = useState<LogoPosition>('LEFT')
  const [altText, setAltText] = useState('')
  const [preview, setPreview] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const validateLogo = useValidateLogo()

  const handleFileSelect = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0]
      if (!file) return

      setError(null)

      // Validate file
      const validation = await validateLogo.mutateAsync(file)
      if (!validation.valid) {
        setError(validation.errors[0]?.message || 'Invalid file')
        return
      }

      setSelectedFile(file)
      setPreview(URL.createObjectURL(file))
    },
    [validateLogo]
  )

  const handleUpload = useCallback(() => {
    if (!selectedFile || !altText) {
      setError('Please select a file and provide alt text')
      return
    }

    onUpload(selectedFile, logoType, position, altText)
    setSelectedFile(null)
    setPreview(null)
    setAltText('')
  }, [selectedFile, logoType, position, altText, onUpload])

  const handleRemove = useCallback((logoId: string) => {
    onDelete(logoId)
  }, [onDelete])

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Upload Area */}
        <Card>
          <CardHeader>
            <CardTitle>Upload Logo</CardTitle>
            <CardDescription>
              Upload your logo in PNG, JPEG, SVG, or WebP format (max 5MB)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-primary transition-colors">
              <input
                type="file"
                accept="image/png,image/jpeg,image/svg+xml,image/webp"
                onChange={handleFileSelect}
                className="hidden"
                id="logo-upload"
              />
              <label
                htmlFor="logo-upload"
                className="cursor-pointer flex flex-col items-center space-y-2"
              >
                <Upload className="w-12 h-12 text-gray-400" />
                <span className="text-sm text-gray-600">
                  Click to upload or drag and drop
                </span>
              </label>
            </div>

            {preview && (
              <div className="relative">
                <img
                  src={preview}
                  alt="Preview"
                  className="w-full h-32 object-contain bg-gray-100 rounded"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  className="absolute top-2 right-2"
                  onClick={() => {
                    setPreview(null)
                    setSelectedFile(null)
                  }}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            )}

            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-4">
              <div>
                <Label>Logo Type</Label>
                <select
                  value={logoType}
                  onChange={(e) => setLogoType(e.target.value as LogoType)}
                  className="w-full mt-1 rounded-md border border-gray-300 p-2"
                >
                  <option value="PRIMARY">Primary Logo</option>
                  <option value="SECONDARY">Secondary Logo</option>
                  <option value="FAVICON">Favicon</option>
                  <option value="WATERMARK">Watermark</option>
                </select>
              </div>

              <div>
                <Label>Position</Label>
                <select
                  value={position}
                  onChange={(e) => setPosition(e.target.value as LogoPosition)}
                  className="w-full mt-1 rounded-md border border-gray-300 p-2"
                >
                  <option value="LEFT">Left</option>
                  <option value="CENTER">Center</option>
                  <option value="RIGHT">Right</option>
                </select>
              </div>

              <div>
                <Label>Alt Text</Label>
                <Input
                  value={altText}
                  onChange={(e) => setAltText(e.target.value)}
                  placeholder="Company Logo"
                  className="mt-1"
                />
              </div>

              <Button
                onClick={handleUpload}
                disabled={!selectedFile || !altText || isUploading}
                className="w-full"
              >
                {isUploading ? 'Uploading...' : 'Upload Logo'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Uploaded Logos */}
        <Card>
          <CardHeader>
            <CardTitle>Uploaded Logos</CardTitle>
            <CardDescription>
              Manage your uploaded logos
            </CardDescription>
          </CardHeader>
          <CardContent>
            {logos.length === 0 ? (
              <div className="text-center text-gray-500 py-8">
                <ImageIcon className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                <p>No logos uploaded yet</p>
              </div>
            ) : (
              <div className="space-y-4">
                {logos.map((logo) => (
                  <div
                    key={logo.id}
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
                    <div className="flex items-center space-x-3">
                      <img
                        src={logo.url}
                        alt={logo.altText}
                        className="w-16 h-16 object-contain bg-gray-100 rounded"
                      />
                      <div>
                        <p className="font-medium">{logo.type}</p>
                        <p className="text-sm text-gray-500">
                          {logo.width}x{logo.height} • {logo.position}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemove(logo.id)}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

// ============================================================================
// Color Scheme Editor Component
// ============================================================================

interface ColorSchemeEditorProps {
  colors: Record<string, string>
  onChange: (colors: Record<string, string>) => void
}

const ColorSchemeEditor: React.FC<ColorSchemeEditorProps> = ({
  colors,
  onChange,
}) => {
  const [selectedColor, setSelectedColor] = useState<string>('primary')
  const [contrastRatio, setContrastRatio] = useState<number>(0)
  const validateContrast = useValidateColorContrast()

  const handleColorChange = useCallback(
    (key: string, value: string) => {
      onChange({ ...colors, [key]: value })
    },
    [colors, onChange]
  )

  useEffect(() => {
    if (colors.primary && colors.background) {
      const ratio = calculateContrastRatio(colors.primary, colors.background)
      setContrastRatio(ratio)
    }
  }, [colors.primary, colors.background])

  const colorFields = [
    { key: 'primary', label: 'Primary', description: 'Main brand color' },
    { key: 'secondary', label: 'Secondary', description: 'Supporting color' },
    { key: 'accent', label: 'Accent', description: 'Highlight color' },
    { key: 'success', label: 'Success', description: 'Success states' },
    { key: 'warning', label: 'Warning', description: 'Warning states' },
    { key: 'error', label: 'Error', description: 'Error states' },
    { key: 'background', label: 'Background', description: 'Page background' },
    { key: 'foreground', label: 'Foreground', description: 'Text color' },
  ]

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Color Palette</CardTitle>
          <CardDescription>
            Customize your brand colors and ensure proper contrast
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {colorFields.map((field) => (
              <div key={field.key} className="space-y-2">
                <Label>{field.label}</Label>
                <div className="flex items-center space-x-2">
                  <input
                    type="color"
                    value={colors[field.key] || '#000000'}
                    onChange={(e) => handleColorChange(field.key, e.target.value)}
                    className="w-12 h-12 rounded cursor-pointer"
                  />
                  <Input
                    value={colors[field.key] || '#000000'}
                    onChange={(e) => handleColorChange(field.key, e.target.value)}
                    placeholder="#000000"
                    className="font-mono"
                  />
                </div>
                <p className="text-xs text-gray-500">{field.description}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Contrast Checker */}
      <Card>
        <CardHeader>
          <CardTitle>Contrast Ratio Checker</CardTitle>
          <CardDescription>
            Ensure your colors meet WCAG accessibility standards
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-100 rounded-lg">
              <div>
                <p className="font-medium">Contrast Ratio</p>
                <p className="text-2xl font-bold">{contrastRatio.toFixed(2)}:1</p>
              </div>
              <div className="text-right space-y-1">
                <div className="flex items-center space-x-2">
                  {meetsWCAGAA(contrastRatio) ? (
                    <Check className="w-4 h-4 text-green-600" />
                  ) : (
                    <X className="w-4 h-4 text-red-600" />
                  )}
                  <span className="text-sm">WCAG AA</span>
                </div>
                <div className="flex items-center space-x-2">
                  {meetsWCAGAAA(contrastRatio) ? (
                    <Check className="w-4 h-4 text-green-600" />
                  ) : (
                    <X className="w-4 h-4 text-red-600" />
                  )}
                  <span className="text-sm">WCAG AAA</span>
                </div>
              </div>
            </div>

            <div
              className="p-6 rounded-lg"
              style={{
                backgroundColor: colors.background || '#ffffff',
                color: colors.primary || '#000000',
              }}
            >
              <p className="text-lg font-medium">Preview Text</p>
              <p className="text-sm mt-2">
                This is how your text will appear with these colors.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================================
// Typography Settings Component
// ============================================================================

interface TypographySettingsProps {
  typography: {
    headingFont: string
    bodyFont: string
    fontSize: number
  }
  onChange: (typography: any) => void
}

const TypographySettings: React.FC<TypographySettingsProps> = ({
  typography,
  onChange,
}) => {
  const popularFonts = [
    'Inter',
    'Roboto',
    'Open Sans',
    'Lato',
    'Montserrat',
    'Poppins',
    'Raleway',
    'PT Sans',
    'Merriweather',
    'Playfair Display',
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle>Typography</CardTitle>
        <CardDescription>
          Customize fonts and text styling
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <Label>Heading Font</Label>
          <select
            value={typography.headingFont}
            onChange={(e) =>
              onChange({ ...typography, headingFont: e.target.value })
            }
            className="w-full mt-1 rounded-md border border-gray-300 p-2"
          >
            {popularFonts.map((font) => (
              <option key={font} value={font}>
                {font}
              </option>
            ))}
          </select>
          <p
            className="mt-2 text-2xl font-bold"
            style={{ fontFamily: typography.headingFont }}
          >
            The quick brown fox jumps over the lazy dog
          </p>
        </div>

        <div>
          <Label>Body Font</Label>
          <select
            value={typography.bodyFont}
            onChange={(e) =>
              onChange({ ...typography, bodyFont: e.target.value })
            }
            className="w-full mt-1 rounded-md border border-gray-300 p-2"
          >
            {popularFonts.map((font) => (
              <option key={font} value={font}>
                {font}
              </option>
            ))}
          </select>
          <p
            className="mt-2"
            style={{ fontFamily: typography.bodyFont }}
          >
            The quick brown fox jumps over the lazy dog
          </p>
        </div>

        <div>
          <Label>Base Font Size: {typography.fontSize}px</Label>
          <input
            type="range"
            min="12"
            max="20"
            value={typography.fontSize}
            onChange={(e) =>
              onChange({ ...typography, fontSize: parseInt(e.target.value) })
            }
            className="w-full mt-2"
          />
        </div>
      </CardContent>
    </Card>
  )
}

// ============================================================================
// Main BrandingCustomizer Component
// ============================================================================

export const BrandingCustomizer: React.FC = () => {
  const { data: configData, isLoading } = useWhiteLabelConfig()
  const uploadLogo = useUploadLogo()
  const deleteLogo = useDeleteLogo()
  const updateBranding = useUpdateBranding()

  const [activeTab, setActiveTab] = useState('logo')
  const [colors, setColors] = useState<Record<string, string>>({
    primary: '#3b82f6',
    secondary: '#8b5cf6',
    accent: '#10b981',
    success: '#10b981',
    warning: '#f59e0b',
    error: '#ef4444',
    background: '#ffffff',
    foreground: '#000000',
  })
  const [typography, setTypography] = useState({
    headingFont: 'Inter',
    bodyFont: 'Inter',
    fontSize: 16,
  })

  const handleLogoUpload = useCallback(
    async (file: File, type: LogoType, position: LogoPosition, altText: string) => {
      await uploadLogo.mutateAsync({ file, type, position, altText })
    },
    [uploadLogo]
  )

  const handleLogoDelete = useCallback(
    async (logoId: string) => {
      await deleteLogo.mutateAsync(logoId)
    },
    [deleteLogo]
  )

  const handleSave = useCallback(async () => {
    await updateBranding.mutateAsync({
      theme: {
        colorSchemes: {
          light: {
            palette: colors as any,
          },
        },
        typography: typography as any,
      },
    })
  }, [colors, typography, updateBranding])

  if (isLoading) {
    return <div>Loading...</div>
  }

  const logos = configData?.config.theme.logos || []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Branding Customization</h2>
          <p className="text-gray-600">
            Customize your logos, colors, and typography
          </p>
        </div>
        <Button onClick={handleSave} disabled={updateBranding.isPending}>
          {updateBranding.isPending ? 'Saving...' : 'Save Changes'}
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="logo">
            <ImageIcon className="w-4 h-4 mr-2" />
            Logo
          </TabsTrigger>
          <TabsTrigger value="colors">
            <Palette className="w-4 h-4 mr-2" />
            Colors
          </TabsTrigger>
          <TabsTrigger value="typography">
            <Type className="w-4 h-4 mr-2" />
            Typography
          </TabsTrigger>
        </TabsList>

        <TabsContent value="logo">
          <LogoUploadSection
            logos={logos}
            onUpload={handleLogoUpload}
            onDelete={handleLogoDelete}
            isUploading={uploadLogo.isPending}
          />
        </TabsContent>

        <TabsContent value="colors">
          <ColorSchemeEditor colors={colors} onChange={setColors} />
        </TabsContent>

        <TabsContent value="typography">
          <TypographySettings
            typography={typography}
            onChange={setTypography}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default BrandingCustomizer
