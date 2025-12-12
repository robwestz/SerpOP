/**
 * Insights Panel Component
 * 
 * A specialized panel for displaying AI-generated insights.
 * Features gradient background and highlighted insight items.
 * 
 * @component
 * @example
 * ```tsx
 * const insights = [
 *   "Your link health has improved by 12% this month",
 *   "5 broken links detected - consider fixing them",
 *   "Competitor analysis shows opportunity in tech blogs"
 * ];
 * 
 * <InsightsPanel 
 *   title="AI Insights"
 *   insights={insights}
 * />
 * ```
 * 
 * Based on FIGMA_DESIGN_PROMPT.md Insights Panel specification
 */

import { Lightbulb } from 'lucide-react';

interface InsightsPanelProps {
  /** Panel title */
  title?: string;
  
  /** Array of insight strings */
  insights: string[];
  
  /** Optional custom icon */
  icon?: React.ReactNode;
  
  /** Additional CSS classes */
  className?: string;
}

export default function InsightsPanel({ 
  title = "AI Insights",
  insights,
  icon,
  className = ""
}: InsightsPanelProps) {
  
  /**
   * Container (Card-based):
   * - Gradient background:
   *   - Light: from-blue-50 to-purple-50
   *   - Dark: from-blue-900/20 to-purple-900/20
   * - Border: blue-200 (light) / blue-800 (dark)
   * - Border-radius: 8px
   * - Padding: 20px
   */
  const containerStyles = `
    bg-gradient-to-br from-blue-50 to-purple-50
    dark:from-blue-900/20 dark:to-purple-900/20
    border border-blue-200 dark:border-blue-800
    rounded-lg
    p-5
  `;
  
  /**
   * Header:
   * 1. Icon: 🔍 or lightbulb
   *    - Size: 24px
   *    - Margin-bottom: 8px
   * 
   * 2. Title:
   *    - Font: 18px, Semibold
   *    - Color: blue-900 (light) / blue-300 (dark)
   */
  const headerIconStyles = `
    text-blue-900 dark:text-blue-300
    w-6 h-6
    mb-2
  `;
  
  const titleStyles = `
    text-lg font-semibold
    text-blue-900 dark:text-blue-300
    mb-4
  `;
  
  /**
   * Content:
   * - List of insights
   * - Each insight:
   *   - Padding: 12px
   *   - Background: white/10 (light) / black/10 (dark)
   *   - Border-radius: 6px
   *   - Margin-bottom: 8px
   *   - Font: 14px, Regular
   *   - Color: blue-800 (light) / blue-400 (dark)
   */
  const insightItemStyles = `
    p-3
    bg-white/10 dark:bg-black/10
    rounded-md
    mb-2 last:mb-0
    text-sm
    text-blue-800 dark:text-blue-400
  `;
  
  return (
    <div className={`${containerStyles} ${className}`.trim().replace(/\s+/g, ' ')}>
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        {/* Icon - 24px */}
        <div className={headerIconStyles}>
          {icon || <Lightbulb className="w-6 h-6" />}
        </div>
        
        {/* Title - 18px Semibold */}
        <h3 className={titleStyles}>
          {title}
        </h3>
      </div>
      
      {/* Content - List of Insights */}
      {insights.length === 0 ? (
        <p className="text-sm text-blue-700 dark:text-blue-400">
          No insights available at the moment.
        </p>
      ) : (
        <div className="space-y-2">
          {insights.map((insight, index) => (
            <div 
              key={index}
              className={insightItemStyles}
            >
              {insight}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * SPECIFICATIONS FROM FIGMA_DESIGN_PROMPT.md:
 * 
 * Container (Card-based):
 * - Gradient background:
 *   - Light: from-blue-50 to-purple-50 ✓
 *   - Dark: from-blue-900/20 to-purple-900/20 ✓
 * - Border: blue-200 (light) / blue-800 (dark) ✓
 * - Border-radius: 8px ✓
 * - Padding: 20px ✓
 * 
 * Header:
 * 1. Icon: 🔍 or lightbulb ✓
 *    - Size: 24px ✓
 *    - Margin-bottom: 8px ✓
 * 
 * 2. Title:
 *    - Font: 18px, Semibold ✓
 *    - Color: blue-900 (light) / blue-300 (dark) ✓
 * 
 * Content:
 * - List of insights ✓
 * - Each insight:
 *   - Padding: 12px ✓
 *   - Background: white/10 (light) / black/10 (dark) ✓
 *   - Border-radius: 6px ✓
 *   - Margin-bottom: 8px ✓
 *   - Font: 14px, Regular ✓
 *   - Color: blue-800 (light) / blue-400 (dark) ✓
 * 
 * Additional Features:
 * - Empty state handling ✓
 * - Custom icon support ✓
 * - Flexible insight array ✓
 */

/**
 * USAGE EXAMPLES:
 * 
 * 1. Dashboard Insights:
 * ```tsx
 * function Dashboard() {
 *   const insights = [
 *     "Your link health score improved by 12% this month - great work!",
 *     "5 broken links detected. Click here to review and fix them.",
 *     "Competitor analysis shows opportunity in tech blogs and forums."
 *   ];
 *   
 *   return (
 *     <div className="grid grid-cols-3 gap-6">
 *       <div className="col-span-2">
 *         {/* Main content *\/}
 *       </div>
 *       
 *       <InsightsPanel insights={insights} />
 *     </div>
 *   );
 * }
 * ```
 * 
 * 2. Customer Analysis Insights:
 * ```tsx
 * function CustomerAnalysis({ customer }) {
 *   const insights = [
 *     `${customer.name} has ${customer.brokenLinks} broken links`,
 *     `Health score trending ${customer.trend > 0 ? 'up' : 'down'} by ${Math.abs(customer.trend)}%`,
 *     `Top performing category: ${customer.topCategory}`
 *   ];
 *   
 *   return (
 *     <InsightsPanel 
 *       title="Quick Insights"
 *       insights={insights}
 *     />
 *   );
 * }
 * ```
 * 
 * 3. With Custom Icon:
 * ```tsx
 * import { Sparkles } from 'lucide-react';
 * 
 * <InsightsPanel 
 *   title="AI Recommendations"
 *   insights={recommendations}
 *   icon={<Sparkles className="w-6 h-6" />}
 * />
 * ```
 * 
 * 4. Dynamic Insights:
 * ```tsx
 * function AIInsights() {
 *   const [insights, setInsights] = useState([]);
 *   const [loading, setLoading] = useState(true);
 *   
 *   useEffect(() => {
 *     fetchAIInsights().then(data => {
 *       setInsights(data);
 *       setLoading(false);
 *     });
 *   }, []);
 *   
 *   if (loading) {
 *     return <LoadingSpinner />;
 *   }
 *   
 *   return (
 *     <InsightsPanel 
 *       title="AI Insights"
 *       insights={insights}
 *     />
 *   );
 * }
 * ```
 * 
 * 5. Clickable Insights:
 * ```tsx
 * interface Insight {
 *   text: string;
 *   action?: () => void;
 * }
 * 
 * function InteractiveInsights({ insights }: { insights: Insight[] }) {
 *   return (
 *     <div className={containerStyles}>
 *       <h3 className={titleStyles}>AI Insights</h3>
 *       
 *       <div className="space-y-2">
 *         {insights.map((insight, i) => (
 *           <button
 *             key={i}
 *             onClick={insight.action}
 *             className={`${insightItemStyles} ${insight.action ? 'hover:bg-white/20 cursor-pointer transition-colors' : ''}`}
 *           >
 *             {insight.text}
 *           </button>
 *         ))}
 *       </div>
 *     </div>
 *   );
 * }
 * ```
 * 
 * 6. Categorized Insights:
 * ```tsx
 * const insightsByCategory = {
 *   critical: [
 *     "5 broken links need immediate attention"
 *   ],
 *   warning: [
 *     "3 links show declining traffic",
 *     "Competitor gained 10 new backlinks"
 *   ],
 *   success: [
 *     "Health score improved by 12%",
 *     "2 new high-authority backlinks acquired"
 *   ]
 * };
 * 
 * <div className="space-y-4">
 *   {insightsByCategory.critical.length > 0 && (
 *     <InsightsPanel 
 *       title="Critical Issues"
 *       insights={insightsByCategory.critical}
 *       className="border-red-200 dark:border-red-800"
 *     />
 *   )}
 *   
 *   {insightsByCategory.success.length > 0 && (
 *     <InsightsPanel 
 *       title="Recent Wins"
 *       insights={insightsByCategory.success}
 *     />
 *   )}
 * </div>
 * ```
 */
