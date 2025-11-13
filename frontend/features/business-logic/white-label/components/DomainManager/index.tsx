/**
 * DomainManager Component
 * Manage custom domains with DNS configuration and verification
 */

'use client'

import React, { useState, useCallback } from 'react'
import { Plus, Check, X, AlertCircle, RefreshCw, Shield, Copy, ExternalLink } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import {
  useCustomDomains,
  useCreateDomain,
  useVerifyDomain,
  useDeleteDomain,
  useSetPrimaryDomain,
  useDomainHealth,
  isDomainVerified,
  domainHasSSL,
  getSSLStatusLabel,
  validateDomainFormat,
} from '../../hooks/use-domains'
import type { CustomDomain, DomainStatus } from '../../types'

// ============================================================================
// Add Domain Dialog Component
// ============================================================================

interface AddDomainDialogProps {
  isOpen: boolean
  onClose: () => void
  onAdd: (domain: string, subdomain?: string) => void
}

const AddDomainDialog: React.FC<AddDomainDialogProps> = ({ isOpen, onClose, onAdd }) => {
  const [domain, setDomain] = useState('')
  const [subdomain, setSubdomain] = useState('')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = useCallback(() => {
    setError(null)

    const fullDomain = subdomain ? `${subdomain}.${domain}` : domain
    const validation = validateDomainFormat(fullDomain)

    if (!validation.valid) {
      setError(validation.error || 'Invalid domain')
      return
    }

    onAdd(domain, subdomain || undefined)
    setDomain('')
    setSubdomain('')
    onClose()
  }, [domain, subdomain, onAdd, onClose])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Add Custom Domain</CardTitle>
          <CardDescription>
            Connect your own domain to your white-label platform
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Subdomain (optional)</Label>
            <Input
              value={subdomain}
              onChange={(e) => setSubdomain(e.target.value)}
              placeholder="app"
              className="mt-1"
            />
          </div>

          <div>
            <Label>Domain *</Label>
            <Input
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              placeholder="example.com"
              className="mt-1"
            />
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="flex justify-end space-x-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={!domain}>
              Add Domain
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================================
// Domain Card Component
// ============================================================================

interface DomainCardProps {
  domain: CustomDomain
  onVerify: (domainId: string) => void
  onDelete: (domainId: string) => void
  onSetPrimary: (domainId: string) => void
  onShowDNS: (domain: CustomDomain) => void
}

const DomainCard: React.FC<DomainCardProps> = ({
  domain,
  onVerify,
  onDelete,
  onSetPrimary,
  onShowDNS,
}) => {
  const { data: health, refetch: refetchHealth } = useDomainHealth(domain.id)
  const [isCopied, setIsCopied] = useState(false)

  const copyToClipboard = useCallback(async (text: string) => {
    await navigator.clipboard.writeText(text)
    setIsCopied(true)
    setTimeout(() => setIsCopied(false), 2000)
  }, [])

  const getStatusColor = (status: DomainStatus) => {
    const colors = {
      PENDING: 'bg-yellow-100 text-yellow-800',
      VERIFYING: 'bg-blue-100 text-blue-800',
      VERIFIED: 'bg-green-100 text-green-800',
      FAILED: 'bg-red-100 text-red-800',
      ACTIVE: 'bg-green-100 text-green-800',
      INACTIVE: 'bg-gray-100 text-gray-800',
    }
    return colors[status]
  }

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="space-y-4">
          {/* Domain Header */}
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center space-x-2">
                <h3 className="text-lg font-semibold">{domain.fullDomain}</h3>
                {domain.isPrimary && (
                  <Badge variant="default">Primary</Badge>
                )}
                <Badge className={getStatusColor(domain.status)}>
                  {domain.status}
                </Badge>
              </div>
              {domain.verifiedAt && (
                <p className="text-sm text-gray-500 mt-1">
                  Verified {new Date(domain.verifiedAt).toLocaleDateString()}
                </p>
              )}
            </div>

            <div className="flex items-center space-x-2">
              {!isDomainVerified(domain) && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onVerify(domain.id)}
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Verify
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onDelete(domain.id)}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* SSL Certificate */}
          {domain.sslCertificate && (
            <div className="flex items-center space-x-2 p-3 bg-gray-50 rounded-lg">
              <Shield className="w-5 h-5 text-green-600" />
              <div className="flex-1">
                <p className="text-sm font-medium">SSL Certificate</p>
                <p className="text-xs text-gray-500">
                  {getSSLStatusLabel(domain)} • Expires{' '}
                  {new Date(domain.sslCertificate.validTo).toLocaleDateString()}
                </p>
              </div>
            </div>
          )}

          {/* DNS Records */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-medium">DNS Configuration</h4>
              <Button
                variant="link"
                size="sm"
                onClick={() => onShowDNS(domain)}
              >
                View Instructions
                <ExternalLink className="w-3 h-3 ml-1" />
              </Button>
            </div>

            <div className="space-y-2">
              {domain.dnsRecords.slice(0, 2).map((record, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-2 bg-gray-50 rounded text-xs font-mono"
                >
                  <div>
                    <span className="font-semibold">{record.type}</span> {record.name}
                  </div>
                  <button
                    onClick={() => copyToClipboard(record.value)}
                    className="flex items-center space-x-1 hover:text-primary"
                  >
                    <Copy className="w-3 h-3" />
                    {isCopied ? (
                      <Check className="w-3 h-3 text-green-600" />
                    ) : null}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          {isDomainVerified(domain) && !domain.isPrimary && (
            <Button
              variant="outline"
              className="w-full"
              onClick={() => onSetPrimary(domain.id)}
            >
              Set as Primary Domain
            </Button>
          )}

          {/* Health Check */}
          {health && !health.valid && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {health.errors?.[0] || 'Domain health check failed'}
              </AlertDescription>
            </Alert>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

// ============================================================================
// Main DomainManager Component
// ============================================================================

export const DomainManager: React.FC = () => {
  const { data: domains = [], isLoading } = useCustomDomains()
  const createDomain = useCreateDomain()
  const verifyDomain = useVerifyDomain()
  const deleteDomain = useDeleteDomain()
  const setPrimaryDomain = useSetPrimaryDomain()

  const [showAddDialog, setShowAddDialog] = useState(false)
  const [selectedDomain, setSelectedDomain] = useState<CustomDomain | null>(null)
  const [showDNSGuide, setShowDNSGuide] = useState(false)

  const handleAddDomain = useCallback(
    async (domain: string, subdomain?: string) => {
      await createDomain.mutateAsync({
        domain,
        subdomain,
        verificationMethod: 'txt',
      })
    },
    [createDomain]
  )

  const handleVerify = useCallback(
    async (domainId: string) => {
      await verifyDomain.mutateAsync({ domainId })
    },
    [verifyDomain]
  )

  const handleDelete = useCallback(
    async (domainId: string) => {
      if (confirm('Are you sure you want to delete this domain?')) {
        await deleteDomain.mutateAsync(domainId)
      }
    },
    [deleteDomain]
  )

  const handleSetPrimary = useCallback(
    async (domainId: string) => {
      await setPrimaryDomain.mutateAsync(domainId)
    },
    [setPrimaryDomain]
  )

  const handleShowDNS = useCallback((domain: CustomDomain) => {
    setSelectedDomain(domain)
    setShowDNSGuide(true)
  }, [])

  if (isLoading) {
    return <div>Loading domains...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Custom Domains</h2>
          <p className="text-gray-600">
            Connect your own domains to your white-label platform
          </p>
        </div>
        <Button onClick={() => setShowAddDialog(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Add Domain
        </Button>
      </div>

      {domains.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <ExternalLink className="w-12 h-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium mb-2">No custom domains yet</h3>
            <p className="text-gray-600 text-center mb-4">
              Add your first custom domain to start white-labeling your platform
            </p>
            <Button onClick={() => setShowAddDialog(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Add Domain
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {domains.map((domain) => (
            <DomainCard
              key={domain.id}
              domain={domain}
              onVerify={handleVerify}
              onDelete={handleDelete}
              onSetPrimary={handleSetPrimary}
              onShowDNS={handleShowDNS}
            />
          ))}
        </div>
      )}

      <AddDomainDialog
        isOpen={showAddDialog}
        onClose={() => setShowAddDialog(false)}
        onAdd={handleAddDomain}
      />

      {showDNSGuide && selectedDomain && (
        <DNSConfigGuide
          domain={selectedDomain}
          onClose={() => {
            setShowDNSGuide(false)
            setSelectedDomain(null)
          }}
        />
      )}
    </div>
  )
}

// Placeholder for DNSConfigGuide component
const DNSConfigGuide: React.FC<{ domain: CustomDomain; onClose: () => void }> = ({ domain, onClose }) => {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>DNS Configuration Guide</CardTitle>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <p>DNS configuration instructions for {domain.fullDomain}</p>
        </CardContent>
      </Card>
    </div>
  )
}

export default DomainManager
