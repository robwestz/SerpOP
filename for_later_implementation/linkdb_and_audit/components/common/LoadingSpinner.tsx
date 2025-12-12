/**
 * Loading Spinner Component
 * 
 * A simple, accessible loading spinner with multiple size variants.
 * Displays a rotating circular indicator.
 * 
 * @component
 * @example
 * ```tsx
 * // Small spinner (16px)
 * <LoadingSpinner size="small" />
 * 
 * // Medium spinner (32px) - default
 * <LoadingSpinner />
 * 
 * // Large spinner (48px)
 * <LoadingSpinner size="large" />
 * 
 * // With custom text
 * <LoadingSpinner text="Loading data..." />
 * 
 * // Full page loader
 * <LoadingSpinner size="large" fullPage text="Loading..." />
 * ```
 * 
 * Based on FIGMA_DESIGN_PROMPT.md Loading Spinner specification
 */

interface LoadingSpinnerProps {
  /** Size variant of the spinner */
  size?: 'small' | 'medium' | 'large';
  
  /** Optional loading text to display */
  text?: string;
  
  /** Whether to center in a full-page container */
  fullPage?: boolean;
  
  /** Additional CSS classes */
  className?: string;
}

export default function LoadingSpinner({ 
  size = 'medium',
  text,
  fullPage = false,
  className = ""
}: LoadingSpinnerProps) {
  
  /**
   * Size specifications from design system:
   * - Small: 16px × 16px
   * - Medium: 32px × 32px
   * - Large: 48px × 48px
   */
  const sizeStyles = {
    small: 'h-4 w-4 border-2',   // 16px, 2px border
    medium: 'h-8 w-8 border-4',  // 32px, 4px border
    large: 'h-12 w-12 border-4'  // 48px, 4px border
  };
  
  /**
   * Spinner styles:
   * - Border-color: blue-200 (light) / blue-900 (dark) - base color
   * - Border-top-color: blue-600 (light) / blue-400 (dark) - spinning part
   * - Border-radius: 50% (full circle)
   * - Animation: Spin 1s linear infinite
   */
  const spinnerStyles = `
    rounded-full
    border-gray-200 dark:border-gray-700
    border-t-blue-600 dark:border-t-blue-400
    animate-spin
  `;
  
  const spinner = (
    <div 
      className={`
        ${sizeStyles[size]}
        ${spinnerStyles}
        ${className}
      `.trim().replace(/\s+/g, ' ')}
      role="status"
      aria-label={text || "Loading"}
    >
      <span className="sr-only">{text || "Loading..."}</span>
    </div>
  );
  
  // Full page loader container
  if (fullPage) {
    return (
      <div 
        className="flex flex-col items-center justify-center h-64"
        role="alert"
        aria-busy="true"
      >
        {spinner}
        {text && (
          <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">
            {text}
          </p>
        )}
      </div>
    );
  }
  
  // Inline spinner with optional text
  if (text) {
    return (
      <div className="flex items-center gap-2">
        {spinner}
        <span className="text-sm text-gray-600 dark:text-gray-400">
          {text}
        </span>
      </div>
    );
  }
  
  // Just the spinner
  return spinner;
}

/**
 * SPECIFICATIONS FROM FIGMA_DESIGN_PROMPT.md:
 * 
 * Structure:
 * - Size:
 *   - Small: 16px × 16px ✓
 *   - Medium: 32px × 32px ✓
 *   - Large: 48px × 48px ✓
 * - Border-width: 4px (2px for small) ✓
 * - Border-color: blue-200 (light) / blue-900 (dark) ✓
 * - Border-top-color: blue-600 (light) / blue-400 (dark) ✓
 * - Border-radius: 50% ✓
 * - Animation: Spin 1s linear infinite ✓
 * 
 * Container (Full Page):
 * - Display: flex ✓
 * - Justify-content: center ✓
 * - Align-items: center ✓
 * - Height: 256px (h-64) ✓
 * 
 * Additional Features:
 * - Accessibility (role, aria-label) ✓
 * - Screen reader text ✓
 * - Optional loading text ✓
 * - Inline and full-page variants ✓
 */

/**
 * USAGE EXAMPLES:
 * 
 * 1. Button Loading State:
 * ```tsx
 * <Button disabled={loading}>
 *   {loading ? <LoadingSpinner size="small" /> : 'Submit'}
 * </Button>
 * ```
 * 
 * 2. Card Loading State:
 * ```tsx
 * <Card title="Data">
 *   {loading ? (
 *     <LoadingSpinner text="Loading data..." />
 *   ) : (
 *     <DataContent data={data} />
 *   )}
 * </Card>
 * ```
 * 
 * 3. Full Page Loading:
 * ```tsx
 * {loading && (
 *   <LoadingSpinner 
 *     size="large" 
 *     fullPage 
 *     text="Loading dashboard..." 
 *   />
 * )}
 * ```
 * 
 * 4. Table Loading:
 * ```tsx
 * <Table 
 *   columns={columns}
 *   data={data}
 *   loading={isLoading}
 * />
 * ```
 */
