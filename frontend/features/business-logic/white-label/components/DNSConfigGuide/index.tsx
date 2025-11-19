/**
 * DNSConfigGuide Component
 * Step-by-step DNS configuration guide with provider-specific instructions
 */

'use client'

import React, { useState } from 'react'
import { Copy, Check, ExternalLink, ChevronRight } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useDNSProviders, generateVerificationInstructions } from '../../hooks/use-domains'
import type { CustomDomain, DNSProvider } from '../../types'

interface DNSConfigGuideProps {
  domain: CustomDomain
  onClose?: () => void
}

export const DNSConfigGuide: React.FC<DNSConfigGuideProps> = ({ domain, onClose }) => {
  const { data: providers = [] } = useDNSProviders()
  const [selectedProvider, setSelectedProvider] = useState<DNSProvider | null>(null)
  const [copiedField, setCopiedField] = useState<string | null>(null)

  const copyToClipboard = async (text: string, field: string) => {
    await navigator.clipboard.writeText(text)
    setCopiedField(field)
    setTimeout(() => setCopiedField(null), 2000)
  }

  const instructions = generateVerificationInstructions(domain, selectedProvider || undefined)

  const popularProviders = providers.filter((p) =>
    ['GoDaddy', 'Cloudflare', 'Namecheap', 'Google Domains'].includes(p.name)
  )

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>DNS Configuration for {domain.fullDomain}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Provider Selection */}
        <div>
          <h3 className="font-medium mb-3">Select Your DNS Provider</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {popularProviders.map((provider) => (
              <button
                key={provider.id}
                onClick={() => setSelectedProvider(provider)}
                className={`p-4 border rounded-lg text-center hover:border-primary transition-colors ${
                  selectedProvider?.id === provider.id ? 'border-primary bg-primary/5' : ''
                }`}
              >
                <img src={provider.logo} alt={provider.name} className="h-8 mx-auto mb-2" />
                <p className="text-sm font-medium">{provider.name}</p>
              </button>
            ))}
          </div>
        </div>

        {/* DNS Records */}
        <div>
          <h3 className="font-medium mb-3">DNS Records to Add</h3>
          <div className="space-y-3">
            {domain.dnsRecords.map((record, index) => (
              <div key={index} className="p-4 bg-gray-50 rounded-lg space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{record.type} Record</span>
                  <Badge>{record.ttl}s TTL</Badge>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Name:</span>
                    <div className="flex items-center space-x-2">
                      <code className="bg-white px-2 py-1 rounded">{record.name}</code>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(record.name, `name-${index}`)}
                      >
                        {copiedField === `name-${index}` ? (
                          <Check className="w-4 h-4 text-green-600" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Value:</span>
                    <div className="flex items-center space-x-2">
                      <code className="bg-white px-2 py-1 rounded font-mono text-xs">
                        {record.value}
                      </code>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(record.value, `value-${index}`)}
                      >
                        {copiedField === `value-${index}` ? (
                          <Check className="w-4 h-4 text-green-600" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Instructions */}
        <div>
          <h3 className="font-medium mb-3">Setup Instructions</h3>
          <ol className="space-y-3">
            {instructions.map((instruction, index) => (
              <li key={index} className="flex items-start space-x-3">
                <span className="flex items-center justify-center w-6 h-6 bg-primary text-white rounded-full text-sm flex-shrink-0">
                  {index + 1}
                </span>
                <p className="text-sm text-gray-700 pt-0.5">{instruction}</p>
              </li>
            ))}
          </ol>
        </div>

        {/* Provider-Specific Help */}
        {selectedProvider && (
          <div className="p-4 bg-blue-50 rounded-lg">
            <div className="flex items-start space-x-3">
              <ExternalLink className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-blue-900">
                  {selectedProvider.name} Help Center
                </p>
                <p className="text-sm text-blue-700 mt-1">
                  Visit {selectedProvider.name}'s documentation for detailed instructions
                </p>
                <a
                  href={selectedProvider.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-blue-600 hover:text-blue-800 mt-2 inline-flex items-center"
                >
                  View Documentation
                  <ChevronRight className="w-4 h-4 ml-1" />
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Troubleshooting */}
        <div>
          <h3 className="font-medium mb-3">Troubleshooting</h3>
          <div className="space-y-2 text-sm text-gray-700">
            <p>• DNS changes can take up to 48 hours to propagate globally</p>
            <p>• Use a DNS checker tool to verify your records are live</p>
            <p>• Ensure you're adding records to the correct domain/subdomain</p>
            <p>• Double-check that there are no typos in the record values</p>
            <p>• Some providers require you to add a trailing dot to DNS values</p>
          </div>
        </div>

        {onClose && (
          <div className="flex justify-end">
            <Button onClick={onClose}>Close</Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

const Badge: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="px-2 py-1 bg-gray-200 text-gray-700 text-xs rounded">{children}</span>
)

export default DNSConfigGuide
