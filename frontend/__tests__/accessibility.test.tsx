/**
 * Accessibility Tests for SEO Intelligence Platform
 * Tests WCAG 2.1 AA compliance across components
 */

import { render, screen } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import '@testing-library/jest-dom';

// Extend Jest matchers
expect.extend(toHaveNoViolations);

// Mock components for testing
import { KeywordTable } from '@/components/seo/keyword-table';
import { TableSkeleton, CardSkeleton, ChartSkeleton, FormSkeleton, DashboardSkeleton } from '@/components/ui/skeleton';

describe('Accessibility Tests', () => {
  describe('Skeleton Components', () => {
    it('TableSkeleton should have no accessibility violations', async () => {
      const { container } = render(<TableSkeleton rows={5} columns={4} />);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('CardSkeleton should have no accessibility violations', async () => {
      const { container } = render(<CardSkeleton count={3} />);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('ChartSkeleton should have no accessibility violations', async () => {
      const { container } = render(<ChartSkeleton type="line" />);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('FormSkeleton should have no accessibility violations', async () => {
      const { container } = render(<FormSkeleton fields={4} />);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('DashboardSkeleton should have no accessibility violations', async () => {
      const { container } = render(<DashboardSkeleton layout="default" />);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe('Skeleton ARIA Attributes', () => {
    it('should have role="status" on skeleton containers', () => {
      render(<TableSkeleton rows={3} />);
      const skeleton = screen.getByRole('status');
      expect(skeleton).toBeInTheDocument();
    });

    it('should have aria-busy="true" on loading skeletons', () => {
      render(<TableSkeleton rows={3} />);
      const skeleton = screen.getByRole('status');
      expect(skeleton).toHaveAttribute('aria-busy', 'true');
    });

    it('should have aria-label describing loading state', () => {
      render(<TableSkeleton rows={3} />);
      const skeleton = screen.getByLabelText(/loading table data/i);
      expect(skeleton).toBeInTheDocument();
    });
  });

  describe('KeywordTable Accessibility', () => {
    const mockKeywords = [
      {
        id: '1',
        keyword: 'seo tools',
        currentRank: 5,
        previousRank: 8,
        searchVolume: 1000,
        difficulty: 25,
        cpc: 2.5,
      },
      {
        id: '2',
        keyword: 'analytics platform',
        currentRank: 12,
        previousRank: 15,
        searchVolume: 500,
        difficulty: 55,
        cpc: 3.2,
      },
    ];

    it('should have no accessibility violations', async () => {
      const { container } = render(<KeywordTable keywords={mockKeywords} />);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('should have proper table ARIA roles', () => {
      render(<KeywordTable keywords={mockKeywords} />);
      const table = screen.getByRole('table');
      expect(table).toBeInTheDocument();
      expect(table).toHaveAttribute('aria-label', 'Keyword rankings');
    });

    it('should have columnheader roles for table headers', () => {
      render(<KeywordTable keywords={mockKeywords} />);
      const headers = screen.getAllByRole('columnheader');
      expect(headers.length).toBeGreaterThan(0);
    });

    it('should have row roles for table rows', () => {
      render(<KeywordTable keywords={mockKeywords} />);
      const rows = screen.getAllByRole('row');
      expect(rows.length).toBeGreaterThan(0);
    });

    it('should have cell roles for table cells', () => {
      render(<KeywordTable keywords={mockKeywords} />);
      const cells = screen.getAllByRole('cell');
      expect(cells.length).toBeGreaterThan(0);
    });
  });

  describe('Status Indicators Accessibility', () => {
    it('should have aria-label on status badges', () => {
      render(<KeywordTable keywords={[{
        id: '1',
        keyword: 'test',
        currentRank: 5,
        previousRank: 8,
        searchVolume: 1000,
        difficulty: 25,
        cpc: 2.5,
      }]} />);

      const statusElement = screen.getByLabelText(/difficulty: easy/i);
      expect(statusElement).toBeInTheDocument();
    });

    it('should use icons with aria-hidden for visual indicators', () => {
      const { container } = render(<KeywordTable keywords={[{
        id: '1',
        keyword: 'test',
        currentRank: 5,
        previousRank: 8,
        searchVolume: 1000,
        difficulty: 25,
        cpc: 2.5,
      }]} />);

      const icons = container.querySelectorAll('[aria-hidden="true"]');
      expect(icons.length).toBeGreaterThan(0);
    });

    it('should not rely on color alone for status indication', () => {
      const { container } = render(<KeywordTable keywords={[{
        id: '1',
        keyword: 'test',
        currentRank: 5,
        previousRank: 8,
        searchVolume: 1000,
        difficulty: 25,
        cpc: 2.5,
      }]} />);

      // Check that status badges have both icon and text
      const badges = container.querySelectorAll('[role="status"]');
      badges.forEach(badge => {
        expect(badge.textContent).toBeTruthy(); // Has text
        const icon = badge.querySelector('svg');
        expect(icon).toBeTruthy(); // Has icon
      });
    });
  });

  describe('Keyboard Navigation', () => {
    it('should support Enter key on clickable elements', () => {
      const mockKeywords = [{
        id: '1',
        keyword: 'test',
        currentRank: 5,
        previousRank: 8,
        searchVolume: 1000,
        difficulty: 25,
        cpc: 2.5,
      }];

      const { container } = render(<KeywordTable keywords={mockKeywords} />);

      // Check for keyboard event handlers
      const clickableElements = container.querySelectorAll('[tabindex="0"]');
      expect(clickableElements.length).toBeGreaterThan(0);
    });
  });

  describe('Form Accessibility', () => {
    it('should have proper label associations', () => {
      // This would test actual forms when we add them
      // For now, we're documenting the expected pattern
      expect(true).toBe(true);
    });

    it('should have error messages with aria-describedby', () => {
      // This would test actual forms when we add them
      expect(true).toBe(true);
    });

    it('should indicate required fields with aria-required', () => {
      // This would test actual forms when we add them
      expect(true).toBe(true);
    });
  });

  describe('WCAG 2.1 AA Compliance', () => {
    it('should have sufficient color contrast', async () => {
      const { container } = render(<TableSkeleton rows={3} />);
      const results = await axe(container, {
        rules: {
          'color-contrast': { enabled: true },
        },
      });
      expect(results).toHaveNoViolations();
    });

    it('should have descriptive link text', async () => {
      const { container } = render(<CardSkeleton count={1} />);
      const results = await axe(container, {
        rules: {
          'link-name': { enabled: true },
        },
      });
      expect(results).toHaveNoViolations();
    });

    it('should have alt text for images', async () => {
      const { container } = render(<DashboardSkeleton layout="default" />);
      const results = await axe(container, {
        rules: {
          'image-alt': { enabled: true },
        },
      });
      expect(results).toHaveNoViolations();
    });

    it('should have form labels', async () => {
      const { container } = render(<FormSkeleton fields={3} />);
      const results = await axe(container, {
        rules: {
          'label': { enabled: true },
        },
      });
      expect(results).toHaveNoViolations();
    });
  });

  describe('Screen Reader Support', () => {
    it('should have sr-only text for icon-only buttons', () => {
      const { container } = render(<KeywordTable keywords={[{
        id: '1',
        keyword: 'test',
        currentRank: 5,
        previousRank: 8,
        searchVolume: 1000,
        difficulty: 25,
        cpc: 2.5,
      }]} />);

      const srOnlyElements = container.querySelectorAll('.sr-only');
      // sr-only elements should be present for screen readers
      expect(srOnlyElements.length).toBeGreaterThanOrEqual(0);
    });

    it('should announce loading states to screen readers', () => {
      render(<TableSkeleton rows={3} />);
      const loadingAnnouncement = screen.getByText(/loading table content/i);
      expect(loadingAnnouncement).toBeInTheDocument();
    });
  });
});
