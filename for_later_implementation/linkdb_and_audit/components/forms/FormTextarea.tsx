/**
 * FormTextarea Component
 * 
 * Reusable textarea component with react-hook-form integration.
 * 
 * @component
 */

import { TextareaHTMLAttributes } from 'react';
import { UseFormRegister, FieldError } from 'react-hook-form';
import { AlertCircle } from 'lucide-react';

interface FormTextareaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'name'> {
  name: string;
  label: string;
  register: UseFormRegister<any>;
  error?: FieldError;
  helpText?: string;
  required?: boolean;
}

export default function FormTextarea({
  name,
  label,
  register,
  error,
  helpText,
  required,
  className = '',
  ...props
}: FormTextareaProps) {
  const baseStyles = `
    w-full px-4 py-2
    rounded-lg
    border
    bg-white dark:bg-gray-800
    text-gray-900 dark:text-gray-100
    placeholder-gray-500 dark:placeholder-gray-400
    transition-colors duration-200
    focus:outline-none focus:ring-2
    resize-vertical
  `;

  const validStyles = `
    border-gray-300 dark:border-gray-600
    focus:border-blue-500 dark:focus:border-blue-400
    focus:ring-blue-500/20 dark:focus:ring-blue-400/20
  `;

  const errorStyles = `
    border-red-500 dark:border-red-400
    focus:border-red-500 dark:focus:border-red-400
    focus:ring-red-500/20 dark:focus:ring-red-400/20
  `;

  const styles = error ? errorStyles : validStyles;

  return (
    <div className="mb-4">
      <label
        htmlFor={name}
        className="block mb-2 font-medium text-gray-700 dark:text-gray-300"
      >
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>

      <textarea
        id={name}
        {...register(name)}
        {...props}
        className={`${baseStyles} ${styles} ${className}`.trim()}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error ? `${name}-error` : helpText ? `${name}-help` : undefined}
      />

      {error && (
        <div
          id={`${name}-error`}
          className="flex items-center gap-1 mt-1 text-red-600 dark:text-red-400"
          role="alert"
        >
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span className="text-sm">{error.message}</span>
        </div>
      )}

      {!error && helpText && (
        <p
          id={`${name}-help`}
          className="mt-1 text-sm text-gray-500 dark:text-gray-400"
        >
          {helpText}
        </p>
      )}
    </div>
  );
}
