/**
 * ThemePreview Component
 * Preview theme changes with export/import functionality
 */

'use client'

import React, { useState, useCallback } from 'react'
import { Download, Upload, Monitor, Tablet, Smartphone, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { usePreview } from '../../hooks/use-preview'
import {
  useExportTheme,
  useImportTheme,
  downloadThemeExport,
  parseThemeImport,
} from '../../hooks/use-white-label-config'
import type { Theme, PreviewMode, PreviewContext } from '../../types'

interface ThemePreviewProps {
  theme?: Theme
}

export const ThemePreview: React.FC<ThemePreviewProps> = ({ theme }) => {
  const {
    previewSettings,
    setMode,
    setContext,
    zoomIn,
    zoomOut,
    resetZoom,
    getDeviceDimensions,
  } = usePreview()

  const exportTheme = useExportTheme()
  const importTheme = useImportTheme()

  const [isExporting, setIsExporting] = useState(false)
  const [isImporting, setIsImporting] = useState(false)

  const handleExport = useCallback(async () => {
    if (!theme) return

    setIsExporting(true)
    try {
      const result = await exportTheme.mutateAsync({
        themeId: theme.id,
        includeLogos: true,
      })
      downloadThemeExport(result, `${theme.name}-export.json`)
    } catch (error) {
      console.error('Export failed:', error)
    } finally {
      setIsExporting(false)
    }
  }, [theme, exportTheme])

  const handleImport = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setIsImporting(true)
    try {
      const themeData = await parseThemeImport(file)
      await importTheme.mutateAsync({
        themeData,
        overwrite: false,
      })
    } catch (error) {
      console.error('Import failed:', error)
    } finally {
      setIsImporting(false)
    }
  }, [importTheme])

  const dimensions = getDeviceDimensions()
  const scale = previewSettings.zoom / 100

  return (
    <div className="space-y-4">
      {/* Controls */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Theme Preview</CardTitle>
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleExport}
                disabled={isExporting || !theme}
              >
                <Download className="w-4 h-4 mr-2" />
                {isExporting ? 'Exporting...' : 'Export'}
              </Button>
              <label>
                <input
                  type="file"
                  accept="application/json"
                  onChange={handleImport}
                  className="hidden"
                  disabled={isImporting}
                />
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isImporting}
                  onClick={() => {}}
                  as="span"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  {isImporting ? 'Importing...' : 'Import'}
                </Button>
              </label>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            {/* Device Selection */}
            <div className="flex items-center space-x-2">
              <Button
                variant={previewSettings.mode === 'DESKTOP' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setMode('DESKTOP')}
              >
                <Monitor className="w-4 h-4" />
              </Button>
              <Button
                variant={previewSettings.mode === 'TABLET' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setMode('TABLET')}
              >
                <Tablet className="w-4 h-4" />
              </Button>
              <Button
                variant={previewSettings.mode === 'MOBILE' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setMode('SMARTPHONE')}
              >
                <Smartphone className="w-4 h-4" />
              </Button>
            </div>

            {/* Zoom Controls */}
            <div className="flex items-center space-x-2">
              <Button variant="outline" size="sm" onClick={zoomOut}>
                <ZoomOut className="w-4 h-4" />
              </Button>
              <span className="text-sm font-medium w-16 text-center">
                {previewSettings.zoom}%
              </span>
              <Button variant="outline" size="sm" onClick={zoomIn}>
                <ZoomIn className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="sm" onClick={resetZoom}>
                <RotateCcw className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Preview Tabs */}
      <Tabs value={previewSettings.context} onValueChange={(v) => setContext(v as PreviewContext)}>
        <TabsList>
          <TabsTrigger value="DASHBOARD">Dashboard</TabsTrigger>
          <TabsTrigger value="LOGIN">Login</TabsTrigger>
          <TabsTrigger value="EMAIL">Email</TabsTrigger>
        </TabsList>

        <TabsContent value="DASHBOARD">
          <Card>
            <CardContent className="p-6">
              <div
                className="border rounded-lg overflow-hidden"
                style={{
                  width: dimensions.width * scale,
                  height: dimensions.height * scale,
                  transformOrigin: 'top left',
                  margin: '0 auto',
                }}
              >
                <DashboardPreview theme={theme} />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="LOGIN">
          <Card>
            <CardContent className="p-6">
              <div
                className="border rounded-lg overflow-hidden"
                style={{
                  width: dimensions.width * scale,
                  height: dimensions.height * scale,
                  transformOrigin: 'top left',
                  margin: '0 auto',
                }}
              >
                <LoginPreview theme={theme} />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="EMAIL">
          <Card>
            <CardContent className="p-6">
              <div
                className="border rounded-lg overflow-hidden bg-white"
                style={{
                  width: 600 * scale,
                  transformOrigin: 'top left',
                  margin: '0 auto',
                }}
              >
                <EmailPreview theme={theme} />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Theme JSON Export */}
      {theme && (
        <Card>
          <CardHeader>
            <CardTitle>Theme Configuration</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="bg-gray-100 p-4 rounded-lg overflow-auto max-h-96 text-xs">
              {JSON.stringify(theme, null, 2)}
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// Preview Components
const DashboardPreview: React.FC<{ theme?: Theme }> = ({ theme }) => (
  <div className="p-6 space-y-4" style={{ backgroundColor: theme?.colorSchemes.light.background.hex }}>
    <div className="flex items-center justify-between">
      <div className="flex items-center space-x-4">
        {theme?.logos[0] && (
          <img src={theme.logos[0].url} alt="Logo" className="h-8" />
        )}
        <h1 className="text-2xl font-bold" style={{ color: theme?.colorSchemes.light.foreground.hex }}>
          Dashboard
        </h1>
      </div>
    </div>
    <div className="grid grid-cols-4 gap-4">
      {['Keywords', 'Rankings', 'Backlinks', 'Traffic'].map((metric) => (
        <div key={metric} className="p-4 bg-white rounded-lg shadow">
          <p className="text-sm text-gray-600">{metric}</p>
          <p className="text-2xl font-bold" style={{ color: theme?.colorSchemes.light.palette.primary.hex }}>
            1,234
          </p>
        </div>
      ))}
    </div>
  </div>
)

const LoginPreview: React.FC<{ theme?: Theme }> = ({ theme }) => (
  <div className="flex items-center justify-center h-full" style={{ backgroundColor: theme?.colorSchemes.light.background.hex }}>
    <div className="w-96 p-8 bg-white rounded-lg shadow-lg">
      {theme?.logos[0] && (
        <img src={theme.logos[0].url} alt="Logo" className="h-12 mx-auto mb-6" />
      )}
      <h2 className="text-2xl font-bold text-center mb-6">Welcome Back</h2>
      <div className="space-y-4">
        <input type="email" placeholder="Email" className="w-full p-2 border rounded" />
        <input type="password" placeholder="Password" className="w-full p-2 border rounded" />
        <button
          className="w-full p-2 text-white rounded"
          style={{ backgroundColor: theme?.colorSchemes.light.palette.primary.hex }}
        >
          Sign In
        </button>
      </div>
    </div>
  </div>
)

const EmailPreview: React.FC<{ theme?: Theme }> = ({ theme }) => (
  <div className="p-6 bg-white">
    {theme?.logos[0] && (
      <img src={theme.logos[0].url} alt="Logo" className="h-8 mb-4" />
    )}
    <h1 className="text-2xl font-bold mb-4">Welcome to Our Platform!</h1>
    <p className="mb-4">Thank you for joining us. We're excited to have you on board.</p>
    <button
      className="px-6 py-2 text-white rounded"
      style={{ backgroundColor: theme?.colorSchemes.light.palette.primary.hex }}
    >
      Get Started
    </button>
  </div>
)

export default ThemePreview
