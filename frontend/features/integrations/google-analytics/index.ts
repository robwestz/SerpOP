/**
 * Google Analytics 4 Integration - Main Export
 *
 * Centralized exports for all GA4 integration components, hooks, types, and services
 */

// Types
export * from './types';

// Services
export { ga4ApiService } from './services/ga4-api.service';

// Hooks
export { useGA4Connection } from './hooks/use-ga4-connection';
export { useGA4Analytics } from './hooks/use-ga4-analytics';
export { useGA4Journeys } from './hooks/use-ga4-journeys';
export { useGA4Funnels } from './hooks/use-ga4-funnels';
export { useGA4Events } from './hooks/use-ga4-events';

// Components
export { GA4ConnectionWizard } from './components/GA4ConnectionWizard';
export { GA4Dashboard } from './components/GA4Dashboard';
export { UserJourneyVisualizer } from './components/UserJourneyVisualizer';
export { ConversionFunnelBuilder } from './components/ConversionFunnelBuilder';
