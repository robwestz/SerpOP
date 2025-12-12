/**
 * Zod Validation Schemas
 * 
 * All form validation schemas for the application.
 * Provides type-safe validation with helpful error messages.
 * 
 * @module
 * @example
 * ```tsx
 * import { customerSchema, linkSchema } from '@/lib/validations/schemas';
 * 
 * const result = customerSchema.safeParse(formData);
 * if (!result.success) {
 *   console.log(result.error.errors);
 * }
 * ```
 */

import { z } from 'zod';

/**
 * Customer Schema
 */
export const customerSchema = z.object({
  customer_name: z
    .string()
    .min(2, 'Customer name must be at least 2 characters')
    .max(100, 'Customer name must be less than 100 characters')
    .trim(),
  
  brand_name: z
    .string()
    .min(2, 'Brand name must be at least 2 characters')
    .max(100, 'Brand name must be less than 100 characters')
    .trim(),
  
  website: z
    .string()
    .url('Please enter a valid URL')
    .optional()
    .or(z.literal('')),
  
  industry: z
    .string()
    .min(2, 'Industry must be at least 2 characters')
    .max(50, 'Industry must be less than 50 characters')
    .optional()
    .or(z.literal('')),
  
  status: z.enum(['active', 'inactive'], {
    errorMap: () => ({ message: 'Status must be either active or inactive' }),
  }).optional().default('active'),
});

export type CustomerFormData = z.infer<typeof customerSchema>;

/**
 * Link Schema
 */
export const linkSchema = z.object({
  customer_id: z
    .string()
    .min(1, 'Customer is required'),
  
  publishing_domain: z
    .string()
    .min(3, 'Publishing domain is required')
    .max(255, 'Domain is too long')
    .regex(
      /^([a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/,
      'Please enter a valid domain (e.g., example.com)'
    )
    .trim(),
  
  target_url: z
    .string()
    .url('Please enter a valid URL')
    .max(1000, 'URL is too long')
    .trim(),
  
  anchor_text: z
    .string()
    .min(1, 'Anchor text is required')
    .max(500, 'Anchor text is too long')
    .trim(),
  
  published_date: z
    .string()
    .regex(
      /^\d{4}-\d{2}-\d{2}$/,
      'Date must be in YYYY-MM-DD format'
    ),
  
  link_type: z
    .enum(['dofollow', 'nofollow'], {
      errorMap: () => ({ message: 'Link type must be dofollow or nofollow' }),
    })
    .optional()
    .default('dofollow'),
  
  notes: z
    .string()
    .max(1000, 'Notes are too long')
    .optional()
    .or(z.literal('')),
});

export type LinkFormData = z.infer<typeof linkSchema>;

/**
 * Bulk Link Import Schema
 */
export const bulkLinkSchema = z.object({
  customer_id: z.string().min(1, 'Customer is required'),
  links: z.array(linkSchema.omit({ customer_id: true })).min(1, 'At least one link is required'),
});

export type BulkLinkFormData = z.infer<typeof bulkLinkSchema>;

/**
 * Date Range Filter Schema
 */
export const dateRangeSchema = z.object({
  from_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Start date must be in YYYY-MM-DD format')
    .optional(),
  
  to_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'End date must be in YYYY-MM-DD format')
    .optional(),
}).refine(
  (data) => {
    if (!data.from_date || !data.to_date) return true;
    return new Date(data.from_date) <= new Date(data.to_date);
  },
  {
    message: 'End date must be after start date',
    path: ['to_date'],
  }
);

export type DateRangeFormData = z.infer<typeof dateRangeSchema>;

/**
 * Search/Filter Schema
 */
export const searchFilterSchema = z.object({
  search: z.string().max(200, 'Search query is too long').optional(),
  status: z.enum(['active', 'inactive', 'all']).optional(),
  industry: z.string().max(50).optional(),
  from_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export type SearchFilterFormData = z.infer<typeof searchFilterSchema>;

/**
 * Comparison Period Schema
 */
export const comparisonPeriodSchema = z.object({
  period1_from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format'),
  period1_to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format'),
  period2_from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format'),
  period2_to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format'),
}).refine(
  (data) => new Date(data.period1_from) <= new Date(data.period1_to),
  {
    message: 'Period 1 end date must be after start date',
    path: ['period1_to'],
  }
).refine(
  (data) => new Date(data.period2_from) <= new Date(data.period2_to),
  {
    message: 'Period 2 end date must be after start date',
    path: ['period2_to'],
  }
);

export type ComparisonPeriodFormData = z.infer<typeof comparisonPeriodSchema>;

/**
 * Settings/Profile Schema
 */
export const profileSchema = z.object({
  name: z
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name is too long')
    .trim(),
  
  email: z
    .string()
    .email('Please enter a valid email address')
    .trim(),
  
  current_password: z
    .string()
    .min(8, 'Current password is required')
    .optional()
    .or(z.literal('')),
  
  new_password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      'Password must contain uppercase, lowercase, and number'
    )
    .optional()
    .or(z.literal('')),
  
  confirm_password: z
    .string()
    .optional()
    .or(z.literal('')),
}).refine(
  (data) => {
    if (data.new_password) {
      return data.confirm_password === data.new_password;
    }
    return true;
  },
  {
    message: 'Passwords do not match',
    path: ['confirm_password'],
  }
);

export type ProfileFormData = z.infer<typeof profileSchema>;

/**
 * Helper function to get friendly error messages
 */
export function getErrorMessage(error: unknown): string {
  if (error instanceof z.ZodError) {
    return error.errors.map(e => e.message).join(', ');
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'An unknown error occurred';
}
