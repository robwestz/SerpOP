/**
 * PagePreview Component
 * Preview landing pages with responsive breakpoints
 */

'use client'

import React, { useState } from 'react'
import { Monitor, Tablet, Smartphone, ExternalLink, Share2, ZoomIn, ZoomOut } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useLandingPageAnalytics } from '../../hooks/use-landing-pages'
import type { LandingPage, PreviewMode } from '../../types'

interface PagePreviewProps {
  page?: LandingPage
}

export const PagePreview: React.FC<PagePreviewProps> = ({ page }) => {
  const [deviceMode, setDeviceMode] = useState<PreviewMode>('DESKTOP')
  const [zoom, setZoom] = useState(100)

  const { data: analytics } = useLandingPageAnalytics(
    page?.id || '',
    { enabled: !!page && page.published }
  )

  const getDeviceDimensions = () => {
    const dimensions = {
      DESKTOP: { width: 1440, height: 900 },
      TABLET: { width: 768, height: 1024 },
      MOBILE: { width: 375, height: 667 },
    }
    return dimensions[deviceMode]
  }

  const dimensions = getDeviceDimensions()
  const scale = zoom / 100

  const handleShare = async () => {
    if (!page?.previewUrl) return

    try {
      await navigator.clipboard.writeText(page.previewUrl)
      alert('Preview URL copied to clipboard!')
    } catch (error) {
      console.error('Failed to copy:', error)
    }
  }

  const handleOpenPreview = () => {
    if (page?.previewUrl) {
      window.open(page.previewUrl, '_blank')
    }
  }

  return (
    <div className="space-y-4">
      {/* Controls */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <CardTitle>Page Preview</CardTitle>
              {page?.published && (
                <Badge variant="default">Published</Badge>
              )}
            </div>
            <div className="flex items-center space-x-2">
              <Button variant="outline" size="sm" onClick={handleShare}>
                <Share2 className="w-4 h-4 mr-2" />
                Share
              </Button>
              <Button variant="outline" size="sm" onClick={handleOpenPreview}>
                <ExternalLink className="w-4 h-4 mr-2" />
                Open
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            {/* Device Selection */}
            <div className="flex items-center space-x-2">
              <Button
                variant={deviceMode === 'DESKTOP' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setDeviceMode('DESKTOP')}
              >
                <Monitor className="w-4 h-4 mr-2" />
                Desktop
              </Button>
              <Button
                variant={deviceMode === 'TABLET' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setDeviceMode('TABLET')}
              >
                <Tablet className="w-4 h-4 mr-2" />
                Tablet
              </Button>
              <Button
                variant={deviceMode === 'MOBILE' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setDeviceMode('MOBILE')}
              >
                <Smartphone className="w-4 h-4 mr-2" />
                Mobile
              </Button>
            </div>

            {/* Zoom Controls */}
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setZoom(Math.max(25, zoom - 10))}
              >
                <ZoomOut className="w-4 h-4" />
              </Button>
              <span className="text-sm font-medium w-16 text-center">
                {zoom}%
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setZoom(Math.min(200, zoom + 10))}
              >
                <ZoomIn className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Preview Window */}
      <Card>
        <CardContent className="p-6">
          <div
            className="border rounded-lg overflow-hidden bg-white mx-auto"
            style={{
              width: dimensions.width * scale,
              height: dimensions.height * scale,
            }}
          >
            {page ? (
              <iframe
                src={page.previewUrl}
                title="Page Preview"
                className="w-full h-full border-0"
                style={{
                  transform: `scale(${scale})`,
                  transformOrigin: 'top left',
                  width: dimensions.width,
                  height: dimensions.height,
                }}
              />
            ) : (
              <div className="flex items-center justify-center h-full text-gray-500">
                No page to preview
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Analytics (if published) */}
      {page?.published && analytics && (
        <Card>
          <CardHeader>
            <CardTitle>Page Analytics</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-primary">
                  {analytics.views.toLocaleString()}
                </p>
                <p className="text-sm text-gray-600">Total Views</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-primary">
                  {analytics.uniqueVisitors.toLocaleString()}
                </p>
                <p className="text-sm text-gray-600">Unique Visitors</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-primary">
                  {analytics.bounceRate.toFixed(1)}%
                </p>
                <p className="text-sm text-gray-600">Bounce Rate</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-primary">
                  {analytics.conversionRate.toFixed(1)}%
                </p>
                <p className="text-sm text-gray-600">Conversion Rate</p>
              </div>
            </div>

            {/* Device Breakdown */}
            {analytics.deviceBreakdown.length > 0 && (
              <div className="mt-6">
                <h4 className="text-sm font-medium mb-3">Device Breakdown</h4>
                <div className="space-y-2">
                  {analytics.deviceBreakdown.map((device) => (
                    <div key={device.device} className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">{device.device}</span>
                      <div className="flex items-center space-x-2">
                        <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary"
                            style={{ width: `${device.percentage}%` }}
                          />
                        </div>
                        <span className="text-sm font-medium w-12 text-right">
                          {device.percentage.toFixed(0)}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Top Referrers */}
            {analytics.topReferrers.length > 0 && (
              <div className="mt-6">
                <h4 className="text-sm font-medium mb-3">Top Referrers</h4>
                <div className="space-y-2">
                  {analytics.topReferrers.slice(0, 5).map((referrer, index) => (
                    <div key={index} className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">{referrer.source}</span>
                      <span className="font-medium">{referrer.visits}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* SEO Preview */}
      {page && (
        <Card>
          <CardHeader>
            <CardTitle>SEO Preview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="border rounded-lg p-4">
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 w-10 h-10 bg-primary rounded-full flex items-center justify-center text-white font-bold">
                  {page.name.charAt(0)}
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-medium text-blue-600 hover:underline cursor-pointer">
                    {page.seoSettings.title || page.name}
                  </h3>
                  <p className="text-xs text-green-700 mb-1">
                    {page.liveUrl || page.previewUrl}
                  </p>
                  <p className="text-sm text-gray-700">
                    {page.seoSettings.description || 'No description available'}
                  </p>
                </div>
              </div>
            </div>

            {/* Social Media Preview */}
            {page.seoSettings.ogImage && (
              <div className="mt-4 border rounded-lg overflow-hidden">
                <img
                  src={page.seoSettings.ogImage}
                  alt="OG Image"
                  className="w-full h-48 object-cover"
                />
                <div className="p-3 bg-gray-50">
                  <p className="font-medium text-sm">
                    {page.seoSettings.ogTitle || page.seoSettings.title}
                  </p>
                  <p className="text-xs text-gray-600 mt-1">
                    {page.seoSettings.ogDescription || page.seoSettings.description}
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default PagePreview
