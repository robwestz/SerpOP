import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BulkService } from '../../src/modules/bulk/services/bulk.service';
import { ImportHistory, ImportStatus, ImportType } from '../../src/modules/bulk/entities/import-history.entity';

describe('BulkService', () => {
  let service: BulkService;
  let repository: Repository<ImportHistory>;

  const mockRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    findAndCount: jest.fn(),
    find: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BulkService,
        {
          provide: getRepositoryToken(ImportHistory),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<BulkService>(BulkService);
    repository = module.get<Repository<ImportHistory>>(
      getRepositoryToken(ImportHistory),
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('suggestColumnMapping', () => {
    it('should suggest correct mapping with exact match', async () => {
      const result = await service.suggestColumnMapping({
        type: ImportType.KEYWORDS,
        columns: ['keyword', 'search_volume', 'difficulty'],
        useLevenshtein: false,
      });

      expect(result.suggestedMapping).toHaveProperty('keyword', 'keyword');
      expect(result.suggestedMapping).toHaveProperty('search_volume', 'search_volume');
      expect(result.confidence.keyword).toBe(1);
    });

    it('should suggest mapping with fuzzy matching (Levenshtein)', async () => {
      const result = await service.suggestColumnMapping({
        type: ImportType.KEYWORDS,
        columns: ['keywrd', 'search vol', 'diff'],
        useLevenshtein: true,
      });

      // Should suggest 'keyword' for 'keywrd' (1 char difference)
      expect(result.suggestedMapping).toHaveProperty('keywrd');
      expect(result.confidence.keywrd).toBeGreaterThan(0.6);
    });

    it('should identify unmapped columns', async () => {
      const result = await service.suggestColumnMapping({
        type: ImportType.KEYWORDS,
        columns: ['completely_different_column', 'another_unknown'],
        useLevenshtein: true,
      });

      expect(result.unmappedColumns.length).toBeGreaterThan(0);
    });

    it('should return required and optional fields', async () => {
      const result = await service.suggestColumnMapping({
        type: ImportType.KEYWORDS,
        columns: ['keyword'],
        useLevenshtein: false,
      });

      expect(result.requiredFields).toContain('keyword');
      expect(result.requiredFields).toContain('search_volume');
      expect(result.optionalFields).toContain('difficulty');
    });

    it('should generate sample data for preview', async () => {
      const result = await service.suggestColumnMapping({
        type: ImportType.KEYWORDS,
        columns: ['keyword', 'search_volume'],
        useLevenshtein: false,
      });

      expect(result.examples).toHaveProperty('keyword');
      expect(result.examples).toHaveProperty('search_volume');
    });
  });

  describe('validateImport', () => {
    it('should validate all rows successfully', async () => {
      const result = await service.validateImport({
        type: ImportType.KEYWORDS,
        data: [
          { keyword: 'seo tips', search_volume: 1200 },
          { keyword: 'link building', search_volume: 800 },
        ],
        columnMapping: {
          keyword: 'keyword',
          search_volume: 'search_volume',
        },
      });

      expect(result.isValid).toBe(true);
      expect(result.validRows).toBe(2);
      expect(result.invalidRows).toBe(0);
      expect(result.errors).toHaveLength(0);
    });

    it('should detect missing required fields', async () => {
      const result = await service.validateImport({
        type: ImportType.KEYWORDS,
        data: [
          { keyword: 'seo tips' }, // missing search_volume
          { search_volume: 800 }, // missing keyword
        ],
        columnMapping: {
          keyword: 'keyword',
          search_volume: 'search_volume',
        },
      });

      expect(result.isValid).toBe(false);
      expect(result.invalidRows).toBe(2);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors.some((e) => e.field === 'keyword')).toBe(true);
      expect(result.errors.some((e) => e.field === 'search_volume')).toBe(true);
    });

    it('should detect invalid data types', async () => {
      const result = await service.validateImport({
        type: ImportType.KEYWORDS,
        data: [
          { keyword: 'seo tips', search_volume: 'not-a-number' },
        ],
        columnMapping: {
          keyword: 'keyword',
          search_volume: 'search_volume',
        },
      });

      expect(result.invalidRows).toBe(1);
      expect(result.errors.some((e) => e.error.includes('must be a number'))).toBe(true);
    });

    it('should provide recommendations based on validation results', async () => {
      const result = await service.validateImport({
        type: ImportType.KEYWORDS,
        data: [
          { keyword: 'valid', search_volume: 100 },
          { keyword: 'valid', search_volume: 200 },
        ],
        columnMapping: {
          keyword: 'keyword',
          search_volume: 'search_volume',
        },
      });

      expect(result.summary.recommendations).toBeDefined();
      expect(result.summary.recommendations.length).toBeGreaterThan(0);
    });
  });

  describe('createImport', () => {
    it('should create import record successfully', async () => {
      const mockImport = {
        id: 'import-123',
        type: ImportType.KEYWORDS,
        status: ImportStatus.PENDING,
        fileName: 'keywords.csv',
        totalRows: 100,
        processedRows: 0,
        successfulRows: 0,
        failedRows: 0,
        progress: 0,
        createdAt: new Date(),
      };

      mockRepository.create.mockReturnValue(mockImport);
      mockRepository.save.mockResolvedValue(mockImport);

      const result = await service.createImport(
        {
          type: ImportType.KEYWORDS,
          fileName: 'keywords.csv',
          fileSize: 1024,
          originalFormat: 'csv',
        },
        'user-123',
        100,
      );

      expect(result.id).toBe('import-123');
      expect(result.status).toBe(ImportStatus.PENDING);
      expect(mockRepository.create).toHaveBeenCalled();
      expect(mockRepository.save).toHaveBeenCalled();
    });
  });

  describe('updateImportProgress', () => {
    it('should update progress correctly', async () => {
      const mockImport = {
        id: 'import-123',
        totalRows: 100,
        errors: [],
      };

      mockRepository.findOne.mockResolvedValue(mockImport);

      await service.updateImportProgress('import-123', 50, 48, 2);

      expect(mockRepository.update).toHaveBeenCalledWith('import-123', {
        processedRows: 50,
        successfulRows: 48,
        failedRows: 2,
        progress: 50,
        errors: [],
        status: ImportStatus.PROCESSING,
      });
    });

    it('should mark as completed when all rows processed', async () => {
      const mockImport = {
        id: 'import-123',
        totalRows: 100,
        errors: [],
      };

      mockRepository.findOne.mockResolvedValue(mockImport);

      await service.updateImportProgress('import-123', 100, 95, 5);

      expect(mockRepository.update).toHaveBeenCalledWith('import-123', {
        processedRows: 100,
        successfulRows: 95,
        failedRows: 5,
        progress: 100,
        errors: [],
        status: ImportStatus.COMPLETED,
      });
    });
  });

  describe('getImportHistory', () => {
    it('should return paginated history with stats', async () => {
      const mockImports = [
        {
          id: 'import-1',
          type: ImportType.KEYWORDS,
          status: ImportStatus.COMPLETED,
          successfulRows: 100,
          processingTimeMs: 5000,
        },
        {
          id: 'import-2',
          type: ImportType.BACKLINKS,
          status: ImportStatus.FAILED,
          successfulRows: 0,
          processingTimeMs: 2000,
        },
      ];

      mockRepository.findAndCount.mockResolvedValue([mockImports, 2]);
      mockRepository.find.mockResolvedValue(mockImports);

      const result = await service.getImportHistory('user-123', 1, 10);

      expect(result.imports).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.stats.totalImports).toBe(2);
      expect(result.stats.successfulImports).toBe(1);
      expect(result.stats.failedImports).toBe(1);
    });
  });

  describe('rollbackImport', () => {
    it('should create rollback record for completed import', async () => {
      const mockOriginalImport = {
        id: 'import-123',
        type: ImportType.KEYWORDS,
        status: ImportStatus.COMPLETED,
        fileName: 'keywords.csv',
        successfulRows: 100,
        originalFormat: 'csv',
        metadata: {},
      };

      const mockRollback = {
        ...mockOriginalImport,
        id: 'rollback-123',
        fileName: 'ROLLBACK_keywords.csv',
        rollbackId: 'import-123',
      };

      mockRepository.findOne.mockResolvedValue(mockOriginalImport);
      mockRepository.create.mockReturnValue(mockRollback);
      mockRepository.save.mockResolvedValue(mockRollback);

      const result = await service.rollbackImport(
        { importId: 'import-123' },
        'user-123',
      );

      expect(result.fileName).toContain('ROLLBACK_');
      expect(mockRepository.save).toHaveBeenCalled();
    });

    it('should throw error for non-completed import', async () => {
      const mockImport = {
        id: 'import-123',
        status: ImportStatus.PROCESSING,
      };

      mockRepository.findOne.mockResolvedValue(mockImport);

      await expect(
        service.rollbackImport({ importId: 'import-123' }, 'user-123'),
      ).rejects.toThrow('Can only rollback completed imports');
    });
  });
});
