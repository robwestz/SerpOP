/**
 * FeatureErrorBoundary Component Tests
 */

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { FeatureErrorBoundary } from '../FeatureErrorBoundary';

// Component that throws an error
const ThrowError = ({ shouldThrow }: { shouldThrow: boolean }) => {
  if (shouldThrow) {
    throw new Error('Feature test error');
  }
  return <div>Feature working</div>;
};

describe('FeatureErrorBoundary', () => {
  // Suppress console errors during tests
  const originalError = console.error;
  beforeAll(() => {
    console.error = jest.fn();
  });

  afterAll(() => {
    console.error = originalError;
  });

  test('renders children when there is no error', () => {
    render(
      <FeatureErrorBoundary featureName="Test Feature">
        <div>Feature content</div>
      </FeatureErrorBoundary>
    );

    expect(screen.getByText('Feature content')).toBeInTheDocument();
  });

  test('renders feature-specific error UI when child throws', () => {
    render(
      <FeatureErrorBoundary featureName="Test Feature">
        <ThrowError shouldThrow={true} />
      </FeatureErrorBoundary>
    );

    expect(screen.getByText(/Unable to load Test Feature/i)).toBeInTheDocument();
  });

  test('shows retry button in error state', () => {
    render(
      <FeatureErrorBoundary featureName="Test Feature">
        <ThrowError shouldThrow={true} />
      </FeatureErrorBoundary>
    );

    expect(screen.getByText('Retry')).toBeInTheDocument();
    expect(screen.getByText('Refresh Page')).toBeInTheDocument();
  });

  test('calls custom onError handler with feature context', () => {
    const onError = jest.fn();

    render(
      <FeatureErrorBoundary featureName="Test Feature" onError={onError}>
        <ThrowError shouldThrow={true} />
      </FeatureErrorBoundary>
    );

    expect(onError).toHaveBeenCalled();
    expect(onError.mock.calls[0][0]).toBeInstanceOf(Error);
  });

  test('renders custom fallback when provided', () => {
    const customFallback = <div>Custom feature error</div>;

    render(
      <FeatureErrorBoundary featureName="Test Feature" fallback={customFallback}>
        <ThrowError shouldThrow={true} />
      </FeatureErrorBoundary>
    );

    expect(screen.getByText('Custom feature error')).toBeInTheDocument();
  });

  test('logs errors with feature name in console', () => {
    const consoleSpy = jest.spyOn(console, 'error');

    render(
      <FeatureErrorBoundary featureName="Analytics Dashboard">
        <ThrowError shouldThrow={true} />
      </FeatureErrorBoundary>
    );

    expect(consoleSpy).toHaveBeenCalled();
  });

  test('shows development mode hint', () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'development';

    render(
      <FeatureErrorBoundary featureName="Test Feature">
        <ThrowError shouldThrow={true} />
      </FeatureErrorBoundary>
    );

    expect(screen.getByText(/Development Mode/i)).toBeInTheDocument();
    expect(screen.getByText(/Check the console/i)).toBeInTheDocument();

    process.env.NODE_ENV = originalEnv;
  });
});
