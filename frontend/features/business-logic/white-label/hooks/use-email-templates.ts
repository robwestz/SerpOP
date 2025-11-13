/**
 * useEmailTemplates Hook
 * React Query hook for email template management
 */

import { useQuery, useMutation, useQueryClient, UseQueryResult } from '@tanstack/react-query'
import { whiteLabelService } from '../services/white-label-api.service'
import type {
  EmailTemplate,
  CreateEmailTemplateRequest,
  CreateEmailTemplateResponse,
  UpdateEmailTemplateRequest,
  UpdateEmailTemplateResponse,
  SendTestEmailRequest,
  SendTestEmailResponse,
  EmailTemplateType,
  EmailBlock,
} from '../types'

// ============================================================================
// Query Keys
// ============================================================================

export const emailTemplateKeys = {
  all: ['email-templates'] as const,
  lists: () => [...emailTemplateKeys.all, 'list'] as const,
  list: (filters: Record<string, any>) => [...emailTemplateKeys.lists(), filters] as const,
  details: () => [...emailTemplateKeys.all, 'detail'] as const,
  detail: (id: string) => [...emailTemplateKeys.details(), id] as const,
  preview: (id: string) => [...emailTemplateKeys.all, 'preview', id] as const,
}

// ============================================================================
// Get All Email Templates
// ============================================================================

export interface UseEmailTemplatesOptions {
  enabled?: boolean
  refetchInterval?: number
}

/**
 * Hook to fetch all email templates
 */
export const useEmailTemplates = (
  options: UseEmailTemplatesOptions = {}
): UseQueryResult<EmailTemplate[], Error> => {
  const { enabled = true, refetchInterval } = options

  return useQuery({
    queryKey: emailTemplateKeys.lists(),
    queryFn: () => whiteLabelService.getEmailTemplates(),
    enabled,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    refetchInterval,
    retry: 2,
  })
}

// ============================================================================
// Get Single Email Template
// ============================================================================

export interface UseEmailTemplateOptions {
  enabled?: boolean
}

/**
 * Hook to fetch a single email template
 */
export const useEmailTemplate = (
  templateId: string,
  options: UseEmailTemplateOptions = {}
): UseQueryResult<EmailTemplate, Error> => {
  const { enabled = true } = options

  return useQuery({
    queryKey: emailTemplateKeys.detail(templateId),
    queryFn: () => whiteLabelService.getEmailTemplate(templateId),
    enabled: enabled && !!templateId,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 2,
  })
}

// ============================================================================
// Create Email Template
// ============================================================================

export const useCreateEmailTemplate = () => {
  const queryClient = useQueryClient()

  return useMutation<CreateEmailTemplateResponse, Error, CreateEmailTemplateRequest>({
    mutationFn: (request) => whiteLabelService.createEmailTemplate(request),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: emailTemplateKeys.lists() })
      queryClient.invalidateQueries({ queryKey: ['white-label-config'] })
    },
  })
}

// ============================================================================
// Update Email Template
// ============================================================================

export const useUpdateEmailTemplate = () => {
  const queryClient = useQueryClient()

  return useMutation<UpdateEmailTemplateResponse, Error, UpdateEmailTemplateRequest>({
    mutationFn: (request) => whiteLabelService.updateEmailTemplate(request),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: emailTemplateKeys.detail(variables.templateId),
      })
      queryClient.invalidateQueries({ queryKey: emailTemplateKeys.lists() })
    },
  })
}

// ============================================================================
// Delete Email Template
// ============================================================================

export const useDeleteEmailTemplate = () => {
  const queryClient = useQueryClient()

  return useMutation<void, Error, string>({
    mutationFn: (templateId) => whiteLabelService.deleteEmailTemplate(templateId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: emailTemplateKeys.lists() })
      queryClient.invalidateQueries({ queryKey: ['white-label-config'] })
    },
  })
}

// ============================================================================
// Send Test Email
// ============================================================================

export const useSendTestEmail = () => {
  return useMutation<SendTestEmailResponse, Error, SendTestEmailRequest>({
    mutationFn: (request) => whiteLabelService.sendTestEmail(request),
  })
}

// ============================================================================
// Preview Email Template
// ============================================================================

