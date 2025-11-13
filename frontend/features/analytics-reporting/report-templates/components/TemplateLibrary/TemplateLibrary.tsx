/**
 * TemplateLibrary Component
 */

'use client';

import React, { useState } from 'react';
import { Search, Star, Download } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useTemplates, useCreateFromTemplate } from '../../hooks/use-templates';
import type { TemplateCategory } from '../../types';

interface TemplateLibraryProps {
  onSelectTemplate?: (templateId: string) => void;
  projectId: string;
}

export function TemplateLibrary({ onSelectTemplate, projectId }: TemplateLibraryProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<TemplateCategory | undefined>();
  const { data, isLoading } = useTemplates({ search, category });
  const createFromTemplate = useCreateFromTemplate();

  const handleUseTemplate = async (templateId: string) => {
    try {
      await createFromTemplate.mutateAsync({
        templateId,
        data: { name: 'New Report from Template', projectId },
      });
      onSelectTemplate?.(templateId);
    } catch (error) {
      console.error('Failed to create from template:', error);
    }
  };

  if (isLoading) {
    return <div className="p-8 text-center">Loading templates...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search templates..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {data?.templates.map((template) => (
          <Card key={template.id} className="p-4 hover:shadow-lg transition-shadow">
            {template.thumbnail && (
              <img
                src={template.thumbnail}
                alt={template.name}
                className="w-full h-32 object-cover rounded-md mb-3"
              />
            )}
            <div className="space-y-2">
              <div className="flex items-start justify-between">
                <h3 className="font-semibold line-clamp-1">{template.name}</h3>
                {template.isPremium && <Badge variant="secondary">PRO</Badge>}
              </div>
              <p className="text-sm text-muted-foreground line-clamp-2">
                {template.description}
              </p>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                <span>{template.rating?.toFixed(1) || 'N/A'}</span>
                <span className="ml-2">
                  <Download className="h-4 w-4 inline" /> {template.usageCount || 0}
                </span>
              </div>
              <Button
                className="w-full"
                onClick={() => handleUseTemplate(template.id)}
                disabled={createFromTemplate.isPending}
              >
                Use Template
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {data?.templates.length === 0 && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">No templates found</p>
        </div>
      )}
    </div>
  );
}
