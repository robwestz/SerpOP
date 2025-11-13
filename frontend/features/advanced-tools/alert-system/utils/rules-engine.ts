/**
 * Alert Rules Engine
 * Logic for evaluating alert conditions and building rule queries
 */

import {
  AlertCondition,
  AlertConditionGroup,
  ComparisonOperator,
  MetricType,
  TimeWindow,
  AlertType,
  AlertSeverity,
} from '../types'

// ============================================================================
// Condition Evaluation
// ============================================================================

/**
 * Evaluate a single condition against a value
 */
export const evaluateCondition = (
  condition: AlertCondition,
  actualValue: number | string
): boolean => {
  const { operator, threshold, thresholdMax } = condition

  // Convert values to numbers if needed
  const actual = typeof actualValue === 'string' ? parseFloat(actualValue) : actualValue
  const expected = typeof threshold === 'string' ? parseFloat(threshold) : threshold

  switch (operator) {
    case ComparisonOperator.GREATER_THAN:
      return actual > expected

    case ComparisonOperator.LESS_THAN:
      return actual < expected

    case ComparisonOperator.EQUAL_TO:
      return actual === expected

    case ComparisonOperator.GREATER_THAN_OR_EQUAL:
      return actual >= expected

    case ComparisonOperator.LESS_THAN_OR_EQUAL:
      return actual <= expected

    case ComparisonOperator.BETWEEN:
      if (thresholdMax === undefined) return false
      const max = typeof thresholdMax === 'string' ? parseFloat(thresholdMax) : thresholdMax
      return actual >= expected && actual <= max

    case ComparisonOperator.NOT_EQUAL:
      return actual !== expected

    case ComparisonOperator.CONTAINS:
      return String(actualValue).toLowerCase().includes(String(threshold).toLowerCase())

    case ComparisonOperator.NOT_CONTAINS:
      return !String(actualValue).toLowerCase().includes(String(threshold).toLowerCase())

    case ComparisonOperator.REGEX_MATCH:
      try {
        const regex = new RegExp(String(threshold))
        return regex.test(String(actualValue))
      } catch (error) {
        console.error('Invalid regex pattern:', threshold)
        return false
      }

    default:
      return false
  }
}

/**
 * Evaluate a condition group (multiple conditions with AND/OR logic)
 */
export const evaluateConditionGroup = (
  group: AlertConditionGroup,
  values: Record<string, number | string>
): boolean => {
  const { operator, conditions, groups } = group

  // Evaluate all conditions in this group
  const conditionResults = conditions.map((condition) => {
    const value = values[condition.metric]
    if (value === undefined) return false
    return evaluateCondition(condition, value)
  })

  // Evaluate nested groups
  const groupResults = groups?.map((subGroup) =>
    evaluateConditionGroup(subGroup, values)
  ) || []

  // Combine all results
  const allResults = [...conditionResults, ...groupResults]

  if (operator === 'AND') {
    return allResults.every((result) => result)
  } else {
    return allResults.some((result) => result)
  }
}

// ============================================================================
// Condition Builder
// ============================================================================

/**
 * Build a human-readable description of a condition
 */
export const buildConditionDescription = (condition: AlertCondition): string => {
  const { metric, operator, threshold, thresholdMax, unit } = condition

  const operatorText = {
    [ComparisonOperator.GREATER_THAN]: 'is greater than',
    [ComparisonOperator.LESS_THAN]: 'is less than',
    [ComparisonOperator.EQUAL_TO]: 'equals',
    [ComparisonOperator.GREATER_THAN_OR_EQUAL]: 'is at least',
    [ComparisonOperator.LESS_THAN_OR_EQUAL]: 'is at most',
    [ComparisonOperator.BETWEEN]: 'is between',
    [ComparisonOperator.NOT_EQUAL]: 'does not equal',
    [ComparisonOperator.CONTAINS]: 'contains',
    [ComparisonOperator.NOT_CONTAINS]: 'does not contain',
    [ComparisonOperator.REGEX_MATCH]: 'matches pattern',
  }[operator]

  let description = `${metric} ${operatorText} ${threshold}`

  if (operator === ComparisonOperator.BETWEEN && thresholdMax !== undefined) {
    description += ` and ${thresholdMax}`
  }

  if (unit) {
    description += ` ${unit}`
  }

  return description
}

/**
 * Build a human-readable description of a condition group
 */
