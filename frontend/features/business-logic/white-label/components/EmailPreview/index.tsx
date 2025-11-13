/**
 * EmailPreview Component
 * Preview email templates across different email clients
 */

'use client'

import React, { useState } from 'react'
import { Monitor, Smartphone, Sun, Moon } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { usePreviewEmailTemplate } from '../../hooks/use-email-templates'
import type { EmailTemplate } from '../../types'

interface EmailPreviewProps {
  template?: EmailTemplate
  variables?: Record<string, any>
}

export const EmailPreview: React.FC<EmailPreviewProps> = ({
  template,
  variables = {},
}) => {
  const [deviceMode, setDeviceMode] = useState<'desktop' | 'mobile'>('desktop')
  const [darkMode, setDarkMode] = useState(false)
  const [selectedClient, setSelectedClient] = useState('gmail')

  const { data: preview } = usePreviewEmailTemplate(
    template?.id || '',
    variables,
    { enabled: !!template }
  )

  const emailClients = [
    { id: 'gmail', name: 'Gmail', icon: '📧' },
    { id: 'outlook', name: 'Outlook', icon: '📨' },
    { id: 'apple', name: 'Apple Mail', icon: '✉️' },
    { id: 'yahoo', name: 'Yahoo', icon: '📬' },
  ]

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Email Preview</CardTitle>
            <div className="flex items-center space-x-2">
              <Button
                variant={deviceMode === 'desktop' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setDeviceMode('desktop')}
              >
                <Monitor className="w-4 h-4" />
              </Button>
              <Button
                variant={deviceMode === 'mobile' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setDeviceMode('mobile')}
              >
                <Smartphone className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDarkMode(!darkMode)}
              >
                {darkMode ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Email Client Tabs */}
          <Tabs value={selectedClient} onValueChange={setSelectedClient}>
            <TabsList>
              {emailClients.map((client) => (
                <TabsTrigger key={client.id} value={client.id}>
                  <span className="mr-2">{client.icon}</span>
                  {client.name}
                </TabsTrigger>
              ))}
            </TabsList>

            {emailClients.map((client) => (
              <TabsContent key={client.id} value={client.id}>
                <div
                  className={`border rounded-lg overflow-hidden ${
                    darkMode ? 'bg-gray-900' : 'bg-white'
                  }`}
                  style={{
                    width: deviceMode === 'desktop' ? '100%' : '375px',
                    margin: '0 auto',
                  }}
                >
                  {/* Email Client Chrome */}
                  <div className={`p-3 border-b ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-gray-50'}`}>
                    <div className="text-sm">
                      <div className="font-semibold">
                        {template?.fromName || 'Sender Name'}
                      </div>
                      <div className="text-gray-600">
                        {template?.fromEmail || 'sender@example.com'}
                      </div>
                      <div className="font-medium mt-1">
                        {template?.subject || 'Email Subject'}
                      </div>
                    </div>
                  </div>

                  {/* Email Content */}
                  <div className="p-6">
                    {preview ? (
                      <div
                        dangerouslySetInnerHTML={{ __html: preview.html }}
                        className={darkMode ? 'text-white' : 'text-gray-900'}
                      />
                    ) : (
                      <div className="text-center text-gray-500 py-8">
                        No preview available
                      </div>
                    )}
                  </div>
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>

      {/* Preview Details */}
      {template && (
        <Card>
          <CardHeader>
            <CardTitle>Template Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Name:</span>
              <span className="font-medium">{template.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Type:</span>
              <span className="font-medium">{template.type}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Blocks:</span>
              <span className="font-medium">{template.blocks.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Version:</span>
              <span className="font-medium">{template.version}</span>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default EmailPreview
