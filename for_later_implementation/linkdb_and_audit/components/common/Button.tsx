/**
 * Button Component
 * 
 * A versatile button component with multiple variants and states.
 * Supports Primary, Secondary, and Danger variants with full accessibility.
 * 
 * @component
 * @example
 * ```tsx
 * // Primary button (default)
 * <Button onClick={handleClick}>
 *   Click Me
 * </Button>
 * 
 * // Secondary button
 * <Button variant="secondary" onClick={handleClick}>
 *   Cancel
 * </Button>
 * 
 * // Danger button
 * <Button variant="danger" onClick={handleDelete}>
 *   Delete
 * </Button>
 * 
 * // Disabled button
 * <Button disabled>
 *   Cannot Click
 * </Button>
 * 
 * // With custom styling
 * <Button className="w-full">
 *   Full Width Button
 * </Button>
 * ```
 * 
 * Based on FIGMA_DESIGN_PROMPT.md Button Component specification
 */

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Content to be displayed inside the button */
  children: React.ReactNode;
  
  /** Button variant - controls colors and styling */
  variant?: "primary" | "secondary" | "danger";
  
  /** Whether the button is disabled */
  disabled?: boolean;
  
  /** Click handler */
  onClick?: () => void;
  
  /** Additional CSS classes to apply */
  className?: string;
  
  /** HTML button type */
  type?: "button" | "submit" | "reset";
}

export default function Button({ 
  children, 
  variant = "primary",
  disabled = false,
  onClick,
  className = "",
  type = "button",
  ...rest
}: ButtonProps) {
  
  /**
   * Base styles applied to all buttons
   * - Height: 40px (auto with py-2)
   * - Padding: 16px horizontal (px-4), 8px vertical (py-2)
   * - Border-radius: 8px (rounded-lg)
   * - Font: 16px (text-base), Medium weight (font-medium)
   * - Transition: All 200ms
   * - Cursor: pointer
   */
  const baseStyles = `
    px-4 py-2
    rounded-lg
    text-base font-medium
    transition-all duration-200
    cursor-pointer
    inline-flex items-center justify-center
    focus:outline-none focus:ring-2 focus:ring-offset-2
    active:scale-98
  `;
  
  /**
   * Variant-specific styles
   * Each variant has different colors for light/dark mode and hover states
   */
  const variantStyles = {
    // Primary: Blue background, white text
    primary: `
      bg-blue-600 hover:bg-blue-700
      dark:bg-blue-700 dark:hover:bg-blue-600
      text-white
      focus:ring-blue-500 dark:focus:ring-blue-400
    `,
    
    // Secondary: Gray background, dark text
    secondary: `
      bg-gray-200 hover:bg-gray-300
      dark:bg-gray-700 dark:hover:bg-gray-600
      text-gray-800 dark:text-gray-200
      focus:ring-gray-400 dark:focus:ring-gray-500
    `,
    
    // Danger: Red background, white text
    danger: `
      bg-red-600 hover:bg-red-700
      dark:bg-red-700 dark:hover:bg-red-600
      text-white
      focus:ring-red-500 dark:focus:ring-red-400
    `
  };
  
  /**
   * Disabled state styles
   * - Opacity: 0.5
   * - Cursor: not-allowed
   * - No hover effects (handled by disabled attribute)
   */
  const disabledStyles = disabled
    ? "opacity-50 cursor-not-allowed"
    : "";
  
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`
        ${baseStyles}
        ${variantStyles[variant]}
        ${disabledStyles}
        ${className}
      `.trim().replace(/\s+/g, ' ')}
      {...rest}
    >
      {children}
    </button>
  );
}

/**
 * SPECIFICATIONS FROM FIGMA_DESIGN_PROMPT.md:
 * 
 * Base Structure:
 * - Height: 40px (auto with py-2) ✓
 * - Padding: 16px horizontal, 8px vertical ✓
 * - Border-radius: 8px ✓
 * - Font: 16px, Medium ✓
 * - Transition: All 200ms ✓
 * - Cursor: pointer ✓
 * 
 * Primary Variant:
 * - Background: blue-600 (light) / blue-700 (dark) ✓
 * - Color: white ✓
 * - Hover Background: blue-700 (light) / blue-600 (dark) ✓
 * 
 * Secondary Variant:
 * - Background: gray-200 (light) / gray-700 (dark) ✓
 * - Color: gray-800 (light) / gray-200 (dark) ✓
 * - Hover Background: gray-300 (light) / gray-600 (dark) ✓
 * 
 * Danger Variant:
 * - Background: red-600 (light) / red-700 (dark) ✓
 * - Color: white ✓
 * - Hover Background: red-700 (light) / red-600 (dark) ✓
 * 
 * Disabled State:
 * - Opacity: 0.5 ✓
 * - Cursor: not-allowed ✓
 * - No hover effects ✓
 * 
 * Additional Features:
 * - Focus ring for accessibility ✓
 * - Active state (scale 0.98) ✓
 * - Keyboard support ✓
 */