export const buildConditionGroupDescription = (
  group: AlertConditionGroup
): string => {
  const { operator, conditions, groups } = group

  const conditionDescriptions = conditions.map(buildConditionDescription)
  const groupDescriptions = groups?.map(buildConditionGroupDescription) || []

  const allDescriptions = [...conditionDescriptions, ...groupDescriptions]

  if (allDescriptions.length === 0) return ''
  if (allDescriptions.length === 1) return allDescriptions[0]

  const joiner = operator === 'AND' ? ' AND ' : ' OR '
  return `(${allDescriptions.join(joiner)})`
}

// ============================================================================
// Threshold Calculator
// ============================================================================

/**
 * Calculate threshold value based on percentage change
 */
export const calculateThresholdFromPercentage = (
  baseValue: number,
  percentageChange: number
): number => {
  return baseValue * (1 + percentageChange / 100)
}

/**
 * Calculate percentage change between two values
 */
export const calculatePercentageChange = (
  oldValue: number,
  newValue: number
): number => {
  if (oldValue === 0) return 0
  return ((newValue - oldValue) / oldValue) * 100
}

/**
 * Determine if a value is anomalous based on statistical deviation
 */
export const isAnomalous = (
  value: number,
  historicalValues: number[],
  standardDeviations: number = 2
): boolean => {
  if (historicalValues.length === 0) return false

  const mean = historicalValues.reduce((sum, val) => sum + val, 0) / historicalValues.length
  const variance =
    historicalValues.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) /
    historicalValues.length
  const stdDev = Math.sqrt(variance)

  const lowerBound = mean - standardDeviations * stdDev
  const upperBound = mean + standardDeviations * stdDev

  return value < lowerBound || value > upperBound
}

// ============================================================================
// Frequency Checker
// ============================================================================

/**
 * Calculate next check time based on frequency
 */
export const calculateNextCheckTime = (
  lastCheckTime: Date,
  frequency: string
): Date => {
  const next = new Date(lastCheckTime)

  switch (frequency) {
    case 'EVERY_5_MINUTES':
      next.setMinutes(next.getMinutes() + 5)
      break
    case 'EVERY_15_MINUTES':
      next.setMinutes(next.getMinutes() + 15)
      break
    case 'EVERY_HOUR':
      next.setHours(next.getHours() + 1)
      break
    case 'EVERY_6_HOURS':
      next.setHours(next.getHours() + 6)
      break
    case 'DAILY':
      next.setDate(next.getDate() + 1)
      break
    case 'WEEKLY':
      next.setDate(next.getDate() + 7)
      break
    default:
      next.setHours(next.getHours() + 1)
  }

  return next
}

/**
 * Check if enough time has passed since last check
 */
export const shouldCheckNow = (
  lastCheckTime: Date,
  frequency: string
): boolean => {
  const nextCheckTime = calculateNextCheckTime(lastCheckTime, frequency)
  return new Date() >= nextCheckTime
}

// ============================================================================
// Time Window Helpers
// ============================================================================

/**
 * Get start and end dates for a time window
 */
export const getTimeWindowDates = (
  timeWindow: TimeWindow,
  customStart?: Date,
  customEnd?: Date
): { start: Date; end: Date } => {
  const end = new Date()
  const start = new Date()

  switch (timeWindow) {
    case TimeWindow.LAST_HOUR:
      start.setHours(start.getHours() - 1)
      break
    case TimeWindow.LAST_24_HOURS:
      start.setDate(start.getDate() - 1)
      break
    case TimeWindow.LAST_7_DAYS:
      start.setDate(start.getDate() - 7)
      break
    case TimeWindow.LAST_30_DAYS:
      start.setDate(start.getDate() - 30)
      break
    case TimeWindow.CUSTOM:
      if (customStart && customEnd) {
        return { start: customStart, end: customEnd }
      }
      break
  }

  return { start, end }
}

// ============================================================================
// Alert Priority Calculator
// ============================================================================

/**
 * Calculate alert priority score (0-100)
 */
export const calculateAlertPriority = (
  severity: AlertSeverity,
  triggerCount: number,
  daysSinceLastTrigger: number
): number => {
  // Base score from severity
  const severityScore = {
    [AlertSeverity.CRITICAL]: 100,
    [AlertSeverity.HIGH]: 75,
    [AlertSeverity.MEDIUM]: 50,
    [AlertSeverity.LOW]: 25,
  }[severity]

  // Frequency modifier (more triggers = higher priority)
  const frequencyModifier = Math.min(triggerCount / 10, 2)

  // Recency modifier (recent triggers = higher priority)
  const recencyModifier = Math.max(1 - daysSinceLastTrigger / 30, 0.5)

  return Math.min(severityScore * frequencyModifier * recencyModifier, 100)
}

