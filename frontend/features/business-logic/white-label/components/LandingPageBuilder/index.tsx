/**
 * LandingPageBuilder Component
 * Drag-and-drop landing page builder with section templates
 */

'use client'

import React, { useState, useCallback } from 'react'
import { Plus, Trash2, Eye, Settings, GripVertical, Save, Globe } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  useLandingPages,
  useSectionTemplates,
  useCreateLandingPage,
  useUpdateLandingPage,
  usePublishLandingPage,
  createSectionFromTemplate,
  sortSectionsByOrder,
  reorderSections,
  removeSection,
  validateLandingPage,
  calculateSEOScore,
  getSEORecommendations,
} from '../../hooks/use-landing-pages'
import type { LandingPage, PageSection, SectionTemplate, SEOSettings } from '../../types'

interface LandingPageBuilderProps {
  pageId?: string
}

export const LandingPageBuilder: React.FC<LandingPageBuilderProps> = ({ pageId }) => {
  const { data: pages = [] } = useLandingPages()
  const { data: templates = [] } = useSectionTemplates()
  const createPage = useCreateLandingPage()
  const updatePage = useUpdateLandingPage()
  const publishPage = usePublishLandingPage()

  const [currentPage, setCurrentPage] = useState<Partial<LandingPage>>({
    name: '',
    slug: '',
    sections: [],
    seoSettings: {
      title: '',
      description: '',
      keywords: [],
    } as SEOSettings,
  })
  const [showSEOSettings, setShowSEOSettings] = useState(false)
  const [selectedSection, setSelectedSection] = useState<PageSection | null>(null)

  const handleAddSection = useCallback((template: SectionTemplate) => {
    const newSection = createSectionFromTemplate(
      template,
      currentPage.sections?.length || 0
    )

    setCurrentPage((prev) => ({
      ...prev,
      sections: [...(prev.sections || []), newSection],
    }))
  }, [currentPage.sections])

  const handleRemoveSection = useCallback((sectionId: string) => {
    setCurrentPage((prev) => ({
      ...prev,
      sections: removeSection(prev.sections || [], sectionId),
    }))
  }, [])

  const handleReorderSection = useCallback((fromIndex: number, toIndex: number) => {
    setCurrentPage((prev) => ({
      ...prev,
      sections: reorderSections(prev.sections || [], fromIndex, toIndex),
    }))
  }, [])

  const handleSave = useCallback(async () => {
    const validation = validateLandingPage(currentPage)
    if (!validation.valid) {
      alert(validation.errors.join('\n'))
      return
    }

    if (pageId) {
      await updatePage.mutateAsync({
        pageId,
        ...currentPage,
      } as any)
    } else {
      await createPage.mutateAsync(currentPage as any)
    }
  }, [currentPage, pageId, createPage, updatePage])

  const handlePublish = useCallback(async () => {
    if (!pageId) {
      alert('Please save the page first')
      return
    }

    await publishPage.mutateAsync({
      pageId,
      publish: !currentPage.published,
    })

    setCurrentPage((prev) => ({
      ...prev,
      published: !prev.published,
    }))
  }, [pageId, currentPage.published, publishPage])

  const seoScore = calculateSEOScore(currentPage as LandingPage)
  const seoRecommendations = getSEORecommendations(currentPage as LandingPage)

  const sectionsByType = templates.reduce((acc, template) => {
    if (!acc[template.type]) {
      acc[template.type] = []
    }
    acc[template.type].push(template)
    return acc
  }, {} as Record<string, SectionTemplate[]>)

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Main Builder */}
      <div className="lg:col-span-2 space-y-4">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Landing Page Builder</CardTitle>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  onClick={handleSave}
                  disabled={createPage.isPending || updatePage.isPending}
                >
                  <Save className="w-4 h-4 mr-2" />
                  {createPage.isPending || updatePage.isPending ? 'Saving...' : 'Save'}
                </Button>
                <Button
                  variant={currentPage.published ? 'default' : 'outline'}
                  onClick={handlePublish}
                  disabled={publishPage.isPending}
                >
                  <Globe className="w-4 h-4 mr-2" />
                  {currentPage.published ? 'Published' : 'Publish'}
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Page Settings */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Page Name</Label>
                <Input
                  value={currentPage.name || ''}
                  onChange={(e) => setCurrentPage({ ...currentPage, name: e.target.value })}
                  placeholder="My Landing Page"
                />
              </div>
              <div>
                <Label>Slug</Label>
                <Input
                  value={currentPage.slug || ''}
                  onChange={(e) => setCurrentPage({ ...currentPage, slug: e.target.value })}
                  placeholder="my-landing-page"
                />
              </div>
            </div>

            {/* Sections */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium">Page Sections</h3>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowSEOSettings(!showSEOSettings)}
                >
                  <Settings className="w-4 h-4 mr-2" />
                  SEO Settings
                </Button>
              </div>

              <div className="space-y-3">
                {sortSectionsByOrder(currentPage.sections || []).map((section, index) => (
                  <div
                    key={section.id}
                    className="p-4 border rounded-lg hover:border-primary transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <GripVertical className="w-5 h-5 text-gray-400 cursor-move" />
                        <div>
                          <p className="font-medium">{section.type}</p>
                          <p className="text-sm text-gray-500">
                            {section.visible ? 'Visible' : 'Hidden'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedSection(section)}
                        >
                          <Settings className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveSection(section.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}

                {currentPage.sections?.length === 0 && (
                  <div className="text-center text-gray-500 py-8">
                    No sections yet. Add sections from the sidebar.
                  </div>
                )}
              </div>
            </div>

            {/* SEO Settings */}
            {showSEOSettings && (
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>SEO Settings</CardTitle>
                    <div className="text-sm">
                      <span className="text-gray-600">SEO Score:</span>
                      <span className={`ml-2 font-bold ${seoScore >= 80 ? 'text-green-600' : seoScore >= 50 ? 'text-yellow-600' : 'text-red-600'}`}>
                        {seoScore}/100
                      </span>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label>Meta Title</Label>
                    <Input
                      value={currentPage.seoSettings?.title || ''}
                      onChange={(e) =>
                        setCurrentPage({
                          ...currentPage,
                          seoSettings: {
                            ...currentPage.seoSettings!,
                            title: e.target.value,
                          },
                        })
                      }
                      placeholder="Awesome Landing Page"
                      maxLength={60}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      {currentPage.seoSettings?.title?.length || 0}/60 characters
                    </p>
                  </div>

                  <div>
                    <Label>Meta Description</Label>
                    <textarea
                      value={currentPage.seoSettings?.description || ''}
                      onChange={(e) =>
                        setCurrentPage({
                          ...currentPage,
                          seoSettings: {
                            ...currentPage.seoSettings!,
                            description: e.target.value,
                          },
                        })
                      }
                      placeholder="A brief description of your landing page"
                      className="w-full p-2 border rounded"
                      rows={3}
                      maxLength={160}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      {currentPage.seoSettings?.description?.length || 0}/160 characters
                    </p>
                  </div>

                  {seoRecommendations.length > 0 && (
                    <div className="p-3 bg-blue-50 rounded-lg">
                      <p className="text-sm font-medium text-blue-900 mb-2">
                        Recommendations:
                      </p>
                      <ul className="text-sm text-blue-800 space-y-1">
                        {seoRecommendations.slice(0, 3).map((rec, i) => (
                          <li key={i}>• {rec}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Section Templates Sidebar */}
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Section Templates</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="all">
              <TabsList className="w-full">
                <TabsTrigger value="all" className="flex-1">All</TabsTrigger>
                <TabsTrigger value="hero" className="flex-1">Hero</TabsTrigger>
                <TabsTrigger value="content" className="flex-1">Content</TabsTrigger>
              </TabsList>

              <TabsContent value="all" className="space-y-3 mt-4">
                {templates.map((template) => (
                  <button
                    key={template.id}
                    onClick={() => handleAddSection(template)}
                    className="w-full p-3 border rounded-lg text-left hover:border-primary hover:bg-primary/5 transition-colors"
                  >
                    <div className="aspect-video bg-gray-200 rounded mb-2">
                      {template.thumbnail && (
                        <img
                          src={template.thumbnail}
                          alt={template.name}
                          className="w-full h-full object-cover rounded"
                        />
                      )}
                    </div>
                    <p className="font-medium text-sm">{template.name}</p>
                    <p className="text-xs text-gray-500">{template.description}</p>
                  </button>
                ))}

                {templates.length === 0 && (
                  <div className="text-center text-gray-500 py-8 text-sm">
                    No templates available
                  </div>
                )}
              </TabsContent>

              <TabsContent value="hero">
                {/* Hero templates */}
              </TabsContent>

              <TabsContent value="content">
                {/* Content templates */}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default LandingPageBuilder
