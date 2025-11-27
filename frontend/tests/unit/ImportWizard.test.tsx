import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ImportWizard } from '@/components/bulk/ImportWizard';
import { ImportType } from '@/types/bulk';

/**
 * Unit tests for ImportWizard component
 *
 * Tests component rendering, user interactions, and state management
 */
describe('ImportWizard', () => {
  const mockOnComplete = vi.fn();
  const mockOnCancel = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render upload step initially', () => {
    render(
      <ImportWizard
        type={ImportType.KEYWORDS}
        onComplete={mockOnComplete}
        onCancel={mockOnCancel}
      />
    );

    expect(screen.getByText(/upload file/i)).toBeInTheDocument();
    expect(screen.getByText(/drag.*drop/i)).toBeInTheDocument();
  });

  it('should accept file upload via drag and drop', async () => {
    render(
      <ImportWizard
        type={ImportType.KEYWORDS}
        onComplete={mockOnComplete}
        onCancel={mockOnCancel}
      />
    );

    const file = new File(['keyword,search_volume\nseo,1200'], 'keywords.csv', {
      type: 'text/csv',
    });

    const dropZone = screen.getByTestId('file-drop-zone');

    fireEvent.drop(dropZone, {
      dataTransfer: {
        files: [file],
      },
    });

    await waitFor(() => {
      expect(screen.getByText(/keywords\.csv/i)).toBeInTheDocument();
    });
  });

  it('should show column mapping step after file upload', async () => {
    render(
      <ImportWizard
        type={ImportType.KEYWORDS}
        onComplete={mockOnComplete}
        onCancel={mockOnCancel}
      />
    );

    const file = new File(['keyword,search_volume\nseo,1200'], 'keywords.csv', {
      type: 'text/csv',
    });

    const fileInput = screen.getByTestId('file-input');
    await userEvent.upload(fileInput, file);

    await waitFor(() => {
      expect(screen.getByText(/column mapping/i)).toBeInTheDocument();
    });
  });

  it('should suggest column mappings automatically', async () => {
    const mockSuggestMapping = vi.fn().mockResolvedValue({
      suggestedMapping: {
        keyword: 'keyword',
        search_volume: 'search_volume',
      },
      confidence: {
        keyword: 1.0,
        search_volume: 1.0,
      },
    });

    render(
      <ImportWizard
        type={ImportType.KEYWORDS}
        onComplete={mockOnComplete}
        onCancel={mockOnCancel}
        onSuggestMapping={mockSuggestMapping}
      />
    );

    const file = new File(['keyword,search_volume\nseo,1200'], 'keywords.csv', {
      type: 'text/csv',
    });

    const fileInput = screen.getByTestId('file-input');
    await userEvent.upload(fileInput, file);

    await waitFor(() => {
      expect(mockSuggestMapping).toHaveBeenCalled();
    });
  });

  it('should allow manual column mapping adjustments', async () => {
    render(
      <ImportWizard
        type={ImportType.KEYWORDS}
        onComplete={mockOnComplete}
        onCancel={mockOnCancel}
      />
    );

    const file = new File(['kw,vol\nseo,1200'], 'keywords.csv', {
      type: 'text/csv',
    });

    const fileInput = screen.getByTestId('file-input');
    await userEvent.upload(fileInput, file);

    await waitFor(() => {
      expect(screen.getByText(/column mapping/i)).toBeInTheDocument();
    });

    // Change mapping for 'kw' column
    const kwSelect = screen.getByLabelText(/map column.*kw/i);
    await userEvent.selectOptions(kwSelect, 'keyword');

    expect(kwSelect).toHaveValue('keyword');
  });

  it('should validate data before import', async () => {
    const mockValidate = vi.fn().mockResolvedValue({
      isValid: true,
      validRows: 1,
      invalidRows: 0,
      errors: [],
    });

    render(
      <ImportWizard
        type={ImportType.KEYWORDS}
        onComplete={mockOnComplete}
        onCancel={mockOnCancel}
        onValidate={mockValidate}
      />
    );

    const file = new File(['keyword,search_volume\nseo,1200'], 'keywords.csv', {
      type: 'text/csv',
    });

    const fileInput = screen.getByTestId('file-input');
    await userEvent.upload(fileInput, file);

    await waitFor(() => {
      const nextButton = screen.getByRole('button', { name: /next/i });
      fireEvent.click(nextButton);
    });

    await waitFor(() => {
      expect(mockValidate).toHaveBeenCalled();
    });
  });

  it('should show validation errors', async () => {
    const mockValidate = vi.fn().mockResolvedValue({
      isValid: false,
      validRows: 0,
      invalidRows: 1,
      errors: [
        {
          row: 1,
          field: 'search_volume',
          error: 'Required field is missing',
        },
      ],
    });

    render(
      <ImportWizard
        type={ImportType.KEYWORDS}
        onComplete={mockOnComplete}
        onCancel={mockOnCancel}
        onValidate={mockValidate}
      />
    );

    const file = new File(['keyword\nseo'], 'keywords.csv', {
      type: 'text/csv',
    });

    const fileInput = screen.getByTestId('file-input');
    await userEvent.upload(fileInput, file);

    const nextButton = screen.getByRole('button', { name: /next/i });
    await userEvent.click(nextButton);

    await waitFor(() => {
      expect(screen.getByText(/validation errors/i)).toBeInTheDocument();
      expect(screen.getByText(/required field is missing/i)).toBeInTheDocument();
    });
  });

  it('should start import after validation', async () => {
    const mockStartImport = vi.fn().mockResolvedValue({
      id: 'import-123',
      status: 'processing',
    });

    render(
      <ImportWizard
        type={ImportType.KEYWORDS}
        onComplete={mockOnComplete}
        onCancel={mockOnCancel}
        onStartImport={mockStartImport}
      />
    );

    const file = new File(['keyword,search_volume\nseo,1200'], 'keywords.csv', {
      type: 'text/csv',
    });

    const fileInput = screen.getByTestId('file-input');
    await userEvent.upload(fileInput, file);

    // Click through wizard steps
    const nextButton = screen.getByRole('button', { name: /next/i });
    await userEvent.click(nextButton);

    await waitFor(() => {
      const importButton = screen.getByRole('button', { name: /import/i });
      userEvent.click(importButton);
    });

    await waitFor(() => {
      expect(mockStartImport).toHaveBeenCalled();
    });
  });

  it('should show progress during import', async () => {
    const mockStartImport = vi.fn().mockResolvedValue({
      id: 'import-123',
      status: 'processing',
      progress: 50,
    });

    render(
      <ImportWizard
        type={ImportType.KEYWORDS}
        onComplete={mockOnComplete}
        onCancel={mockOnCancel}
        onStartImport={mockStartImport}
      />
    );

    // ... complete wizard flow ...

    await waitFor(() => {
      expect(screen.getByRole('progressbar')).toBeInTheDocument();
      expect(screen.getByText(/50%/)).toBeInTheDocument();
    });
  });

  it('should call onComplete when import finishes', async () => {
    const mockStartImport = vi.fn().mockResolvedValue({
      id: 'import-123',
      status: 'completed',
      successfulRows: 10,
      failedRows: 0,
    });

    render(
      <ImportWizard
        type={ImportType.KEYWORDS}
        onComplete={mockOnComplete}
        onCancel={mockOnCancel}
        onStartImport={mockStartImport}
      />
    );

    // ... complete wizard flow ...

    await waitFor(() => {
      expect(mockOnComplete).toHaveBeenCalledWith({
        id: 'import-123',
        status: 'completed',
        successfulRows: 10,
        failedRows: 0,
      });
    });
  });

  it('should call onCancel when cancel button clicked', async () => {
    render(
      <ImportWizard
        type={ImportType.KEYWORDS}
        onComplete={mockOnComplete}
        onCancel={mockOnCancel}
      />
    );

    const cancelButton = screen.getByRole('button', { name: /cancel/i });
    await userEvent.click(cancelButton);

    expect(mockOnCancel).toHaveBeenCalled();
  });

  it('should handle different import types', () => {
    const types = [
      ImportType.KEYWORDS,
      ImportType.BACKLINKS,
      ImportType.COMPETITORS,
      ImportType.CONTENT,
      ImportType.RANKINGS,
    ];

    types.forEach((type) => {
      const { unmount } = render(
        <ImportWizard
          type={type}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );

      expect(screen.getByText(new RegExp(type, 'i'))).toBeInTheDocument();
      unmount();
    });
  });

  it('should support multiple file formats', async () => {
    const formats = [
      { ext: 'csv', type: 'text/csv' },
      { ext: 'xlsx', type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
      { ext: 'json', type: 'application/json' },
    ];

    for (const format of formats) {
      const { unmount } = render(
        <ImportWizard
          type={ImportType.KEYWORDS}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );

      const file = new File(['data'], `file.${format.ext}`, {
        type: format.type,
      });

      const fileInput = screen.getByTestId('file-input');
      await userEvent.upload(fileInput, file);

      await waitFor(() => {
        expect(screen.getByText(new RegExp(format.ext, 'i'))).toBeInTheDocument();
      });

      unmount();
    }
  });
});
