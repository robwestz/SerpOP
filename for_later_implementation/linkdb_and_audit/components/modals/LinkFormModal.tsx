/**
 * LinkFormModal Component
 * 
 * Modal dialog for creating and editing links.
 * Integrates react-hook-form with Zod validation.
 * 
 * @component
 * @example
 * ```tsx
 * <LinkFormModal
 *   isOpen={isOpen}
 *   onClose={() => setIsOpen(false)}
 *   customerId={selectedCustomer.id}
 *   link={editingLink} // Optional - for edit mode
 * />
 * ```
 */

import { useEffect } from 'react';
import { useForm } from 'react-hook-form@7.55.0';
import { zodResolver } from '@hookform/resolvers/zod';
import { X, Calendar } from 'lucide-react';
import { linkSchema, type LinkFormData } from '../../lib/validations/schemas';
import { useCreateLink, useUpdateLink } from '../../hooks/useLinks';
import FormInput from '../forms/FormInput';
import FormSelect from '../forms/FormSelect';
import FormTextarea from '../forms/FormTextarea';
import type { Link } from '../../lib/api/endpoints';

interface LinkFormModalProps {
  /** Whether modal is open */
  isOpen: boolean;
  
  /** Close handler */
  onClose: () => void;
  
  /** Customer ID for the link */
  customerId: string;
  
  /** Link to edit (optional - if provided, modal is in edit mode) */
  link?: Link;
}

export default function LinkFormModal({
  isOpen,
  onClose,
  customerId,
  link,
}: LinkFormModalProps) {
  const isEditMode = !!link;
  const createLink = useCreateLink();
  const updateLink = useUpdateLink();

  // Form setup
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    setValue,
  } = useForm<LinkFormData>({
    resolver: zodResolver(linkSchema),
    defaultValues: {
      customer_id: customerId,
      publishing_domain: '',
      target_url: '',
      anchor_text: '',
      published_date: new Date().toISOString().split('T')[0],
      link_type: 'dofollow',
      notes: '',
    },
  });

  // Reset form when modal opens/closes or link changes
  useEffect(() => {
    if (isOpen) {
      if (link) {
        // Edit mode - populate with link data
        setValue('customer_id', link.customer_id);
        setValue('publishing_domain', link.publishing_domain);
        setValue('target_url', link.target_url);
        setValue('anchor_text', link.anchor_text);
        setValue('published_date', link.published_date);
        setValue('link_type', (link.link_type as 'dofollow' | 'nofollow') || 'dofollow');
        setValue('notes', link.notes || '');
      } else {
        // Create mode - reset to defaults
        reset({
          customer_id: customerId,
          publishing_domain: '',
          target_url: '',
          anchor_text: '',
          published_date: new Date().toISOString().split('T')[0],
          link_type: 'dofollow',
          notes: '',
        });
      }
    }
  }, [isOpen, link, customerId, reset, setValue]);

  // Submit handler
  const onSubmit = async (data: LinkFormData) => {
    try {
      if (isEditMode) {
        await updateLink.mutateAsync({
          linkId: link.id,
          data,
        });
      } else {
        await createLink.mutateAsync(data);
      }
      onClose();
      reset();
    } catch (error) {
      // Error is handled by React Query mutation
      console.error('Form submission error:', error);
    }
  };

  // Don't render if not open
  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div
          className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
            <h2
              id="modal-title"
              className="text-xl font-semibold text-gray-900 dark:text-gray-100"
            >
              {isEditMode ? 'Edit Link' : 'Add New Link'}
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
              aria-label="Close modal"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="p-6">
            {/* Publishing Domain */}
            <FormInput
              name="publishing_domain"
              label="Publishing Domain"
              register={register}
              error={errors.publishing_domain}
              placeholder="example.com"
              helpText="Domain where the link is published (without http://)"
              required
            />

            {/* Target URL */}
            <FormInput
              name="target_url"
              label="Target URL"
              register={register}
              error={errors.target_url}
              placeholder="https://yourdomain.com/page"
              helpText="Full URL where the link points to"
              required
            />

            {/* Anchor Text */}
            <FormInput
              name="anchor_text"
              label="Anchor Text"
              register={register}
              error={errors.anchor_text}
              placeholder="Click here"
              helpText="The visible text of the link"
              required
            />

            {/* Published Date */}
            <div className="mb-4">
              <label
                htmlFor="published_date"
                className="block mb-2 font-medium text-gray-700 dark:text-gray-300"
              >
                Published Date
                <span className="text-red-500 ml-1">*</span>
              </label>
              <div className="relative">
                <input
                  id="published_date"
                  type="date"
                  {...register('published_date')}
                  className={`
                    w-full px-4 py-2 pr-10
                    rounded-lg
                    border
                    bg-white dark:bg-gray-800
                    text-gray-900 dark:text-gray-100
                    transition-colors duration-200
                    focus:outline-none focus:ring-2
                    ${
                      errors.published_date
                        ? 'border-red-500 dark:border-red-400 focus:border-red-500 focus:ring-red-500/20'
                        : 'border-gray-300 dark:border-gray-600 focus:border-blue-500 focus:ring-blue-500/20'
                    }
                  `.trim()}
                />
                <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
              </div>
              {errors.published_date && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                  {errors.published_date.message}
                </p>
              )}
            </div>

            {/* Link Type */}
            <FormSelect
              name="link_type"
              label="Link Type"
              register={register}
              error={errors.link_type}
              options={[
                { value: 'dofollow', label: 'Dofollow' },
                { value: 'nofollow', label: 'Nofollow' },
              ]}
            />

            {/* Notes (Optional) */}
            <FormTextarea
              name="notes"
              label="Notes"
              register={register}
              error={errors.notes}
              placeholder="Additional notes about this link..."
              rows={3}
              helpText="Optional notes for internal use"
            />

            {/* Footer Buttons */}
            <div className="flex items-center justify-end gap-3 mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Saving...' : isEditMode ? 'Update Link' : 'Create Link'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
