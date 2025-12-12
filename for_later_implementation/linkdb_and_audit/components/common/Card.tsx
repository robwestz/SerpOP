/**
 * Card Component
 * 
 * A versatile container component for grouping related content.
 * Supports multiple variants for different use cases.
 * 
 * @component
 * @example
 * ```tsx
 * // Default card with title
 * <Card title="Card Title">
 *   Content goes here
 * </Card>
 * 
 * // Compact card
 * <Card variant="compact">
 *   Compact content
 * </Card>
 * 
 * // Highlighted card (with blue left border)
 * <Card variant="highlighted" title="Important">
 *   Important content
 * </Card>
 * 
 * // Clickable card with hover effect
 * <Card clickable onClick={() => console.log('clicked')}>
 *   Clickable content
 * </Card>
 * ```
 * 
 * Based on FIGMA_DESIGN_PROMPT.md Card Component specification
 */

interface CardProps {
  /** Content to be displayed inside the card */
  children: React.ReactNode;
  
  /** Optional title displayed at the top of the card */
  title?: string;
  
  /** Card variant - Default: standard padding, Compact: reduced padding, Highlighted: blue left border */
  variant?: "default" | "compact" | "highlighted";
  
  /** Makes the card clickable with hover effects */
  clickable?: boolean;
  
  /** Click handler for clickable cards */
  onClick?: () => void;
  
  /** Additional CSS classes to apply */
  className?: string;
}

export default function Card({ 
  children, 
  title, 
  variant = "default",
  clickable = false,
  onClick,
  className = "" 
}: CardProps) {
  
  // Base styles - applied to all cards
  const baseStyles = `
    bg-white dark:bg-gray-800
    rounded-lg
    shadow-card
    transition-all duration-200
  `;
  
  // Variant-specific padding
  const paddingStyles = {
    default: "p-6",      // 24px padding - standard
    compact: "p-4",      // 16px padding - compact variant
    highlighted: "p-6"   // 24px padding - same as default
  };
  
  // Highlighted variant: 4px blue left border
  const highlightedBorder = variant === "highlighted" 
    ? "border-l-4 border-l-blue-600" 
    : "";
  
  // Clickable styles: pointer cursor and enhanced shadow on hover
  const clickableStyles = clickable || onClick
    ? "cursor-pointer hover:shadow-hover"
    : "";
  
  // Title styles according to spec: 18px, Semibold, margin-bottom 16px
  const titleStyles = "text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4";
  
  return (
    <div 
      className={`
        ${baseStyles} 
        ${paddingStyles[variant]} 
        ${highlightedBorder}
        ${clickableStyles}
        ${className}
      `.trim().replace(/\s+/g, ' ')}
      onClick={clickable || onClick ? onClick : undefined}
      role={clickable || onClick ? "button" : undefined}
      tabIndex={clickable || onClick ? 0 : undefined}
      onKeyDown={clickable || onClick ? (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.();
        }
      } : undefined}
    >
      {/* Card Title - 18px Semibold with 16px margin-bottom */}
      {title && (
        <h3 className={titleStyles}>
          {title}
        </h3>
      )}
      
      {/* Card Content */}
      {children}
    </div>
  );
}

/**
 * SPECIFICATIONS FROM FIGMA_DESIGN_PROMPT.md:
 * 
 * Structure:
 * - Background: white (light) / gray-800 (dark) ✓
 * - Border-radius: 8px ✓
 * - Padding: 24px (default) ✓
 * - Shadow: Default card shadow ✓
 * - Transition: Colors 200ms ✓
 * 
 * With Title:
 * - Title Font: 18px, Semibold ✓
 * - Title Color: gray-900 (light) / gray-100 (dark) ✓
 * - Title Margin-bottom: 16px ✓
 * 
 * Variants:
 * - Default: As above ✓
 * - Compact: Padding 16px ✓
 * - Highlighted: Border-left 4px solid blue-600 ✓
 * 
 * Hover State:
 * - Shadow increases slightly (when clickable) ✓
 * - Cursor: pointer (if clickable) ✓
 */
