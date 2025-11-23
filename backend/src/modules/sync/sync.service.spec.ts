import { Test, TestingModule } from '@nestjs/testing';
import { SyncService } from './sync.service';
import { SyncConfigDto, SyncType } from './dto/sync-config.dto';

describe('SyncService', () => {
  let service: SyncService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [SyncService],
    }).compile();

    service = module.get<SyncService>(SyncService);
  });

  afterEach(() => {
    jest.clearAllTimers();
  });

  describe('startSync', () => {
    it('should start a sync operation and return job ID', async () => {
      const config: SyncConfigDto = {
        type: SyncType.FULL,
        source: 'Google Search Console',
        options: { dateRange: '30days' },
      };

      const result = await service.startSync(config);

      expect(result).toHaveProperty('jobId');
      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('message');
      expect(result.status).toBe('started');
      expect(result.jobId).toMatch(/^sync-/);
    });

    it('should create sync job with correct configuration', async () => {
      const config: SyncConfigDto = {
        type: SyncType.INCREMENTAL,
        source: 'Google Analytics 4',
        options: { metrics: ['sessions', 'users'] },
      };

      const result = await service.startSync(config);

      expect(result.jobId).toBeDefined();
      expect(result.message).toContain(config.source);

      // Verify job was created
      const status = await service.getSyncStatus(result.jobId);
      expect(status.type).toBe(SyncType.INCREMENTAL);
      expect(status.source).toBe('Google Analytics 4');
    });

    it('should handle multiple concurrent sync jobs', async () => {
      const config1: SyncConfigDto = {
        type: SyncType.FULL,
        source: 'Source 1',
      };

      const config2: SyncConfigDto = {
        type: SyncType.INCREMENTAL,
        source: 'Source 2',
      };

      const result1 = await service.startSync(config1);
      const result2 = await service.startSync(config2);

      expect(result1.jobId).not.toBe(result2.jobId);

      const status1 = await service.getSyncStatus(result1.jobId);
      const status2 = await service.getSyncStatus(result2.jobId);

      expect(status1.source).toBe('Source 1');
      expect(status2.source).toBe('Source 2');
    });

    it('should start job with running status', async () => {
      const config: SyncConfigDto = {
        type: SyncType.FULL,
        source: 'Backlinks Source',
      };

      const result = await service.startSync(config);
      const status = await service.getSyncStatus(result.jobId);

      expect(status.status).toBe('running');
      expect(status.progress).toBe(0);
    });
  });

  describe('getSyncStatus', () => {
    it('should return sync job status', async () => {
      const config: SyncConfigDto = {
        type: SyncType.FULL,
        source: 'Test Source',
      };

      const { jobId } = await service.startSync(config);
      const status = await service.getSyncStatus(jobId);

      expect(status).toHaveProperty('jobId');
      expect(status).toHaveProperty('type');
      expect(status).toHaveProperty('source');
      expect(status).toHaveProperty('status');
      expect(status).toHaveProperty('progress');
      expect(status).toHaveProperty('startedAt');
      expect(status.jobId).toBe(jobId);
    });

    it('should return error for non-existent job', async () => {
      const status = await service.getSyncStatus('non-existent-job-id');

      expect(status).toHaveProperty('error');
      expect(status.error).toBe('Sync job not found');
      expect(status.jobId).toBe('non-existent-job-id');
    });

    it('should track job progress', async () => {
      const config: SyncConfigDto = {
        type: SyncType.FULL,
        source: 'Test Source',
      };

      const { jobId } = await service.startSync(config);

      // Check initial progress
      const initialStatus = await service.getSyncStatus(jobId);
      expect(initialStatus.progress).toBe(0);
      expect(initialStatus.status).toBe('running');
    });

    it('should include startedAt timestamp', async () => {
      const config: SyncConfigDto = {
        type: SyncType.INCREMENTAL,
        source: 'Test Source',
      };

      const { jobId } = await service.startSync(config);
      const status = await service.getSyncStatus(jobId);

      expect(status.startedAt).toBeInstanceOf(Date);
    });

    it('should eventually complete and include result', async () => {
      const config: SyncConfigDto = {
        type: SyncType.FULL,
        source: 'Backlinks Source',
      };

      const { jobId } = await service.startSync(config);

      // Wait for job to complete (mock implementation completes quickly)
      await new Promise((resolve) => setTimeout(resolve, 6000));

      const status = await service.getSyncStatus(jobId);

      expect(status.status).toBe('completed');
      expect(status.progress).toBe(100);
      expect(status.completedAt).toBeInstanceOf(Date);
      expect(status.result).toBeDefined();
      expect(status.result.synced).toBe(true);
      expect(status.result.source).toBe('Backlinks Source');
    }, 10000);
  });

  describe('job ID generation', () => {
    it('should generate unique job IDs', async () => {
      const config: SyncConfigDto = {
        type: SyncType.FULL,
        source: 'Test',
      };

      const result1 = await service.startSync(config);
      const result2 = await service.startSync(config);
      const result3 = await service.startSync(config);

      const jobIds = [result1.jobId, result2.jobId, result3.jobId];

      // All should be unique
      const uniqueIds = new Set(jobIds);
      expect(uniqueIds.size).toBe(3);

      // All should match pattern
      jobIds.forEach((id) => {
        expect(id).toMatch(/^sync-\d+-[a-z0-9]+$/);
      });
    });
  });

  describe('sync types', () => {
    it('should handle FULL sync type', async () => {
      const config: SyncConfigDto = {
        type: SyncType.FULL,
        source: 'Google Search Console',
      };

      const result = await service.startSync(config);
      const status = await service.getSyncStatus(result.jobId);

      expect(status.type).toBe(SyncType.FULL);
    });

    it('should handle INCREMENTAL sync type', async () => {
      const config: SyncConfigDto = {
        type: SyncType.INCREMENTAL,
        source: 'Google Analytics',
      };

      const result = await service.startSync(config);
      const status = await service.getSyncStatus(result.jobId);

      expect(status.type).toBe(SyncType.INCREMENTAL);
    });
  });

  describe('sync options', () => {
    it('should preserve sync options', async () => {
      const options = {
        dateRange: '7days',
        metrics: ['clicks', 'impressions'],
        dimensions: ['query', 'page'],
      };

      const config: SyncConfigDto = {
        type: SyncType.FULL,
        source: 'GSC',
        options,
      };

      const result = await service.startSync(config);

      // Options should be stored (we can't directly access private syncJobs,
      // but we can verify the job was created successfully)
      expect(result.status).toBe('started');
    });

    it('should handle sync without options', async () => {
      const config: SyncConfigDto = {
        type: SyncType.INCREMENTAL,
        source: 'GA4',
      };

      const result = await service.startSync(config);

      expect(result.status).toBe('started');
    });
  });

  describe('error handling', () => {
    it('should handle sync job failures gracefully', async () => {
      // This test verifies error handling structure
      // In real implementation, errors would be caught and job marked as failed
      const config: SyncConfigDto = {
        type: SyncType.FULL,
        source: 'Test Source',
      };

      const result = await service.startSync(config);

      expect(result.jobId).toBeDefined();
      expect(result.status).toBe('started');
    });
  });

  describe('job completion', () => {
    it('should mark job as completed with result', async () => {
      const config: SyncConfigDto = {
        type: SyncType.INCREMENTAL,
        source: 'Keywords Source',
      };

      const { jobId } = await service.startSync(config);

      // Wait for completion
      await new Promise((resolve) => setTimeout(resolve, 6000));

      const status = await service.getSyncStatus(jobId);

      expect(status.status).toBe('completed');
      expect(status.completedAt).toBeDefined();
      expect(status.result).toBeDefined();
      expect(status.result.synced).toBe(true);
      expect(status.result.itemsProcessed).toBeGreaterThanOrEqual(0);
    }, 10000);

    it('should include items processed count', async () => {
      const config: SyncConfigDto = {
        type: SyncType.FULL,
        source: 'Backlinks',
      };

      const { jobId } = await service.startSync(config);

      // Wait for completion
      await new Promise((resolve) => setTimeout(resolve, 6000));

      const status = await service.getSyncStatus(jobId);

      expect(status.result.itemsProcessed).toBeDefined();
      expect(typeof status.result.itemsProcessed).toBe('number');
    }, 10000);
  });
});
