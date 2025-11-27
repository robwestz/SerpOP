import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
import { ImportType } from '../../src/modules/bulk/entities/import-history.entity';

/**
 * E2E Test: Complete Import Flow
 *
 * Tests the entire user journey from file upload to import completion:
 * 1. Upload file
 * 2. Get column mapping suggestions
 * 3. Validate data
 * 4. Start import
 * 5. Monitor progress
 * 6. View results
 * 7. Rollback if needed
 */
describe('Complete Import Flow (E2E)', () => {
  let app: INestApplication;
  let authToken: string;
  let userId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    // Register and login user
    const registerResponse = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'e2e-test@example.com',
        password: 'SecurePass123!',
        firstName: 'E2E',
        lastName: 'Tester',
      });

    userId = registerResponse.body.id;

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'e2e-test@example.com',
        password: 'SecurePass123!',
      });

    authToken = loginResponse.body.access_token;
  });

  afterAll(async () => {
    await app.close();
  });

  it('should complete full keyword import flow', async () => {
    // Step 1: Get column mapping suggestions
    const mappingResponse = await request(app.getHttpServer())
      .post('/bulk/mapping/suggest')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        type: ImportType.KEYWORDS,
        columns: ['keyword', 'search vol', 'difficulty', 'cpc'],
        useLevenshtein: true,
      })
      .expect(200);

    expect(mappingResponse.body.suggestedMapping).toBeDefined();
    expect(mappingResponse.body.confidence).toBeDefined();

    // Step 2: Validate data before import
    const mockData = [
      { keyword: 'seo strategy', 'search vol': 1200, difficulty: 45, cpc: 2.5 },
      { keyword: 'link building', 'search vol': 800, difficulty: 52, cpc: 3.0 },
      { keyword: 'content marketing', 'search vol': 2500, difficulty: 38, cpc: 1.8 },
    ];

    const validationResponse = await request(app.getHttpServer())
      .post('/bulk/validate')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        type: ImportType.KEYWORDS,
        data: mockData,
        columnMapping: mappingResponse.body.suggestedMapping,
      })
      .expect(200);

    expect(validationResponse.body.isValid).toBe(true);
    expect(validationResponse.body.validRows).toBe(3);

    // Step 3: Start import
    const csvContent = `keyword,search vol,difficulty,cpc
seo strategy,1200,45,2.5
link building,800,52,3.0
content marketing,2500,38,1.8`;

    const importResponse = await request(app.getHttpServer())
      .post('/bulk/import')
      .set('Authorization', `Bearer ${authToken}`)
      .attach('file', Buffer.from(csvContent), 'keywords.csv')
      .field('type', ImportType.KEYWORDS)
      .field('fileName', 'keywords.csv')
      .field('fileSize', csvContent.length.toString())
      .field('originalFormat', 'csv')
      .field('columnMapping', JSON.stringify(mappingResponse.body.suggestedMapping))
      .expect(201);

    const importId = importResponse.body.id;
    expect(importId).toBeDefined();
    expect(importResponse.body.status).toBe('pending');

    // Step 4: Monitor import progress
    await new Promise((resolve) => setTimeout(resolve, 1000)); // Wait for processing

    const statusResponse = await request(app.getHttpServer())
      .get(`/bulk/import/${importId}`)
      .set('Authorization', `Bearer ${authToken}`)
      .expect(200);

    expect(statusResponse.body.id).toBe(importId);
    expect(['pending', 'processing', 'completed']).toContain(statusResponse.body.status);

    // Step 5: View import history
    const historyResponse = await request(app.getHttpServer())
      .get('/bulk/history')
      .set('Authorization', `Bearer ${authToken}`)
      .expect(200);

    expect(historyResponse.body.imports.length).toBeGreaterThan(0);
    expect(historyResponse.body.stats.totalImports).toBeGreaterThan(0);

    // Step 6: Verify the import appears in history
    const importInHistory = historyResponse.body.imports.find(
      (imp: any) => imp.id === importId,
    );
    expect(importInHistory).toBeDefined();

    // Step 7: Test rollback (optional)
    if (importResponse.body.status === 'completed') {
      const rollbackResponse = await request(app.getHttpServer())
        .post(`/bulk/rollback/${importId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(rollbackResponse.body.fileName).toContain('ROLLBACK_');
    }
  });

  it('should handle import with validation errors gracefully', async () => {
    // Import with invalid data
    const invalidData = [
      { keyword: '', 'search vol': 'not-a-number' }, // Missing keyword, invalid volume
      { keyword: 'valid keyword', 'search vol': 1000 }, // Valid row
    ];

    const validationResponse = await request(app.getHttpServer())
      .post('/bulk/validate')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        type: ImportType.KEYWORDS,
        data: invalidData,
        columnMapping: {
          keyword: 'keyword',
          'search vol': 'search_volume',
        },
      })
      .expect(200);

    expect(validationResponse.body.isValid).toBe(false);
    expect(validationResponse.body.errors.length).toBeGreaterThan(0);
    expect(validationResponse.body.summary.recommendations).toBeDefined();
  });

  it('should prevent unauthorized access to imports', async () => {
    // Try to access without token
    await request(app.getHttpServer())
      .get('/bulk/history')
      .expect(401);

    // Try to access with invalid token
    await request(app.getHttpServer())
      .get('/bulk/history')
      .set('Authorization', 'Bearer invalid-token')
      .expect(401);
  });

  it('should handle large file imports efficiently', async () => {
    // Generate large CSV (1000 rows)
    let csvContent = 'keyword,search_volume,difficulty\n';
    for (let i = 0; i < 1000; i++) {
      csvContent += `keyword-${i},${Math.floor(Math.random() * 10000)},${Math.floor(Math.random() * 100)}\n`;
    }

    const startTime = Date.now();

    const importResponse = await request(app.getHttpServer())
      .post('/bulk/import')
      .set('Authorization', `Bearer ${authToken}`)
      .attach('file', Buffer.from(csvContent), 'large-keywords.csv')
      .field('type', ImportType.KEYWORDS)
      .field('fileName', 'large-keywords.csv')
      .field('fileSize', csvContent.length.toString())
      .field('originalFormat', 'csv')
      .expect(201);

    const endTime = Date.now();
    const processingTime = endTime - startTime;

    expect(importResponse.body.totalRows).toBe(1000);
    expect(processingTime).toBeLessThan(30000); // Should complete in < 30 seconds
  });
});
