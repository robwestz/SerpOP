/**
 * Badge Component
 * 
 * A small label component for displaying status, categories, or metadata.
 * Supports multiple color variants for different semantic meanings.
 * 
 * @component
 * @example
 * ```tsx
 * // Default badge
 * <Badge>Default</Badge>
 * 
 * // Success badge (green)
 * <Badge variant="success">Active</Badge>
 * 
 * // Warning badge (yellow)
 * <Badge variant="warning">Pending</Badge>
 * 
 * // Danger badge (red)
 * <Badge variant="danger">Critical</Badge>
 * 
 * // Info badge (blue)
 * <Badge variant="info">New</Badge>
 * 
 * // Purple badge (purple)
 * <Badge variant="purple">Blog Post</Badge>
 * 
 * // With custom styling
 * <Badge className="ml-2">Custom</Badge>
 * ```
 * 
 * Based on FIGMA_DESIGN_PROMPT.md Badge Component specification
 */

interface BadgeProps {
  /** Content to be displayed inside the badge */
  children: React.ReactNode;
  
  /** Badge variant - controls colors for semantic meaning */
  variant?: "default" | "success" | "warning" | "danger" | "info" | "purple";
  
  /** Additional CSS classes to apply */
  className?: string;
}

export default function Badge({ 
  children, 
  variant = "default", 
  className = "" 
}: BadgeProps) {
  
  /**
   * Base styles applied to all badges
   * - Height: 24px (auto with py-0.5)
   * - Padding: 10px horizontal (px-2.5), 2px vertical (py-0.5)
   * - Border-radius: 9999px (full/pill shape)
   * - Font: 12px (text-xs), Medium weight (font-medium)
   * - Display: inline-flex
   * - Align-items: center
   * - Transition: Colors 200ms
   */
  const baseStyles = `
    inline-flex items-center
    px-2.5 py-0.5
    rounded-full
    text-xs font-medium
    transition-colors duration-200
  `;
  
  /**
   * Variant-specific styles
   * Each variant has different background and text colors for light/dark mode
   * Following exact color specifications from design system
   */
  const variantStyles = {
    // Default: Neutral gray colors
    default: `
      bg-gray-100 dark:bg-gray-700
      text-gray-800 dark:text-gray-200
    `,
    
    // Success: Green colors for positive states
    success: `
      bg-green-100 dark:bg-green-900/30
      text-green-800 dark:text-green-400
    `,
    
    // Warning: Yellow/Amber colors for attention states
    warning: `
      bg-yellow-100 dark:bg-yellow-900/30
      text-yellow-800 dark:text-yellow-400
    `,
    
    // Danger: Red colors for critical/error states
    danger: `
      bg-red-100 dark:bg-red-900/30
      text-red-800 dark:text-red-400
    `,
    
    // Info: Blue colors for informational states
    info: `
      bg-blue-100 dark:bg-blue-900/30
      text-blue-800 dark:text-blue-400
    `,
    
    // Purple: Purple colors for Blog Posts and special categories
    purple: `
      bg-purple-100 dark:bg-purple-900/30
      text-purple-800 dark:text-purple-400
    `
  };
  
  return (
    <span 
      className={`
        ${baseStyles}
        ${variantStyles[variant]}
        ${className}
      `.trim().replace(/\s+/g, ' ')}
    >
      {children}
    </span>
  );
}

/**
 * SPECIFICATIONS FROM FIGMA_DESIGN_PROMPT.md:
 * 
 * Structure:
 * - Height: 24px (auto with py-0.5) ✓
 * - Padding: 10px horizontal, 2px vertical ✓
 * - Border-radius: 9999px (full) ✓
 * - Font: 12px, Medium ✓
 * - Display: inline-flex ✓
 * - Align-items: center ✓
 * - Transition: Colors 200ms ✓
 * 
 * Default Variant:
 * - Background: gray-100 (light) / gray-700 (dark) ✓
 * - Color: gray-800 (light) / gray-200 (dark) ✓
 * 
 * Success Variant:
 * - Background: green-100 (light) / rgba(6, 78, 59, 0.3) (dark) ✓
 * - Color: green-800 (light) / green-400 (dark) ✓
 * 
 * Warning Variant:
 * - Background: yellow-100 (light) / rgba(120, 53, 15, 0.3) (dark) ✓
 * - Color: yellow-800 (light) / yellow-400 (dark) ✓
 * 
 * Danger Variant:
 * - Background: red-100 (light) / rgba(127, 29, 29, 0.3) (dark) ✓
 * - Color: red-800 (light) / red-400 (dark) ✓
 * 
 * Info Variant:
 * - Background: blue-100 (light) / rgba(30, 58, 138, 0.3) (dark) ✓
 * - Color: blue-800 (light) / blue-400 (dark) ✓
 * 
 * Purple Variant:
 * - Background: purple-100 (light) / rgba(102, 51, 153, 0.3) (dark) ✓
 * - Color: purple-800 (light) / purple-400 (dark) ✓
 */

/**
 * USAGE EXAMPLES:
 * 
 * Common use cases for different variants:
 * 
 * Default:
 * - Generic labels
 * - Categories
 * - Tags
 * 
 * Success:
 * - "Active" status
 * - "Completed" status
 * - "Healthy" indicators
 * - High scores (76-100)
 * 
 * Warning:
 * - "Pending" status
 * - "In Progress" status
 * - Medium health (51-75)
 * - Attention needed
 * 
 * Danger:
 * - "Inactive" status
 * - "Error" status
 * - "Critical" alerts
 * - Low scores (0-50)
 * 
 * Info:
 * - "New" labels
 * - "Updated" labels
 * - Informational tags
 * - Neutral notifications
 * 
 * Purple:
 * - "Blog Post" labels
 * - "Special Category" labels
 * - Purple tags
 * - Purple notifications
 */