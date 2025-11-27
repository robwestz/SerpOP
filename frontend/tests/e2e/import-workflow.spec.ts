import { test, expect, Page } from '@playwright/test';
import path from 'path';

/**
 * E2E Test: Complete Import Workflow
 *
 * Tests the full user journey through the import wizard
 * using Playwright for browser automation
 */
test.describe('Import Workflow', () => {
  let page: Page;

  test.beforeEach(async ({ page: testPage }) => {
    page = testPage;

    // Login before each test
    await page.goto('/login');
    await page.fill('[data-testid="email-input"]', 'test@example.com');
    await page.fill('[data-testid="password-input"]', 'password123');
    await page.click('[data-testid="login-button"]');

    // Wait for redirect to dashboard
    await page.waitForURL('/dashboard');
  });

  test('should complete keyword import successfully', async () => {
    // Navigate to import page
    await page.click('[data-testid="import-menu"]');
    await page.click('[data-testid="import-keywords"]');

    // Verify we're on the import page
    await expect(page).toHaveURL(/\/import\/keywords/);
    await expect(page.locator('h1')).toContainText('Import Keywords');

    // Step 1: Upload file
    const csvContent = `keyword,search_volume,difficulty
seo strategy,1200,45
link building,800,52
content marketing,2500,38`;

    // Create temporary file
    const filePath = path.join(__dirname, 'temp-keywords.csv');
    const fs = require('fs');
    fs.writeFileSync(filePath, csvContent);

    // Upload file
    await page.setInputFiles('[data-testid="file-input"]', filePath);

    // Wait for file to be processed
    await expect(page.locator('[data-testid="file-name"]')).toContainText('temp-keywords.csv');
    await expect(page.locator('[data-testid="file-size"]')).toBeVisible();

    // Click next to proceed to mapping
    await page.click('[data-testid="next-button"]');

    // Step 2: Column Mapping
    await expect(page.locator('h2')).toContainText('Column Mapping');

    // Verify suggested mappings
    await expect(page.locator('[data-testid="mapping-keyword"]')).toHaveValue('keyword');
    await expect(page.locator('[data-testid="mapping-search_volume"]')).toHaveValue('search_volume');

    // Preview data
    await expect(page.locator('[data-testid="preview-row-0"]')).toContainText('seo strategy');
    await expect(page.locator('[data-testid="preview-row-1"]')).toContainText('link building');

    // Click next to validate
    await page.click('[data-testid="next-button"]');

    // Step 3: Validation
    await expect(page.locator('h2')).toContainText('Validation');

    // Wait for validation to complete
    await expect(page.locator('[data-testid="validation-status"]')).toContainText('Valid', {
      timeout: 5000,
    });

    // Check validation summary
    await expect(page.locator('[data-testid="valid-rows"]')).toContainText('3');
    await expect(page.locator('[data-testid="invalid-rows"]')).toContainText('0');

    // Click import button
    await page.click('[data-testid="import-button"]');

    // Step 4: Import Progress
    await expect(page.locator('h2')).toContainText('Importing');

    // Wait for progress bar
    await expect(page.locator('[data-testid="progress-bar"]')).toBeVisible();

    // Wait for completion (with timeout)
    await expect(page.locator('[data-testid="import-status"]')).toContainText('Completed', {
      timeout: 30000,
    });

    // Step 5: Verify results
    await expect(page.locator('[data-testid="success-message"]')).toContainText('successfully');
    await expect(page.locator('[data-testid="imported-count"]')).toContainText('3');

    // Click done to return to keywords page
    await page.click('[data-testid="done-button"]');

    // Verify we're back on keywords page with new data
    await expect(page).toHaveURL(/\/keywords/);
    await expect(page.locator('[data-testid="keyword-row"]')).toHaveCount(3);

    // Clean up
    fs.unlinkSync(filePath);
  });

  test('should handle validation errors gracefully', async () => {
    // Navigate to import
    await page.goto('/import/keywords');

    // Upload file with errors
    const invalidCsv = `keyword,search_volume
,1200
valid keyword,not-a-number
another keyword,500`;

    const filePath = path.join(__dirname, 'temp-invalid.csv');
    const fs = require('fs');
    fs.writeFileSync(filePath, invalidCsv);

    await page.setInputFiles('[data-testid="file-input"]', filePath);
    await page.click('[data-testid="next-button"]');
    await page.click('[data-testid="next-button"]');

    // Wait for validation
    await expect(page.locator('[data-testid="validation-status"]')).toContainText('Errors', {
      timeout: 5000,
    });

    // Check error display
    await expect(page.locator('[data-testid="error-row-1"]')).toContainText('Required field is missing');
    await expect(page.locator('[data-testid="error-row-2"]')).toContainText('must be a number');

    // Verify import button is disabled
    const importButton = page.locator('[data-testid="import-button"]');
    await expect(importButton).toBeDisabled();

    // Should be able to go back and fix
    await page.click('[data-testid="back-button"]');
    await expect(page.locator('h2')).toContainText('Column Mapping');

    // Clean up
    fs.unlinkSync(filePath);
  });

  test('should allow canceling import', async () => {
    await page.goto('/import/keywords');

    // Start import process
    const csvContent = 'keyword,search_volume\nseo,1200';
    const filePath = path.join(__dirname, 'temp-cancel.csv');
    const fs = require('fs');
    fs.writeFileSync(filePath, csvContent);

    await page.setInputFiles('[data-testid="file-input"]', filePath);

    // Click cancel
    await page.click('[data-testid="cancel-button"]');

    // Should show confirmation dialog
    await expect(page.locator('[data-testid="cancel-dialog"]')).toBeVisible();
    await page.click('[data-testid="confirm-cancel-button"]');

    // Should return to keywords page
    await expect(page).toHaveURL(/\/keywords/);

    // Clean up
    fs.unlinkSync(filePath);
  });

  test('should show import history', async () => {
    await page.goto('/import/history');

    // Verify history page loads
    await expect(page.locator('h1')).toContainText('Import History');

    // Check if table is visible
    await expect(page.locator('[data-testid="history-table"]')).toBeVisible();

    // Verify stats are shown
    await expect(page.locator('[data-testid="total-imports"]')).toBeVisible();
    await expect(page.locator('[data-testid="successful-imports"]')).toBeVisible();
    await expect(page.locator('[data-testid="failed-imports"]')).toBeVisible();
  });

  test('should allow rollback of completed import', async () => {
    await page.goto('/import/history');

    // Find a completed import
    const completedRow = page.locator('[data-testid^="import-row-"]').first();
    await completedRow.locator('[data-testid="action-menu"]').click();
    await page.click('[data-testid="rollback-option"]');

    // Confirm rollback
    await expect(page.locator('[data-testid="rollback-dialog"]')).toBeVisible();
    await page.click('[data-testid="confirm-rollback-button"]');

    // Wait for success message
    await expect(page.locator('[data-testid="toast-success"]')).toContainText('rolled back', {
      timeout: 5000,
    });

    // Verify rollback entry in history
    await expect(page.locator('[data-testid^="import-row-"]').first()).toContainText('ROLLBACK');
  });

  test('should handle large file imports', async () => {
    await page.goto('/import/keywords');

    // Create large CSV (1000 rows)
    let csvContent = 'keyword,search_volume,difficulty\n';
    for (let i = 0; i < 1000; i++) {
      csvContent += `keyword-${i},${Math.floor(Math.random() * 10000)},${Math.floor(Math.random() * 100)}\n`;
    }

    const filePath = path.join(__dirname, 'temp-large.csv');
    const fs = require('fs');
    fs.writeFileSync(filePath, csvContent);

    // Upload and process
    await page.setInputFiles('[data-testid="file-input"]', filePath);

    // Verify row count is detected
    await expect(page.locator('[data-testid="row-count"]')).toContainText('1000');

    // Complete workflow
    await page.click('[data-testid="next-button"]');
    await page.click('[data-testid="next-button"]');

    // Wait for validation (should handle large file)
    await expect(page.locator('[data-testid="validation-status"]')).toBeVisible({
      timeout: 10000,
    });

    // Clean up
    fs.unlinkSync(filePath);
  });

  test('should support multiple file formats', async () => {
    const formats = ['csv', 'xlsx', 'json'];

    for (const format of formats) {
      await page.goto('/import/keywords');

      const testData = format === 'json'
        ? '[{"keyword":"seo","search_volume":1200}]'
        : 'keyword,search_volume\nseo,1200';

      const filePath = path.join(__dirname, `temp-file.${format}`);
      const fs = require('fs');
      fs.writeFileSync(filePath, testData);

      await page.setInputFiles('[data-testid="file-input"]', filePath);

      // Verify format is detected
      await expect(page.locator('[data-testid="file-format"]')).toContainText(format.toUpperCase());

      fs.unlinkSync(filePath);
    }
  });

  test('should be responsive on mobile', async ({ viewport }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    await page.goto('/import/keywords');

    // Verify mobile layout
    await expect(page.locator('[data-testid="mobile-menu"]')).toBeVisible();

    // Upload should still work on mobile
    const csvContent = 'keyword,search_volume\nseo,1200';
    const filePath = path.join(__dirname, 'temp-mobile.csv');
    const fs = require('fs');
    fs.writeFileSync(filePath, csvContent);

    await page.setInputFiles('[data-testid="file-input"]', filePath);
    await expect(page.locator('[data-testid="file-name"]')).toBeVisible();

    fs.unlinkSync(filePath);
  });
});