export const usePreviewEmailTemplate = (
  templateId: string,
  variables: Record<string, any>,
  options: UseEmailTemplateOptions = {}
) => {
  const { enabled = true } = options

  return useQuery({
    queryKey: [...emailTemplateKeys.preview(templateId), variables],
    queryFn: () => whiteLabelService.previewEmailTemplate(templateId, variables),
    enabled: enabled && !!templateId,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  })
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Get templates by type
 */
export const getTemplatesByType = (
  templates: EmailTemplate[],
  type: EmailTemplateType
): EmailTemplate[] => {
  return templates.filter((template) => template.type === type)
}

/**
 * Get default templates
 */
export const getDefaultTemplates = (
  templates: EmailTemplate[]
): EmailTemplate[] => {
  return templates.filter((template) => template.isDefault)
}

/**
 * Get custom templates
 */
export const getCustomTemplates = (
  templates: EmailTemplate[]
): EmailTemplate[] => {
  return templates.filter((template) => !template.isDefault)
}

/**
 * Get template by type
 */
export const getTemplateByType = (
  templates: EmailTemplate[],
  type: EmailTemplateType
): EmailTemplate | undefined => {
  return templates.find((template) => template.type === type)
}

/**
 * Sort blocks by order
 */
export const sortBlocksByOrder = (blocks: EmailBlock[]): EmailBlock[] => {
  return [...blocks].sort((a, b) => a.order - b.order)
}

/**
 * Reorder blocks
 */
export const reorderBlocks = (
  blocks: EmailBlock[],
  fromIndex: number,
  toIndex: number
): EmailBlock[] => {
  const result = [...blocks]
  const [removed] = result.splice(fromIndex, 1)
  result.splice(toIndex, 0, removed)

  return result.map((block, index) => ({
    ...block,
    order: index,
  }))
}

/**
 * Add block to template
 */
export const addBlock = (
  blocks: EmailBlock[],
  block: EmailBlock,
  position?: number
): EmailBlock[] => {
  const newBlocks = [...blocks]
  const insertPosition = position ?? newBlocks.length

  newBlocks.splice(insertPosition, 0, block)

  return newBlocks.map((b, index) => ({
    ...b,
    order: index,
  }))
}

/**
 * Remove block from template
 */
export const removeBlock = (
  blocks: EmailBlock[],
  blockId: string
): EmailBlock[] => {
  const filtered = blocks.filter((block) => block.id !== blockId)

  return filtered.map((block, index) => ({
    ...block,
    order: index,
  }))
}

/**
 * Update block content
 */
export const updateBlockContent = (
  blocks: EmailBlock[],
  blockId: string,
  content: string
): EmailBlock[] => {
  return blocks.map((block) =>
    block.id === blockId ? { ...block, content } : block
  )
}

/**
 * Generate template variables from content
 */
export const extractVariables = (content: string): string[] => {
  const regex = /\{\{(\w+)\}\}/g
  const matches = content.matchAll(regex)
  const variables = new Set<string>()

  for (const match of matches) {
    variables.add(match[1])
  }

  return Array.from(variables)
}

/**
 * Replace variables in content
 */
export const replaceVariables = (
  content: string,
  variables: Record<string, any>
): string => {
  let result = content

  Object.entries(variables).forEach(([key, value]) => {
    const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g')
    result = result.replace(regex, String(value))
  })

  return result
}

/**
 * Validate email template
 */
export const validateEmailTemplate = (
  template: Partial<EmailTemplate>
): { valid: boolean; errors: string[] } => {
  const errors: string[] = []

  if (!template.name?.trim()) {
    errors.push('Template name is required')
  }

  if (!template.subject?.trim()) {
    errors.push('Subject line is required')
  }

  if (!template.fromName?.trim()) {
    errors.push('From name is required')
  }

  if (!template.fromEmail?.trim()) {
    errors.push('From email is required')
  } else if (!isValidEmail(template.fromEmail)) {
    errors.push('Invalid from email address')
  }

  if (!template.blocks || template.blocks.length === 0) {
    errors.push('At least one content block is required')
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

/**
 * Validate email address
 */
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

/**
 * Generate HTML from blocks
 */
export const generateHTMLFromBlocks = (blocks: EmailBlock[]): string => {
  const sortedBlocks = sortBlocksByOrder(blocks)

  const html = sortedBlocks
    .map((block) => {
      switch (block.type) {
        case 'header':
          return `<header style="${getBlockStyles(block)}">${block.content}</header>`
        case 'text':
          return `<p style="${getBlockStyles(block)}">${block.content}</p>`
        case 'button':
          return `<a href="#" style="${getBlockStyles(block)}">${block.content}</a>`
        case 'image':
          return `<img src="${block.content}" alt="" style="${getBlockStyles(block)}" />`
        case 'divider':
          return `<hr style="${getBlockStyles(block)}" />`
        case 'footer':
          return `<footer style="${getBlockStyles(block)}">${block.content}</footer>`
        case 'social':
          return `<div style="${getBlockStyles(block)}">${block.content}</div>`
        default:
          return `<div>${block.content}</div>`
      }
    })
    .join('\n')

  return wrapInEmailTemplate(html)
}

/**
 * Get block inline styles
 */
const getBlockStyles = (block: EmailBlock): string => {
  if (!block.styles) return ''

  return Object.entries(block.styles)
    .map(([key, value]) => {
      const cssKey = key.replace(/([A-Z])/g, '-$1').toLowerCase()
      return `${cssKey}: ${value}`
    })
    .join('; ')
}

/**
 * Wrap content in email template structure
 */
const wrapInEmailTemplate = (content: string): string => {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Email</title>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0">
    <tr>
      <td align="center" style="padding: 20px;">
        <table width="600" cellpadding="0" cellspacing="0" border="0">
          <tr>
            <td>
              ${content}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim()
}

/**
 * Create default template for type
 */
export const createDefaultTemplate = (
  type: EmailTemplateType
): Partial<EmailTemplate> => {
  const templates: Record<EmailTemplateType, Partial<EmailTemplate>> = {
    WELCOME: {
      type: 'WELCOME',
      name: 'Welcome Email',
      subject: 'Welcome to {{companyName}}!',
      preheader: 'Get started with your account',
      blocks: [
        {
          id: '1',
          type: 'header',
          content: '<h1>Welcome {{firstName}}!</h1>',
          order: 0,
        },
        {
          id: '2',
          type: 'text',
          content: 'Thank you for joining {{companyName}}. We are excited to have you!',
          order: 1,
        },
        {
          id: '3',
          type: 'button',
          content: 'Get Started',
          order: 2,
        },
      ],
    },
    PASSWORD_RESET: {
      type: 'PASSWORD_RESET',
      name: 'Password Reset',
      subject: 'Reset Your Password',
      blocks: [
        {
          id: '1',
          type: 'header',
          content: '<h1>Reset Your Password</h1>',
          order: 0,
        },
        {
          id: '2',
          type: 'text',
          content: 'Click the button below to reset your password.',
          order: 1,
        },
        {
          id: '3',
          type: 'button',
          content: 'Reset Password',
          order: 2,
        },
      ],
    },
    // Add more default templates...
    EMAIL_VERIFICATION: {
      type: 'EMAIL_VERIFICATION',
      name: 'Email Verification',
      subject: 'Verify Your Email',
      blocks: [],
    },
    INVOICE: {
      type: 'INVOICE',
      name: 'Invoice',
      subject: 'Your Invoice from {{companyName}}',
      blocks: [],
    },
    PAYMENT_RECEIVED: {
      type: 'PAYMENT_RECEIVED',
      name: 'Payment Received',
      subject: 'Payment Received',
      blocks: [],
    },
    PAYMENT_FAILED: {
      type: 'PAYMENT_FAILED',
      name: 'Payment Failed',
      subject: 'Payment Failed',
      blocks: [],
    },
    SUBSCRIPTION_CREATED: {
      type: 'SUBSCRIPTION_CREATED',
      name: 'Subscription Created',
      subject: 'Subscription Confirmed',
      blocks: [],
    },
    SUBSCRIPTION_RENEWED: {
      type: 'SUBSCRIPTION_RENEWED',
      name: 'Subscription Renewed',
      subject: 'Subscription Renewed',
      blocks: [],
    },
    SUBSCRIPTION_CANCELED: {
      type: 'SUBSCRIPTION_CANCELED',
      name: 'Subscription Canceled',
      subject: 'Subscription Canceled',
      blocks: [],
    },
    REPORT_READY: {
      type: 'REPORT_READY',
      name: 'Report Ready',
      subject: 'Your Report is Ready',
      blocks: [],
    },
    ALERT: {
      type: 'ALERT',
      name: 'Alert',
      subject: 'Alert from {{companyName}}',
      blocks: [],
    },
    CUSTOM: {
      type: 'CUSTOM',
      name: 'Custom Template',
      subject: 'Custom Email',
      blocks: [],
    },
  }

  return templates[type] || templates.CUSTOM
}
