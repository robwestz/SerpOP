/**
 * TextWidget Component
 * Pre-built widget for displaying text content (Heading, Paragraph, Markdown)
 */

'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { DashboardWidget } from '../types';
import { Card, CardContent } from '@/components/ui/card';
import ReactMarkdown from 'react-markdown';

interface TextWidgetProps {
  widget: DashboardWidget;
  className?: string;
}

export const TextWidget: React.FC<TextWidgetProps> = ({ widget, className }) => {
  const { displayOptions } = widget.config;

  // Get content from widget data source or default content
  const content = widget.dataSource.parameters?.content || 'Add your text content here...';
  const textType = widget.type.replace('text-', '');

  const renderContent = () => {
    switch (textType) {
      case 'heading':
        return (
          <h2
            className="text-2xl font-bold"
            style={{
              fontSize: widget.style.fontSize || '24px',
              fontWeight: widget.style.fontWeight || 'bold',
              color: widget.style.color,
            }}
          >
            {content}
          </h2>
        );

      case 'paragraph':
        return (
          <p
            className="text-gray-700 leading-relaxed"
            style={{
              fontSize: widget.style.fontSize || '14px',
              fontWeight: widget.style.fontWeight || 'normal',
              color: widget.style.color,
            }}
          >
            {content}
          </p>
        );

      case 'markdown':
        return (
          <div
            className="prose prose-sm max-w-none"
            style={{
              fontSize: widget.style.fontSize || '14px',
              color: widget.style.color,
            }}
          >
            <ReactMarkdown>{content}</ReactMarkdown>
          </div>
        );

      case 'html':
        return (
          <div
            className="text-content"
            style={{
              fontSize: widget.style.fontSize || '14px',
              color: widget.style.color,
            }}
            dangerouslySetInnerHTML={{ __html: content }}
          />
        );

      default:
        return (
          <p className="text-gray-700" style={{ color: widget.style.color }}>
            {content}
          </p>
        );
    }
  };

  // For heading widgets without title display, render directly without card
  if (textType === 'heading' && !displayOptions.showTitle) {
    return (
      <div
        className={cn('h-full flex items-center', className)}
        style={{
          backgroundColor: widget.style.backgroundColor,
          padding: `${widget.style.padding || 16}px`,
        }}
      >
        {renderContent()}
      </div>
    );
  }

  return (
    <Card className={cn('h-full', className)} style={widget.style}>
      <CardContent
        className="h-full flex flex-col justify-center"
        style={{
          padding: `${widget.style.padding || 16}px`,
        }}
      >
        {renderContent()}
      </CardContent>
    </Card>
  );
};

export default TextWidget;