// ============================================================================
// Condition Validator
// ============================================================================

/**
 * Validate that a condition is properly configured
 */
export const validateCondition = (condition: AlertCondition): {
  valid: boolean
  errors: string[]
} => {
  const errors: string[] = []

  if (!condition.metric) {
    errors.push('Metric is required')
  }

  if (!condition.operator) {
    errors.push('Operator is required')
  }

  if (condition.threshold === undefined || condition.threshold === null) {
    errors.push('Threshold is required')
  }

  if (
    condition.operator === ComparisonOperator.BETWEEN &&
    condition.thresholdMax === undefined
  ) {
    errors.push('Maximum threshold is required for BETWEEN operator')
  }

  if (!condition.timeWindow) {
    errors.push('Time window is required')
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

/**
 * Validate a condition group
 */
export const validateConditionGroup = (group: AlertConditionGroup): {
  valid: boolean
  errors: string[]
} => {
  const errors: string[] = []

  if (!group.operator) {
    errors.push('Group operator (AND/OR) is required')
  }

  if (!group.conditions || group.conditions.length === 0) {
    if (!group.groups || group.groups.length === 0) {
      errors.push('At least one condition or sub-group is required')
    }
  }

  // Validate each condition
  group.conditions.forEach((condition, index) => {
    const validation = validateCondition(condition)
    if (!validation.valid) {
      errors.push(`Condition ${index + 1}: ${validation.errors.join(', ')}`)
    }
  })

  // Validate nested groups
  group.groups?.forEach((subGroup, index) => {
    const validation = validateConditionGroup(subGroup)
    if (!validation.valid) {
      errors.push(`Sub-group ${index + 1}: ${validation.errors.join(', ')}`)
    }
  })

  return {
    valid: errors.length === 0,
    errors,
  }
}

// ============================================================================
// Alert Type Recommendations
// ============================================================================

/**
 * Get recommended alert types based on metric type
 */
export const getRecommendedAlertTypes = (
  metricType: MetricType
): AlertType[] => {
  const recommendations: Record<MetricType, AlertType[]> = {
    [MetricType.RANKING_POSITION]: [
      AlertType.RANKING_DROP,
      AlertType.RANKING_RISE,
      AlertType.RANKING_VOLATILITY,
    ],
    [MetricType.TRAFFIC_COUNT]: [
      AlertType.TRAFFIC_DROP,
      AlertType.TRAFFIC_SPIKE,
      AlertType.TRAFFIC_ANOMALY,
    ],
    [MetricType.PERCENTAGE]: [
      AlertType.BOUNCE_RATE_INCREASE,
      AlertType.CONVERSION_RATE_DROP,
    ],
    [MetricType.COUNT]: [
      AlertType.BACKLINK_GAINED,
      AlertType.BACKLINK_LOST,
      AlertType.CRAWL_ERROR_INCREASE,
    ],
    [MetricType.SCORE]: [
      AlertType.CORE_WEB_VITALS_FAIL,
      AlertType.PAGE_SPEED_DROP,
    ],
    [MetricType.DURATION]: [
      AlertType.SESSION_DURATION_DROP,
    ],
    [MetricType.CURRENCY]: [
      AlertType.BUDGET_THRESHOLD_EXCEEDED,
      AlertType.CREDIT_BALANCE_LOW,
    ],
    [MetricType.BOOLEAN]: [
      AlertType.INDEXATION_ISSUE,
      AlertType.SECURITY_ISSUE_DETECTED,
    ],
  }

  return recommendations[metricType] || []
}

// ============================================================================
// Export all utilities
// ============================================================================

export default {
  evaluateCondition,
  evaluateConditionGroup,
  buildConditionDescription,
  buildConditionGroupDescription,
  calculateThresholdFromPercentage,
  calculatePercentageChange,
  isAnomalous,
  calculateNextCheckTime,
  shouldCheckNow,
  getTimeWindowDates,
  calculateAlertPriority,
  validateCondition,
  validateConditionGroup,
  getRecommendedAlertTypes,
}
