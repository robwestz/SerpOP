import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, HttpStatus } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';

describe('SEI-X Integration Tests (e2e)', () => {
  let app: INestApplication;
  let authToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    // Login to get auth token
    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'test@example.com',
        password: 'password123',
      });

    authToken = loginResponse.body.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/v1/sei-x/extract', () => {
    it('should extract semantic keywords from text', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/sei-x/extract')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          text: 'SEO is the process of improving your website to increase visibility in search engines like Google.',
          transformer: 'seo',
          language: 'en',
          minConfidence: 0.5,
          maxKeywords: 10,
        })
        .expect(HttpStatus.OK);

      expect(response.body).toHaveProperty('keywords');
      expect(Array.isArray(response.body.keywords)).toBe(true);
      expect(response.body).toHaveProperty('metadata');
      expect(response.body.metadata).toHaveProperty('processingTime');
      expect(response.body.metadata).toHaveProperty('language', 'en');

      // Check keyword structure
      if (response.body.keywords.length > 0) {
        const keyword = response.body.keywords[0];
        expect(keyword).toHaveProperty('keyword');
        expect(keyword).toHaveProperty('confidence');
        expect(keyword.confidence).toBeGreaterThanOrEqual(0);
        expect(keyword.confidence).toBeLessThanOrEqual(1);
      }
    });

    it('should handle empty text gracefully', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/sei-x/extract')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          text: '',
          language: 'en',
        })
        .expect(HttpStatus.BAD_REQUEST);
    });

    it('should reject unauthenticated requests', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/sei-x/extract')
        .send({
          text: 'test content',
        })
        .expect(HttpStatus.UNAUTHORIZED);
    });
  });

  describe('POST /api/v1/sei-x/analyze/hybrid', () => {
    it('should perform hybrid multi-domain analysis', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/sei-x/analyze/hybrid')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          text: 'Our SEO strategy focuses on increasing organic traffic through content marketing and link building.',
          transformers: ['seo', 'marketing', 'content'],
          language: 'en',
        })
        .expect(HttpStatus.OK);

      expect(response.body).toHaveProperty('keywords');
      expect(Array.isArray(response.body.keywords)).toBe(true);
      expect(response.body).toHaveProperty('metadata');
    });

    it('should validate transformer array', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/sei-x/analyze/hybrid')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          text: 'test content',
          transformers: 'not-an-array',
        })
        .expect(HttpStatus.BAD_REQUEST);
    });
  });

  describe('POST /api/v1/sei-x/similarity', () => {
    it('should calculate semantic similarity between texts', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/sei-x/similarity')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          text1: 'best SEO tools for 2024',
          text2: 'top SEO software this year',
          language: 'en',
        })
        .expect(HttpStatus.OK);

      expect(response.body).toHaveProperty('score');
      expect(typeof response.body.score).toBe('number');
      expect(response.body.score).toBeGreaterThanOrEqual(0);
      expect(response.body.score).toBeLessThanOrEqual(1);
      expect(response.body).toHaveProperty('metadata');
    });

    it('should handle dissimilar texts', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/sei-x/similarity')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          text1: 'SEO optimization',
          text2: 'cooking recipes',
          language: 'en',
        })
        .expect(HttpStatus.OK);

      expect(response.body.score).toBeLessThan(0.5);
    });
  });

  describe('POST /api/v1/sei-x/similarity/batch', () => {
    it('should calculate batch similarity scores', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/sei-x/similarity/batch')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          query: 'SEO best practices',
          candidates: [
            'SEO tips and tricks',
            'search engine optimization guide',
            'link building strategies',
            'content marketing tips',
          ],
          threshold: 0.3,
          maxResults: 10,
        })
        .expect(HttpStatus.OK);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);

      response.body.forEach((result: any) => {
        expect(result).toHaveProperty('score');
        expect(result).toHaveProperty('text');
        expect(result.score).toBeGreaterThanOrEqual(0.3);
      });
    });

    it('should respect maxResults parameter', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/sei-x/similarity/batch')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          query: 'SEO',
          candidates: ['SEO tools', 'SEO guide', 'SEO tips', 'SEO software', 'SEO analytics'],
          maxResults: 3,
        })
        .expect(HttpStatus.OK);

      expect(response.body.length).toBeLessThanOrEqual(3);
    });
  });

  describe('GET /api/v1/sei-x/transformers', () => {
    it('should return list of available transformers', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/sei-x/transformers')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(HttpStatus.OK);

      expect(response.body).toHaveProperty('transformers');
      expect(Array.isArray(response.body.transformers)).toBe(true);
      expect(response.body.transformers.length).toBeGreaterThan(0);
      expect(response.body.transformers).toContain('seo');
    });
  });

  describe('GET /api/v1/sei-x/health', () => {
    it('should return SEI-X service health status', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/sei-x/health')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(HttpStatus.OK);

      expect(response.body).toHaveProperty('status');
      expect(['healthy', 'unhealthy']).toContain(response.body.status);
    });
  });
});
