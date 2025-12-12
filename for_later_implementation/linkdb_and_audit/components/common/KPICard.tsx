/**
 * KPI Card Component
 * 
 * A specialized card for displaying Key Performance Indicator metrics.
 * Shows a label, large value, and optional icon or health gauge.
 * 
 * @component
 * @example
 * ```tsx
 * // Basic KPI with emoji icon
 * <KPICard 
 *   label="Total Links"
 *   value="1,234"
 *   icon="🔗"
 * />
 * 
 * // KPI with health gauge
 * <KPICard 
 *   label="Link Health"
 *   value="85"
 *   healthScore={85}
 * />
 * 
 * // KPI with custom icon
 * <KPICard 
 *   label="Active Customers"
 *   value="142"
 *   icon={<Users className="w-12 h-12 text-blue-500" />}
 * />
 * ```
 * 
 * Based on FIGMA_DESIGN_PROMPT.md KPI Metric Card specification
 */

import Card from './Card';
import HealthGauge from './HealthGauge';

interface KPICardProps {
  /** Label text (displayed above value) */
  label: string;
  
  /** Main value to display (large, bold) */
  value: string | number;
  
  /** Optional subtitle/description */
  subtitle?: string;
  
  /** Optional emoji icon (48px × 48px) */
  icon?: string | React.ReactNode;
  
  /** Optional health score to display gauge (0-100) */
  healthScore?: number;
  
  /** Card title (optional, displayed at top) */
  title?: string;
  
  /** Additional CSS classes */
  className?: string;
}

export default function KPICard({ 
  label,
  value,
  subtitle,
  icon,
  healthScore,
  title,
  className = ""
}: KPICardProps) {
  
  /**
   * Structure (Inside Card):
   * - Display: flex
   * - Justify-content: space-between
   * - Align-items: center
   */
  const contentStyles = `
    flex items-center justify-between
  `;
  
  /**
   * Left Section:
   * 1. Label:
   *    - Font: 14px, Regular
   *    - Color: gray-600 (light) / gray-400 (dark)
   *    - Margin-bottom: 8px
   * 
   * 2. Value:
   *    - Font: 30px, Bold
   *    - Color: gray-900 (light) / gray-100 (dark)
   */
  const labelStyles = `
    text-sm
    text-gray-600 dark:text-gray-400
    mb-2
  `;
  
  const valueStyles = `
    text-3xl font-bold
    text-gray-900 dark:text-gray-100
  `;
  
  const subtitleStyles = `
    text-sm
    text-gray-500 dark:text-gray-500
    mt-1
  `;
  
  /**
   * Right Section:
   * - Icon/Visual: 48px × 48px (for emoji)
   * - Or Health Gauge: 80px × 80px
   */
  const renderVisual = () => {
    // Health Gauge takes priority
    if (healthScore !== undefined) {
      return <HealthGauge score={healthScore} size="small" />;
    }
    
    // Icon (emoji or React element)
    if (icon) {
      // If it's a string (emoji), wrap in div with proper sizing
      if (typeof icon === 'string') {
        return (
          <div className="text-5xl w-12 h-12 flex items-center justify-center">
            {icon}
          </div>
        );
      }
      
      // Otherwise render as-is (assuming it's a React element)
      return <div>{icon}</div>;
    }
    
    return null;
  };
  
  return (
    <Card title={title} className={className}>
      <div className={contentStyles}>
        {/* Left Section: Label + Value */}
        <div className="flex-1">
          {/* Label */}
          <p className={labelStyles}>
            {label}
          </p>
          
          {/* Value */}
          <p className={valueStyles}>
            {value}
          </p>
          
          {/* Optional Subtitle */}
          {subtitle && (
            <p className={subtitleStyles}>
              {subtitle}
            </p>
          )}
        </div>
        
        {/* Right Section: Icon or Health Gauge */}
        {renderVisual()}
      </div>
    </Card>
  );
}

