/**
 * EmailTemplateBuilder Component
 * Email template builder with drag-and-drop functionality and variable insertion
 */

'use client'

import React, { useState, useCallback } from 'react'
import { Plus, Trash2, Eye, Send, Code, Type, Image, Link, Divide } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  useEmailTemplates,
  useCreateEmailTemplate,
  useUpdateEmailTemplate,
  useSendTestEmail,
  sortBlocksByOrder,
  addBlock,
  removeBlock,
  updateBlockContent,
  generateHTMLFromBlocks,
  validateEmailTemplate,
} from '../../hooks/use-email-templates'
import type { EmailTemplate, EmailBlock, EmailTemplateType } from '../../types'

interface EmailTemplateBuilderProps {
  templateId?: string
}

export const EmailTemplateBuilder: React.FC<EmailTemplateBuilderProps> = ({ templateId }) => {
  const { data: templates = [] } = useEmailTemplates()
  const createTemplate = useCreateEmailTemplate()
  const updateTemplate = useUpdateEmailTemplate()
  const sendTest = useSendTestEmail()

  const [currentTemplate, setCurrentTemplate] = useState<Partial<EmailTemplate>>({
    name: '',
    subject: '',
    fromName: '',
    fromEmail: '',
    blocks: [],
    type: 'CUSTOM' as EmailTemplateType,
  })
  const [editorMode, setEditorMode] = useState<'visual' | 'html'>('visual')
  const [selectedBlock, setSelectedBlock] = useState<EmailBlock | null>(null)
  const [testEmail, setTestEmail] = useState('')
  const [showVariables, setShowVariables] = useState(false)

  const handleAddBlock = useCallback((type: EmailBlock['type']) => {
    const newBlock: EmailBlock = {
      id: `block-${Date.now()}`,
      type,
      content: getDefaultContent(type),
      order: currentTemplate.blocks?.length || 0,
    }

    setCurrentTemplate((prev) => ({
      ...prev,
      blocks: addBlock(prev.blocks || [], newBlock),
    }))
  }, [currentTemplate.blocks])

  const handleRemoveBlock = useCallback((blockId: string) => {
    setCurrentTemplate((prev) => ({
      ...prev,
      blocks: removeBlock(prev.blocks || [], blockId),
    }))
  }, [])

  const handleUpdateBlock = useCallback((blockId: string, content: string) => {
    setCurrentTemplate((prev) => ({
      ...prev,
      blocks: updateBlockContent(prev.blocks || [], blockId, content),
    }))
  }, [])

  const handleSave = useCallback(async () => {
    const validation = validateEmailTemplate(currentTemplate)
    if (!validation.valid) {
      alert(validation.errors.join('\n'))
      return
    }

    if (templateId) {
      await updateTemplate.mutateAsync({
        templateId,
        ...currentTemplate,
      } as any)
    } else {
      await createTemplate.mutateAsync(currentTemplate as any)
    }
  }, [currentTemplate, templateId, createTemplate, updateTemplate])

  const handleSendTest = useCallback(async () => {
    if (!testEmail || !templateId) return

    await sendTest.mutateAsync({
      templateId,
      recipientEmail: testEmail,
      variables: {
        firstName: 'John',
        companyName: 'Acme Inc',
      },
    })
  }, [testEmail, templateId, sendTest])

  const variables = [
    { key: '{{firstName}}', label: 'First Name' },
    { key: '{{lastName}}', label: 'Last Name' },
    { key: '{{email}}', label: 'Email' },
    { key: '{{companyName}}', label: 'Company Name' },
    { key: '{{url}}', label: 'URL' },
  ]

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Editor */}
      <div className="lg:col-span-2 space-y-4">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Email Template Builder</CardTitle>
              <Button onClick={handleSave} disabled={createTemplate.isPending || updateTemplate.isPending}>
                {createTemplate.isPending || updateTemplate.isPending ? 'Saving...' : 'Save Template'}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Template Settings */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Template Name</Label>
                <Input
                  value={currentTemplate.name || ''}
                  onChange={(e) => setCurrentTemplate({ ...currentTemplate, name: e.target.value })}
                  placeholder="Welcome Email"
                />
              </div>
              <div>
                <Label>Template Type</Label>
                <select
                  value={currentTemplate.type}
                  onChange={(e) =>
                    setCurrentTemplate({ ...currentTemplate, type: e.target.value as EmailTemplateType })
                  }
                  className="w-full p-2 border rounded"
                >
                  <option value="WELCOME">Welcome</option>
                  <option value="PASSWORD_RESET">Password Reset</option>
                  <option value="INVOICE">Invoice</option>
                  <option value="CUSTOM">Custom</option>
                </select>
              </div>
            </div>

            <div>
              <Label>Subject Line</Label>
              <Input
                value={currentTemplate.subject || ''}
                onChange={(e) => setCurrentTemplate({ ...currentTemplate, subject: e.target.value })}
                placeholder="Welcome to {{companyName}}!"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>From Name</Label>
                <Input
                  value={currentTemplate.fromName || ''}
                  onChange={(e) => setCurrentTemplate({ ...currentTemplate, fromName: e.target.value })}
                  placeholder="Company Name"
                />
              </div>
              <div>
                <Label>From Email</Label>
                <Input
                  value={currentTemplate.fromEmail || ''}
                  onChange={(e) =>
                    setCurrentTemplate({ ...currentTemplate, fromEmail: e.target.value })
                  }
                  placeholder="noreply@example.com"
                  type="email"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Content Builder */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Content Blocks</CardTitle>
              <Tabs value={editorMode} onValueChange={(v) => setEditorMode(v as any)}>
                <TabsList>
                  <TabsTrigger value="visual">Visual</TabsTrigger>
                  <TabsTrigger value="html">HTML</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </CardHeader>
          <CardContent>
            {editorMode === 'visual' ? (
              <div className="space-y-3">
                {sortBlocksByOrder(currentTemplate.blocks || []).map((block) => (
                  <div
                    key={block.id}
                    className="p-4 border rounded-lg hover:border-primary transition-colors"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-600 uppercase">
                        {block.type}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveBlock(block.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                    <textarea
                      value={block.content}
                      onChange={(e) => handleUpdateBlock(block.id, e.target.value)}
                      className="w-full p-2 border rounded min-h-[80px]"
                      placeholder={`Enter ${block.type} content...`}
                    />
                  </div>
                ))}

                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleAddBlock('text')}
                  >
                    <Type className="w-4 h-4 mr-2" />
                    Text
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleAddBlock('button')}
                  >
                    <Link className="w-4 h-4 mr-2" />
                    Button
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleAddBlock('image')}
                  >
                    <Image className="w-4 h-4 mr-2" />
                    Image
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleAddBlock('divider')}
                  >
                    <Divide className="w-4 h-4 mr-2" />
                    Divider
                  </Button>
                </div>
              </div>
            ) : (
              <textarea
                value={currentTemplate.html || generateHTMLFromBlocks(currentTemplate.blocks || [])}
                onChange={(e) => setCurrentTemplate({ ...currentTemplate, html: e.target.value })}
                className="w-full p-4 border rounded font-mono text-sm min-h-[400px]"
              />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Sidebar */}
      <div className="space-y-4">
        {/* Variables */}
        <Card>
          <CardHeader>
            <CardTitle>Variables</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {variables.map((variable) => (
                <button
                  key={variable.key}
                  onClick={() => {
                    navigator.clipboard.writeText(variable.key)
                  }}
                  className="w-full p-2 text-left border rounded hover:bg-gray-50 transition-colors"
                >
                  <div className="font-mono text-sm text-primary">{variable.key}</div>
                  <div className="text-xs text-gray-600">{variable.label}</div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Test Email */}
        <Card>
          <CardHeader>
            <CardTitle>Send Test Email</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input
              type="email"
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
              placeholder="test@example.com"
            />
            <Button
              className="w-full"
              onClick={handleSendTest}
              disabled={!testEmail || !templateId || sendTest.isPending}
            >
              <Send className="w-4 h-4 mr-2" />
              {sendTest.isPending ? 'Sending...' : 'Send Test'}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

const getDefaultContent = (type: EmailBlock['type']): string => {
  const defaults = {
    header: '<h1>Welcome!</h1>',
    text: 'Your content here...',
    button: 'Click Here',
    image: 'https://via.placeholder.com/600x200',
    divider: '',
    footer: 'Copyright © 2025',
    social: 'Social Links',
  }
  return defaults[type] || ''
}

export default EmailTemplateBuilder
