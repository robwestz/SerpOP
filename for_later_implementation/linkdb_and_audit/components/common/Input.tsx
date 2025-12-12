/**
 * Input Component
 * 
 * A versatile text input component with support for different states and configurations.
 * Supports labels, helper text, error states, and full accessibility.
 * 
 * @component
 * @example
 * ```tsx
 * // Basic input
 * <Input 
 *   placeholder="Enter your name" 
 *   value={name}
 *   onChange={(e) => setName(e.target.value)}
 * />
 * 
 * // Input with label
 * <Input 
 *   label="Email Address"
 *   type="email"
 *   placeholder="you@example.com"
 *   value={email}
 *   onChange={(e) => setEmail(e.target.value)}
 * />
 * 
 * // Input with error state
 * <Input 
 *   label="Password"
 *   type="password"
 *   error="Password must be at least 8 characters"
 *   value={password}
 *   onChange={(e) => setPassword(e.target.value)}
 * />
 * 
 * // Input with helper text
 * <Input 
 *   label="Username"
 *   helperText="Choose a unique username"
 *   value={username}
 *   onChange={(e) => setUsername(e.target.value)}
 * />
 * 
 * // Disabled input
 * <Input 
 *   label="Read Only Field"
 *   value="Cannot edit"
 *   disabled
 * />
 * ```
 * 
 * Based on FIGMA_DESIGN_PROMPT.md Input Component specification
 */

import React from 'react';

interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  /** Input type (text, email, password, etc.) */
  type?: string;
  
  /** Optional label displayed above the input */
  label?: string;
  
  /** Placeholder text */
  placeholder?: string;
  
  /** Input value (controlled) */
  value?: string;
  
  /** Change handler */
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  
  /** Whether the input is disabled */
  disabled?: boolean;
  
  /** Error message to display (also adds error styling) */
  error?: string;
  
  /** Helper text displayed below input (when no error) */
  helperText?: string;
  
  /** ID for the input (auto-generated if not provided) */
  id?: string;
  
  /** Additional CSS classes to apply */
  className?: string;
}

export default function Input({ 
  type = "text", 
  label,
  placeholder, 
  value, 
  onChange, 
  disabled = false,
  error,
  helperText,
  id,
  className = "",
  ...rest
}: InputProps) {
  
  // Generate unique ID if not provided (for label association)
  const inputId = id || `input-${React.useId()}`;
  
  /**
   * Base styles applied to all inputs
   * - Height: 40px (auto with py-2)
   * - Width: 100% (w-full)
   * - Padding: 16px horizontal (px-4), 8px vertical (py-2)
   * - Border: 1px solid
   * - Border-radius: 8px (rounded-lg)
   * - Background: white (light) / gray-700 (dark)
   * - Font: 16px (text-base), Regular (400)
   * - Transition: All 200ms
   */
  const baseStyles = `
    w-full
    px-4 py-2
    rounded-lg
    text-base font-regular
    transition-all duration-200
  `;
  
  /**
   * Color styles (normal state)
   */
  const normalColorStyles = `
    bg-white dark:bg-gray-700
    border border-gray-300 dark:border-gray-600
    text-gray-900 dark:text-gray-100
    placeholder-gray-500 dark:placeholder-gray-400
  `;
  
  /**
   * Focus state styles
   * - Outline: None
   * - Ring: 2px solid blue-500 (light) / blue-400 (dark)
   * - Border-color: blue-500 (light) / blue-400 (dark)
   */
  const focusStyles = error ? `
    focus:outline-none
    focus:ring-2 focus:ring-red-500 dark:focus:ring-red-400
    focus:border-red-500 dark:focus:border-red-400
  ` : `
    focus:outline-none
    focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400
    focus:border-blue-500 dark:focus:border-blue-400
  `;
  
  /**
   * Error state styles
   * Red border and ring
   */
  const errorStyles = error ? `
    border-red-500 dark:border-red-400
  ` : '';
  
  /**
   * Disabled state styles
   * - Background: gray-100 (light) / gray-800 (dark)
   * - Cursor: not-allowed
   * - Opacity: 0.6
   */
  const disabledStyles = `
    disabled:bg-gray-100 dark:disabled:bg-gray-800
    disabled:cursor-not-allowed
    disabled:opacity-60
  `;
  
  return (
    <div className="w-full">
      {/* Label */}
      {label && (
        <label 
          htmlFor={inputId}
          className="block text-label-base text-gray-700 dark:text-gray-300 mb-1"
        >
          {label}
        </label>
      )}
      
      {/* Input Field */}
      <input
        id={inputId}
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        disabled={disabled}
        className={`
          ${baseStyles}
          ${normalColorStyles}
          ${focusStyles}
          ${errorStyles}
          ${disabledStyles}
          ${className}
        `.trim().replace(/\s+/g, ' ')}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={
          error ? `${inputId}-error` : 
          helperText ? `${inputId}-helper` : 
          undefined
        }
        {...rest}
      />
      
      {/* Error Message */}
      {error && (
        <p 
          id={`${inputId}-error`}
          className="mt-1 text-sm text-red-600 dark:text-red-400"
          role="alert"
        >
          {error}
        </p>
      )}
      
      {/* Helper Text (only shown when no error) */}
      {!error && helperText && (
        <p 
          id={`${inputId}-helper`}
          className="mt-1 text-sm text-gray-500 dark:text-gray-400"
        >
          {helperText}
        </p>
      )}
    </div>
  );
}

/**
 * SPECIFICATIONS FROM FIGMA_DESIGN_PROMPT.md:
 * 
 * Structure:
 * - Height: 40px (auto with py-2) ✓
 * - Width: 100% (or specified) ✓
 * - Padding: 16px horizontal, 8px vertical ✓
 * - Border: 1px solid gray-300 (light) / gray-600 (dark) ✓
 * - Border-radius: 8px ✓
 * - Background: white (light) / gray-700 (dark) ✓
 * - Font: 16px, Regular ✓
 * - Color: gray-900 (light) / gray-100 (dark) ✓
 * - Placeholder Color: gray-500 (light) / gray-400 (dark) ✓
 * - Transition: All 200ms ✓
 * 
 * Focus State:
 * - Outline: None ✓
 * - Ring: 2px solid blue-500 (light) / blue-400 (dark) ✓
 * - Border-color: blue-500 (light) / blue-400 (dark) ✓
 * 
 * Disabled State:
 * - Background: gray-100 (light) / gray-800 (dark) ✓
 * - Cursor: not-allowed ✓
 * - Opacity: 0.6 ✓
 * 
 * Additional Features (Beyond Spec):
 * - Label support ✓
 * - Error state with red styling ✓
 * - Helper text support ✓
 * - Full accessibility (aria attributes) ✓
 * - Auto-generated unique IDs ✓
 * - Extended HTMLInputElement props ✓
 */