/**
 * SPECIFICATIONS FROM FIGMA_DESIGN_PROMPT.md:
 * 
 * Structure (Inside Card):
 * - Display: flex ✓
 * - Justify-content: space-between ✓
 * - Align-items: center ✓
 * 
 * Left Section:
 * 1. Label:
 *    - Font: 14px, Regular ✓
 *    - Color: gray-600 (light) / gray-400 (dark) ✓
 *    - Margin-bottom: 8px ✓
 * 
 * 2. Value:
 *    - Font: 30px, Bold ✓
 *    - Color: gray-900 (light) / gray-100 (dark) ✓
 * 
 * Right Section:
 * - Icon/Visual:
 *   - Size: 48px × 48px (for emoji) ✓
 *   - Or Health Gauge (80px × 80px) ✓
 * 
 * Additional Features:
 * - Card wrapper included ✓
 * - Optional title support ✓
 * - Optional subtitle ✓
 * - Flexible icon/gauge rendering ✓
 * - Custom icon elements ✓
 */

/**
 * USAGE EXAMPLES:
 * 
 * 1. Dashboard KPI Grid:
 * ```tsx
 * function Dashboard() {
 *   return (
 *     <div className="grid grid-cols-3 gap-6">
 *       <KPICard 
 *         label="Total Links"
 *         value="1,234"
 *         icon="🔗"
 *         subtitle="+12% from last month"
 *       />
 *       
 *       <KPICard 
 *         label="Active Customers"
 *         value="142"
 *         icon="👥"
 *         subtitle="5 new this week"
 *       />
 *       
 *       <KPICard 
 *         label="Link Health"
 *         value="85"
 *         healthScore={85}
 *         subtitle="Excellent"
 *       />
 *     </div>
 *   );
 * }
 * ```
 * 
 * 2. KPI with Custom Icon:
 * ```tsx
 * import { TrendingUp } from 'lucide-react';
 * 
 * <KPICard 
 *   label="Monthly Growth"
 *   value="+23%"
 *   icon={<TrendingUp className="w-12 h-12 text-green-500" />}
 *   subtitle="Above target"
 * />
 * ```
 * 
 * 3. KPI with Title:
 * ```tsx
 * <KPICard 
 *   title="Performance Metrics"
 *   label="Overall Score"
 *   value="92"
 *   healthScore={92}
 * />
 * ```
 * 
 * 4. Customer Analysis KPIs:
 * ```tsx
 * function CustomerAnalysis({ customer }) {
 *   return (
 *     <div className="grid grid-cols-3 gap-6 mb-6">
 *       <KPICard 
 *         label="Total Links"
 *         value={customer.totalLinks}
 *         icon="🔗"
 *       />
 *       
 *       <KPICard 
 *         label="Backlinks"
 *         value={customer.backlinks}
 *         icon="↩️"
 *       />
 *       
 *       <KPICard 
 *         label="Health Score"
 *         value={customer.healthScore}
 *         healthScore={customer.healthScore}
 *       />
 *     </div>
 *   );
 * }
 * ```
 * 
 * 5. Formatted Values:
 * ```tsx
 * // Number formatting
 * const formatNumber = (num) => {
 *   return new Intl.NumberFormat('en-US').format(num);
 * };
 * 
 * <KPICard 
 *   label="Page Views"
 *   value={formatNumber(1234567)}  // "1,234,567"
 *   icon="👁️"
 * />
 * 
 * // Currency formatting
 * const formatCurrency = (num) => {
 *   return new Intl.NumberFormat('en-US', { 
 *     style: 'currency', 
 *     currency: 'USD' 
 *   }).format(num);
 * };
 * 
 * <KPICard 
 *   label="Revenue"
 *   value={formatCurrency(12345)}  // "$12,345.00"
 *   icon="💰"
 * />
 * ```
 * 
 * 6. Conditional Styling Based on Value:
 * ```tsx
 * function MetricCard({ label, value, target }) {
 *   const isAboveTarget = value >= target;
 *   
 *   return (
 *     <KPICard 
 *       label={label}
 *       value={value}
 *       subtitle={isAboveTarget ? '✅ Above target' : '⚠️ Below target'}
 *       icon={isAboveTarget ? '📈' : '📉'}
 *     />
 *   );
 * }
 * ```
 */
