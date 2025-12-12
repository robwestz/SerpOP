/**
 * Health Gauge Component
 * 
 * A circular progress indicator for displaying health scores.
 * Color-coded based on score value (red/yellow/green).
 * 
 * @component
 * @example
 * ```tsx
 * // Small gauge (80px)
 * <HealthGauge score={85} size="small" />
 * 
 * // Large gauge (150px)
 * <HealthGauge score={45} size="large" />
 * 
 * // Custom size
 * <HealthGauge score={62} size={120} />
 * 
 * // Without animation
 * <HealthGauge score={90} animate={false} />
 * ```
 * 
 * Based on FIGMA_DESIGN_PROMPT.md Health Gauge specification
 */

import { useEffect, useState } from 'react';

interface HealthGaugeProps {
  /** Health score value (0-100) */
  score: number;
  
  /** Size variant or custom size in pixels */
  size?: 'small' | 'large' | number;
  
  /** Whether to animate the progress fill */
  animate?: boolean;
  
  /** Additional CSS classes */
  className?: string;
}

export default function HealthGauge({ 
  score,
  size = 'large',
  animate = true,
  className = ""
}: HealthGaugeProps) {
  
  // Clamp score between 0 and 100
  const clampedScore = Math.min(100, Math.max(0, score));
  
  // State for animation
  const [displayScore, setDisplayScore] = useState(animate ? 0 : clampedScore);
  
  /**
   * Size specifications:
   * - small: 80px × 80px
   * - large: 150px × 150px
   * - custom: any number in pixels
   */
  const sizeValue = typeof size === 'number' ? size : size === 'small' ? 80 : 150;
  
  /**
   * SVG calculations:
   * - Stroke width: 8px
   * - Radius: (size / 2) - (stroke-width / 2) - 2 (padding)
   * - Circumference: 2 * π * radius
   */
  const strokeWidth = 8;
  const radius = (sizeValue / 2) - (strokeWidth / 2) - 2;
  const circumference = 2 * Math.PI * radius;
  
  /**
   * Calculate stroke-dashoffset for progress
   * - offset = circumference - (score / 100 * circumference)
   */
  const offset = circumference - (displayScore / 100 * circumference);
  
  /**
   * Score-based color:
   * - 0-50: red-500 (#EF4444)
   * - 51-75: yellow-500 (#F59E0B) / amber-500
   * - 76-100: green-500 (#10B981)
   */
  const getScoreColor = (score: number): string => {
    if (score <= 50) return '#EF4444';  // red-500
    if (score <= 75) return '#F59E0B';  // amber-500 (yellow)
    return '#10B981';                    // green-500
  };
  
  const progressColor = getScoreColor(clampedScore);
  
  /**
   * Font size for center text based on gauge size:
   * - 80px gauge: 18px font
   * - 150px gauge: 24px font
   * - Custom: scaled proportionally
   */
  const fontSize = sizeValue === 80 ? 18 : sizeValue === 150 ? 24 : Math.round(sizeValue * 0.16);
  
  // Animation effect
  useEffect(() => {
    if (!animate) return;
    
    const duration = 1000; // 1 second
    const steps = 60;
    const stepValue = clampedScore / steps;
    const stepDuration = duration / steps;
    
    let currentStep = 0;
    
    const timer = setInterval(() => {
      currentStep++;
      
      if (currentStep >= steps) {
        setDisplayScore(clampedScore);
        clearInterval(timer);
      } else {
        setDisplayScore(Math.round(stepValue * currentStep));
      }
    }, stepDuration);
    
    return () => clearInterval(timer);
  }, [clampedScore, animate]);
  
  return (
    <div 
      className={`inline-flex items-center justify-center ${className}`}
      style={{ width: sizeValue, height: sizeValue }}
    >
      <svg
        width={sizeValue}
        height={sizeValue}
        viewBox={`0 0 ${sizeValue} ${sizeValue}`}
        className="transform -rotate-90"
      >
        {/* Background Circle */}
        <circle
          cx={sizeValue / 2}
          cy={sizeValue / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          fill="none"
          className="text-gray-200 dark:text-gray-700"
        />
        
        {/* Progress Circle */}
        <circle
          cx={sizeValue / 2}
          cy={sizeValue / 2}
          r={radius}
          stroke={progressColor}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-300 ease-out"
        />
      </svg>
      
      {/* Center Text */}
      <div 
        className="absolute text-gray-900 dark:text-gray-100 font-bold"
        style={{ fontSize: `${fontSize}px` }}
      >
        {Math.round(displayScore)}
      </div>
    </div>
  );
}

/**
 * SPECIFICATIONS FROM FIGMA_DESIGN_PROMPT.md:
 * 
 * Structure:
 * - Size: Variable (80px, 150px common) ✓
 * - SVG-based circular progress indicator ✓
 * 
 * Components:
 * 1. Background Circle:
 *    - Stroke: gray-200 (light) / gray-700 (dark) ✓
 *    - Stroke-width: 8 ✓
 *    - Fill: none ✓
 * 
 * 2. Progress Circle:
 *    - Stroke: Color based on score ✓
 *      - 0-50: red-500 ✓
 *      - 51-75: yellow-500 (amber-500) ✓
 *      - 76-100: green-500 ✓
 *    - Stroke-width: 8 ✓
 *    - Fill: none ✓
 *    - Stroke-linecap: round ✓
 *    - Animation: Progress fill ✓
 * 
 * 3. Center Text:
 *    - Font: 24px (for 150px size), Bold ✓
 *    - Color: gray-900 (light) / gray-100 (dark) ✓
 *    - Content: Score number (e.g., "85") ✓
 * 
 * Additional Features:
 * - Smooth animation on mount ✓
 * - Customizable size ✓
 * - Optional animation toggle ✓
 * - Automatic score clamping (0-100) ✓
 * - Proportional font sizing ✓
 */

/**
 * USAGE EXAMPLES:
 * 
 * 1. KPI Card with Health Gauge:
 * ```tsx
 * <Card title="Link Health">
 *   <div className="flex items-center justify-between">
 *     <div>
 *       <p className="text-sm text-gray-600 dark:text-gray-400">Overall Score</p>
 *       <p className="text-3xl font-bold">85</p>
 *     </div>
 *     <HealthGauge score={85} size="small" />
 *   </div>
 * </Card>
 * ```
 * 
 * 2. Standalone Large Gauge:
 * ```tsx
 * <div className="flex flex-col items-center gap-4">
 *   <HealthGauge score={92} size="large" />
 *   <p className="text-sm text-gray-600 dark:text-gray-400">
 *     Excellent Health
 *   </p>
 * </div>
 * ```
 * 
 * 3. Multiple Gauges in Grid:
 * ```tsx
 * <div className="grid grid-cols-3 gap-6">
 *   {customers.map(customer => (
 *     <Card key={customer.id}>
 *       <h3 className="text-lg font-semibold mb-4">{customer.name}</h3>
 *       <div className="flex justify-center">
 *         <HealthGauge score={customer.healthScore} size="small" />
 *       </div>
 *     </Card>
 *   ))}
 * </div>
 * ```
 * 
 * 4. Dynamic Score with Re-animation:
 * ```tsx
 * function HealthMonitor() {
 *   const [score, setScore] = useState(75);
 *   
 *   return (
 *     <div>
 *       <HealthGauge score={score} size="large" />
 *       
 *       <div className="mt-4 flex gap-2">
 *         <Button onClick={() => setScore(45)}>Low</Button>
 *         <Button onClick={() => setScore(65)}>Medium</Button>
 *         <Button onClick={() => setScore(90)}>High</Button>
 *       </div>
 *     </div>
 *   );
 * }
 * ```
 * 
 * 5. Score Color Interpretation:
 * ```tsx
 * const getScoreLabel = (score: number) => {
 *   if (score <= 50) return { text: 'Critical', color: 'text-red-500' };
 *   if (score <= 75) return { text: 'Warning', color: 'text-yellow-500' };
 *   return { text: 'Healthy', color: 'text-green-500' };
 * };
 * 
 * <div>
 *   <HealthGauge score={score} size="large" />
 *   <p className={`mt-2 font-semibold ${getScoreLabel(score).color}`}>
 *     {getScoreLabel(score).text}
 *   </p>
 * </div>
 * ```
 */
