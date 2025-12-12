import React, { useState } from 'react';
import { Button, Input, useToast } from '@components/common';
import { X } from 'lucide-react';

/**
 * Link form data
 */
interface LinkFormData {
  publisher_domain: string;
  target_url: string;
  anchor_text: string;
  published_date: string;
}

/**
 * Form errors
 */
interface FormErrors {
  publisher_domain?: string;
  target_url?: string;
  anchor_text?: string;
  published_date?: string;
}

/**
 * AddLinkModal Props
 */
interface AddLinkModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: LinkFormData) => Promise<void>;
  customerId?: number;
}

/**
 * AddLinkModal Component
 * 
 * Modal for adding a new link with form validation
 * 
 * Features:
 * - Form validation (required fields, URL format, date)
 * - Loading state
 * - Error handling
 * - Toast notifications
 * - ESC key to close
 * - Click outside to close
 * 
 * @example
 * const [showModal, setShowModal] = useState(false);
 * 
 * <AddLinkModal
 *   isOpen={showModal}
 *   onClose={() => setShowModal(false)}
 *   onSubmit={handleCreateLink}
 * />
 */
export const AddLinkModal: React.FC<AddLinkModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  customerId,
}) => {
  const { success, error: showError } = useToast();
  
  const [formData, setFormData] = useState<LinkFormData>({
    publisher_domain: '',
    target_url: '',
    anchor_text: '',
    published_date: new Date().toISOString().split('T')[0],
  });
  
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Close on ESC
  React.useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    
    if (isOpen) {
      document.addEventListener('keydown', handleEsc);
    }
    
    return () => {
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, onClose]);

  // Reset form when modal closes
  React.useEffect(() => {
    if (!isOpen) {
      setFormData({
        publisher_domain: '',
        target_url: '',
        anchor_text: '',
        published_date: new Date().toISOString().split('T')[0],
      });
      setErrors({});
    }
  }, [isOpen]);

  // Validate form
  const validate = (): boolean => {
    const newErrors: FormErrors = {};

    // Publisher domain (required, basic validation)
    if (!formData.publisher_domain.trim()) {
      newErrors.publisher_domain = 'Publisher domain is required';
    } else if (!/^[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9]?\.([a-zA-Z]{2,}\.?)+$/.test(formData.publisher_domain)) {
      newErrors.publisher_domain = 'Enter a valid domain (e.g., example.com)';
    }

    // Target URL (required, URL format)
    if (!formData.target_url.trim()) {
      newErrors.target_url = 'Target URL is required';
    } else {
      try {
        new URL(formData.target_url);
      } catch {
        newErrors.target_url = 'Enter a valid URL (include http:// or https://)';
      }
    }

    // Anchor text (required, min 3 chars)
    if (!formData.anchor_text.trim()) {
      newErrors.anchor_text = 'Anchor text is required';
    } else if (formData.anchor_text.trim().length < 3) {
      newErrors.anchor_text = 'Anchor text must be at least 3 characters';
    }

    // Published date (required, not future)
    if (!formData.published_date) {
      newErrors.published_date = 'Published date is required';
    } else if (new Date(formData.published_date) > new Date()) {
      newErrors.published_date = 'Date cannot be in the future';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) {
      showError('Validation Error', 'Please fix the errors in the form');
      return;
    }

    setIsSubmitting(true);

    try {
      await onSubmit(formData);
      success('Link Created', 'The link has been added successfully');
      onClose();
    } catch (err) {
      showError('Create Failed', err instanceof Error ? err.message : 'Could not create link');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle field change
  const handleChange = (field: keyof LinkFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear error for this field
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto"
      aria-labelledby="modal-title"
      role="dialog"
      aria-modal="true"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-gray-500 bg-opacity-75 dark:bg-gray-900 dark:bg-opacity-75 transition-opacity"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-lg w-full">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
            <h3
              className="text-lg font-semibold text-gray-900 dark:text-gray-100"
              id="modal-title"
            >
              Add New Link
            </h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {/* Publisher Domain */}
            <div>
              <label
                htmlFor="publisher_domain"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
              >
                Publisher Domain *
              </label>
              <Input
                id="publisher_domain"
                type="text"
                placeholder="example.com"
                value={formData.publisher_domain}
                onChange={(e) => handleChange('publisher_domain', e.target.value)}
                className={errors.publisher_domain ? 'border-red-500' : ''}
              />
              {errors.publisher_domain && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                  {errors.publisher_domain}
                </p>
              )}
            </div>

            {/* Target URL */}
            <div>
              <label
                htmlFor="target_url"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
              >
                Target URL *
              </label>
              <Input
                id="target_url"
                type="text"
                placeholder="https://example.com/page"
                value={formData.target_url}
                onChange={(e) => handleChange('target_url', e.target.value)}
                className={errors.target_url ? 'border-red-500' : ''}
              />
              {errors.target_url && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                  {errors.target_url}
                </p>
              )}
            </div>

            {/* Anchor Text */}
            <div>
              <label
                htmlFor="anchor_text"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
              >
                Anchor Text *
              </label>
              <Input
                id="anchor_text"
                type="text"
                placeholder="Click here"
                value={formData.anchor_text}
                onChange={(e) => handleChange('anchor_text', e.target.value)}
                className={errors.anchor_text ? 'border-red-500' : ''}
              />
              {errors.anchor_text && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                  {errors.anchor_text}
                </p>
              )}
            </div>

            {/* Published Date */}
            <div>
              <label
                htmlFor="published_date"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
              >
                Published Date *
              </label>
              <Input
                id="published_date"
                type="date"
                value={formData.published_date}
                onChange={(e) => handleChange('published_date', e.target.value)}
                max={new Date().toISOString().split('T')[0]}
                className={errors.published_date ? 'border-red-500' : ''}
              />
              {errors.published_date && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                  {errors.published_date}
                </p>
              )}
            </div>
          </form>

          {/* Footer */}
          <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200 dark:border-gray-700">
            <Button
              variant="secondary"
              size="md"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={handleSubmit}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Creating...' : 'Create Link'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
