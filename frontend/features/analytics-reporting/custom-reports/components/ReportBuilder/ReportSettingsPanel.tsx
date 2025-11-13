/**
 * ReportSettingsPanel Component
 *
 * Modal panel for configuring report-level settings.
 */

'use client';

import React from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Card } from '@/components/ui/card';
import type { ReportSettings, ReportLayout } from '../../types';

// ============================================================================
// TYPES
// ============================================================================

interface ReportSettingsPanelProps {
  settings: ReportSettings;
  layout: ReportLayout;
  onSettingsUpdate: (settings: Partial<ReportSettings>) => void;
  onLayoutUpdate: (layout: Partial<ReportLayout>) => void;
  onClose: () => void;
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function ReportSettingsPanel({
  settings,
  layout,
  onSettingsUpdate,
  onLayoutUpdate,
  onClose,
}: ReportSettingsPanelProps) {
  return (
    <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm">
      <div className="fixed inset-y-0 right-0 w-[600px] bg-background shadow-lg border-l">
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b">
            <h2 className="text-lg font-semibold">Report Settings</h2>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-6">
            {/* General Settings */}
            <section>
              <h3 className="text-sm font-medium mb-4">General</h3>
              <div className="space-y-4">
                <div>
                  <Label>Report Name</Label>
                  <Input
                    value={settings.name}
                    onChange={(e) => onSettingsUpdate({ name: e.target.value })}
                    placeholder="Enter report name"
                  />
                </div>

                <div>
                  <Label>Description</Label>
                  <Textarea
                    value={settings.description || ''}
                    onChange={(e) => onSettingsUpdate({ description: e.target.value })}
                    placeholder="Enter report description"
                    rows={3}
                  />
                </div>
              </div>
            </section>

            <Separator />

            {/* Layout Settings */}
            <section>
              <h3 className="text-sm font-medium mb-4">Layout</h3>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Columns</Label>
                    <Input
                      type="number"
                      value={layout.columns}
                      onChange={(e) =>
                        onLayoutUpdate({ columns: parseInt(e.target.value) || 12 })
                      }
                      min={1}
                      max={24}
                    />
                  </div>

                  <div>
                    <Label>Row Height (px)</Label>
                    <Input
                      type="number"
                      value={layout.rowHeight}
                      onChange={(e) =>
                        onLayoutUpdate({ rowHeight: parseInt(e.target.value) || 40 })
                      }
                      min={20}
                    />
                  </div>

                  <div>
                    <Label>Gap (px)</Label>
                    <Input
                      type="number"
                      value={layout.gap}
                      onChange={(e) =>
                        onLayoutUpdate({ gap: parseInt(e.target.value) || 16 })
                      }
                      min={0}
                    />
                  </div>

                  <div>
                    <Label>Padding (px)</Label>
                    <Input
                      type="number"
                      value={layout.padding}
                      onChange={(e) =>
                        onLayoutUpdate({ padding: parseInt(e.target.value) || 24 })
                      }
                      min={0}
                    />
                  </div>
                </div>

                <div>
                  <Label>Background Color</Label>
                  <div className="flex gap-2">
                    <Input
                      type="color"
                      value={layout.backgroundColor || '#ffffff'}
                      onChange={(e) =>
                        onLayoutUpdate({ backgroundColor: e.target.value })
                      }
                      className="w-20"
                    />
                    <Input
                      value={layout.backgroundColor || ''}
                      onChange={(e) =>
                        onLayoutUpdate({ backgroundColor: e.target.value })
                      }
                      placeholder="#ffffff"
                    />
                  </div>
                </div>
              </div>
            </section>

            <Separator />

            {/* Page Settings */}
            <section>
              <h3 className="text-sm font-medium mb-4">Page Settings</h3>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Orientation</Label>
                    <Select
                      value={settings.pageOrientation}
                      onValueChange={(value: any) =>
                        onSettingsUpdate({ pageOrientation: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="portrait">Portrait</SelectItem>
                        <SelectItem value="landscape">Landscape</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Page Size</Label>
                    <Select
                      value={settings.pageSize}
                      onValueChange={(value: any) =>
                        onSettingsUpdate({ pageSize: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="a4">A4</SelectItem>
                        <SelectItem value="letter">Letter</SelectItem>
                        <SelectItem value="legal">Legal</SelectItem>
                        <SelectItem value="tabloid">Tabloid</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <Label>Show Page Numbers</Label>
                  <Switch
                    checked={settings.showPageNumbers}
                    onCheckedChange={(checked) =>
                      onSettingsUpdate({ showPageNumbers: checked })
                    }
                  />
                </div>
              </div>
            </section>

            <Separator />

            {/* Branding */}
            <section>
              <h3 className="text-sm font-medium mb-4">Branding</h3>
              <div className="space-y-4">
                <div>
                  <Label>Logo URL</Label>
                  <Input
                    value={settings.logo || ''}
                    onChange={(e) => onSettingsUpdate({ logo: e.target.value })}
                    placeholder="https://example.com/logo.png"
                  />
                </div>

                <div>
                  <Label>Logo Position</Label>
                  <Select
                    value={settings.logoPosition}
                    onValueChange={(value: any) =>
                      onSettingsUpdate({ logoPosition: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select position" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="left">Left</SelectItem>
                      <SelectItem value="center">Center</SelectItem>
                      <SelectItem value="right">Right</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Header Text</Label>
                  <Input
                    value={settings.headerText || ''}
                    onChange={(e) => onSettingsUpdate({ headerText: e.target.value })}
                    placeholder="Enter header text"
                  />
                </div>

                <div>
                  <Label>Footer Text</Label>
                  <Input
                    value={settings.footerText || ''}
                    onChange={(e) => onSettingsUpdate({ footerText: e.target.value })}
                    placeholder="Enter footer text"
                  />
                </div>
              </div>
            </section>

            <Separator />

            {/* Theme */}
            {settings.theme && (
              <section>
                <h3 className="text-sm font-medium mb-4">Theme</h3>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Primary Color</Label>
                      <Input
                        type="color"
                        value={settings.theme.primaryColor}
                        onChange={(e) =>
                          onSettingsUpdate({
                            theme: { ...settings.theme, primaryColor: e.target.value },
                          })
                        }
                      />
                    </div>

                    <div>
                      <Label>Secondary Color</Label>
                      <Input
                        type="color"
                        value={settings.theme.secondaryColor}
                        onChange={(e) =>
                          onSettingsUpdate({
                            theme: {
                              ...settings.theme,
                              secondaryColor: e.target.value,
                            },
                          })
                        }
                      />
                    </div>

                    <div>
                      <Label>Accent Color</Label>
                      <Input
                        type="color"
                        value={settings.theme.accentColor}
                        onChange={(e) =>
                          onSettingsUpdate({
                            theme: { ...settings.theme, accentColor: e.target.value },
                          })
                        }
                      />
                    </div>

                    <div>
                      <Label>Text Color</Label>
                      <Input
                        type="color"
                        value={settings.theme.textColor}
                        onChange={(e) =>
                          onSettingsUpdate({
                            theme: { ...settings.theme, textColor: e.target.value },
                          })
                        }
                      />
                    </div>
                  </div>

                  <div>
                    <Label>Font Family</Label>
                    <Input
                      value={settings.theme.fontFamily}
                      onChange={(e) =>
                        onSettingsUpdate({
                          theme: { ...settings.theme, fontFamily: e.target.value },
                        })
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <Label>Enable Shadows</Label>
                    <Switch
                      checked={settings.theme.shadows}
                      onCheckedChange={(checked) =>
                        onSettingsUpdate({
                          theme: { ...settings.theme, shadows: checked },
                        })
                      }
                    />
                  </div>
                </div>
              </section>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2 px-6 py-4 border-t">
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
