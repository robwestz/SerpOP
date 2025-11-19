/**
 * DashboardTemplates Component
 * Template gallery with categories, preview, and usage
 */

'use client';

import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { useQuery } from '@tanstack/react-query';
import { dashboardAPI } from '../../services/dashboard-api.service';
import { DashboardTemplate } from '../../types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Search, Star, TrendingUp, BarChart, Target, Briefcase, Eye, Plus } from 'lucide-react';

interface DashboardTemplatesProps {
  onUseTemplate?: (templateId: string) => void;
  className?: string;
}

const categoryIcons: Record<string, React.ReactNode> = {
  seo: <Search className="h-4 w-4" />,
  analytics: <BarChart className="h-4 w-4" />,
  marketing: <Target className="h-4 w-4" />,
  executive: <Briefcase className="h-4 w-4" />,
};

export const DashboardTemplates: React.FC<DashboardTemplatesProps> = ({
  onUseTemplate,
  className,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewTemplate, setPreviewTemplate] = useState<DashboardTemplate | null>(null);

  // Fetch templates
  const { data, isLoading } = useQuery({
    queryKey: ['templates', selectedCategory, searchQuery],
    queryFn: () =>
      dashboardAPI.getTemplates({
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        search: searchQuery || undefined,
      }),
  });

  const templates = data?.templates || [];
  const categories = data?.categories || [];

  const handleUseTemplate = (templateId: string) => {
    onUseTemplate?.(templateId);
    setPreviewTemplate(null);
  };

  return (
    <div className={cn('flex flex-col h-full bg-white', className)}>
      {/* Header */}
      <div className="p-6 border-b">
        <h2 className="text-2xl font-bold mb-2">Dashboard Templates</h2>
        <p className="text-gray-600">
          Start with a pre-built template and customize it to your needs
        </p>

        {/* Search */}
        <div className="relative mt-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search templates..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Content */}
      <ScrollArea className="flex-1">
        <div className="p-6">
          <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
            <TabsList className="mb-6">
              <TabsTrigger value="all">All Templates</TabsTrigger>
              {categories.map((cat) => (
                <TabsTrigger key={cat.id} value={cat.id}>
                  {categoryIcons[cat.id]}
                  <span className="ml-2">{cat.name}</span>
                </TabsTrigger>
              ))}
            </TabsList>

            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {templates.map((template) => (
                  <Card key={template.id} className="hover:shadow-lg transition-shadow">
                    <CardHeader>
                      <div className="aspect-video bg-gray-100 rounded-lg mb-3 overflow-hidden">
                        {template.thumbnail ? (
                          <img
                            src={template.thumbnail}
                            alt={template.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="flex items-center justify-center h-full text-gray-400">
                            <BarChart className="h-12 w-12" />
                          </div>
                        )}
                      </div>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-lg mb-1">
                            {template.name}
                          </CardTitle>
                          <CardDescription>{template.description}</CardDescription>
                        </div>
                        {template.featured && (
                          <Badge variant="secondary" className="ml-2">
                            <Star className="h-3 w-3 mr-1" />
                            Featured
                          </Badge>
                        )}
                      </div>
                    </CardHeader>
                    <CardFooter className="flex gap-2">
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={() => setPreviewTemplate(template)}
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        Preview
                      </Button>
                      <Button
                        className="flex-1"
                        onClick={() => handleUseTemplate(template.id)}
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Use Template
                      </Button>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            )}

            {templates.length === 0 && !isLoading && (
              <div className="text-center py-12 text-gray-400">
                <Search className="h-16 w-16 mx-auto mb-4 opacity-50" />
                <p>No templates found</p>
              </div>
            )}
          </Tabs>
        </div>
      </ScrollArea>

      {/* Preview Dialog */}
      <Dialog
        open={!!previewTemplate}
        onOpenChange={(open) => !open && setPreviewTemplate(null)}
      >
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>{previewTemplate?.name}</DialogTitle>
            <DialogDescription>{previewTemplate?.description}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden">
              {previewTemplate?.thumbnail && (
                <img
                  src={previewTemplate.thumbnail}
                  alt={previewTemplate.name}
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div className="flex items-center gap-2">
              {previewTemplate?.tags.map((tag) => (
                <Badge key={tag} variant="outline">
                  {tag}
                </Badge>
              ))}
            </div>
            <div className="flex gap-2">
              <Button
                className="flex-1"
                onClick={() => previewTemplate && handleUseTemplate(previewTemplate.id)}
              >
                Use This Template
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DashboardTemplates;
