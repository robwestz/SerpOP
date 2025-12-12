/**
 * Insights Panel Component
 * 
 * Displays a list of AI-generated insights with icons.
 * 
 * @component
 * @example
 * ```tsx
 * <InsightsPanel
 *   title="AI Insights"
 *   insights={[
 *     'Strong anchor text diversity',
 *     'Consistent link velocity'
 *   ]}
 * />
 * ```
 */

import Card from './Card';
import { Sparkles } from 'lucide-react';

interface InsightsPanelProps {
  /** Panel title */
  title: string;
  
  /** List of insights to display */
  insights: string[];
  
  /** Optional CSS classes */
  className?: string;
}

export default function InsightsPanel({
  title,
  insights,
  className = '',
}: InsightsPanelProps) {
  return (
    <Card title={title} className={className}>
      <div className="space-y-4">
        {insights.map((insight, index) => (
          <div
            key={index}
            className="flex items-start gap-3 p-3 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg border border-blue-200 dark:border-blue-800"
          >
            <Sparkles className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-gray-700 dark:text-gray-300">
              {insight}
            </p>
          </div>
        ))}
      </div>
    </Card>
  );
}
