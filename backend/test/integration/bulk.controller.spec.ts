import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
import { ImportType } from '../../src/modules/bulk/entities/import-history.entity';

describe('BulkController (Integration)', () => {
  let app: INestApplication;
  let authToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    // Get auth token for testing
    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'test@example.com',
        password: 'password123',
      });

    authToken = loginResponse.body.access_token;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /bulk/mapping/suggest', () => {
    it('should suggest column mapping', () => {
      return request(app.getHttpServer())
        .post('/bulk/mapping/suggest')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          type: ImportType.KEYWORDS,
          columns: ['keyword', 'search_volume', 'difficulty'],
          useLevenshtein: true,
        })
        .expect(200)
        .expect((res) => {
          expect(res.body.suggestedMapping).toBeDefined();
          expect(res.body.confidence).toBeDefined();
          expect(res.body.requiredFields).toContain('keyword');
          expect(res.body.requiredFields).toContain('search_volume');
        });
    });

    it('should return 401 without auth token', () => {
      return request(app.getHttpServer())
        .post('/bulk/mapping/suggest')
        .send({
          type: ImportType.KEYWORDS,
          columns: ['keyword'],
        })
        .expect(401);
    });
  });

  describe('POST /bulk/validate', () => {
    it('should validate import data successfully', () => {
      return request(app.getHttpServer())
        .post('/bulk/validate')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          type: ImportType.KEYWORDS,
          data: [
            { keyword: 'seo tips', search_volume: 1200 },
            { keyword: 'link building', search_volume: 800 },
          ],
          columnMapping: {
            keyword: 'keyword',
            search_volume: 'search_volume',
          },
        })
        .expect(200)
        .expect((res) => {
          expect(res.body.isValid).toBe(true);
          expect(res.body.validRows).toBe(2);
          expect(res.body.invalidRows).toBe(0);
        });
    });

    it('should detect validation errors', () => {
      return request(app.getHttpServer())
        .post('/bulk/validate')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          type: ImportType.KEYWORDS,
          data: [
            { keyword: 'seo tips' }, // missing search_volume
            { search_volume: 800 }, // missing keyword
          ],
          columnMapping: {
            keyword: 'keyword',
            search_volume: 'search_volume',
          },
        })
        .expect(200)
        .expect((res) => {
          expect(res.body.isValid).toBe(false);
          expect(res.body.errors.length).toBeGreaterThan(0);
        });
    });
  });

  describe('POST /bulk/import', () => {
    it('should create import record', () => {
      return request(app.getHttpServer())
        .post('/bulk/import')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', Buffer.from('keyword,search_volume\nseo,1200'), 'keywords.csv')
        .field('type', ImportType.KEYWORDS)
        .field('fileName', 'keywords.csv')
        .field('fileSize', '100')
        .field('originalFormat', 'csv')
        .expect(201)
        .expect((res) => {
          expect(res.body.id).toBeDefined();
          expect(res.body.type).toBe(ImportType.KEYWORDS);
          expect(res.body.status).toBe('pending');
        });
    });

    it('should return 400 without file', () => {
      return request(app.getHttpServer())
        .post('/bulk/import')
        .set('Authorization', `Bearer ${authToken}`)
        .field('type', ImportType.KEYWORDS)
        .expect(400);
    });
  });

  describe('GET /bulk/import/:id', () => {
    let importId: string;

    beforeAll(async () => {
      // Create an import first
      const response = await request(app.getHttpServer())
        .post('/bulk/import')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', Buffer.from('keyword,search_volume\nseo,1200'), 'keywords.csv')
        .field('type', ImportType.KEYWORDS)
        .field('fileName', 'keywords.csv')
        .field('fileSize', '100')
        .field('originalFormat', 'csv');

      importId = response.body.id;
    });

    it('should get import status', () => {
      return request(app.getHttpServer())
        .get(`/bulk/import/${importId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.id).toBe(importId);
          expect(res.body.type).toBe(ImportType.KEYWORDS);
        });
    });

    it('should return 404 for non-existent import', () => {
      return request(app.getHttpServer())
        .get('/bulk/import/non-existent-id')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });
  });

  describe('GET /bulk/history', () => {
    it('should get import history with pagination', () => {
      return request(app.getHttpServer())
        .get('/bulk/history')
        .query({ page: 1, pageSize: 10 })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.imports).toBeDefined();
          expect(res.body.total).toBeDefined();
          expect(res.body.page).toBe(1);
          expect(res.body.pageSize).toBe(10);
          expect(res.body.stats).toBeDefined();
        });
    });

    it('should include stats in history response', () => {
      return request(app.getHttpServer())
        .get('/bulk/history')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.stats.totalImports).toBeDefined();
          expect(res.body.stats.successfulImports).toBeDefined();
          expect(res.body.stats.failedImports).toBeDefined();
          expect(res.body.stats.importsByType).toBeDefined();
        });
    });
  });

  describe('POST /bulk/rollback/:id', () => {
    it('should rollback completed import', async () => {
      // Create and complete an import first
      const createResponse = await request(app.getHttpServer())
        .post('/bulk/import')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', Buffer.from('keyword,search_volume\nseo,1200'), 'keywords.csv')
        .field('type', ImportType.KEYWORDS)
        .field('fileName', 'keywords.csv')
        .field('fileSize', '100')
        .field('originalFormat', 'csv');

      const importId = createResponse.body.id;

      // Rollback
      return request(app.getHttpServer())
        .post(`/bulk/rollback/${importId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.fileName).toContain('ROLLBACK_');
        });
    });
  });

  describe('DELETE /bulk/import/:id', () => {
    it('should delete import record', async () => {
      // Create an import first
      const createResponse = await request(app.getHttpServer())
        .post('/bulk/import')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', Buffer.from('keyword,search_volume\nseo,1200'), 'keywords.csv')
        .field('type', ImportType.KEYWORDS)
        .field('fileName', 'keywords.csv')
        .field('fileSize', '100')
        .field('originalFormat', 'csv');

      const importId = createResponse.body.id;

      // Delete
      await request(app.getHttpServer())
        .delete(`/bulk/import/${importId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(204);

      // Verify deletion
      await request(app.getHttpServer())
        .get(`/bulk/import/${importId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });
  });
});
