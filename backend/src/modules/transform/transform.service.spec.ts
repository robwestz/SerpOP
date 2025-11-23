import { Test, TestingModule } from '@nestjs/testing';
import { TransformService } from './transform.service';
import { TransformDataDto, TransformType } from './dto/transform-data.dto';

describe('TransformService', () => {
  let service: TransformService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [TransformService],
    }).compile();

    service = module.get<TransformService>(TransformService);
  });

  describe('transformData', () => {
    it('should transform data and return result', async () => {
      const dto: TransformDataDto = {
        sourceId: 'source-123',
        type: TransformType.NORMALIZE,
        data: { name: 'Test', value: 42 },
      };

      const result = await service.transformData(dto);

      expect(result).toHaveProperty('sourceId');
      expect(result).toHaveProperty('type');
      expect(result).toHaveProperty('transformedAt');
      expect(result).toHaveProperty('result');
      expect(result).toHaveProperty('recordsProcessed');
      expect(result.sourceId).toBe('source-123');
      expect(result.type).toBe(TransformType.NORMALIZE);
    });

    it('should include timestamp', async () => {
      const dto: TransformDataDto = {
        sourceId: 'source-456',
        type: TransformType.NORMALIZE,
        data: { test: 'data' },
      };

      const result = await service.transformData(dto);

      expect(result.transformedAt).toBeInstanceOf(Date);
    });

    it('should count records processed', async () => {
      const dto: TransformDataDto = {
        sourceId: 'source-789',
        type: TransformType.NORMALIZE,
        data: [{ id: 1 }, { id: 2 }, { id: 3 }],
      };

      const result = await service.transformData(dto);

      expect(result.recordsProcessed).toBe(3);
    });
  });

  describe('NORMALIZE transformation', () => {
    it('should normalize single object', async () => {
      const dto: TransformDataDto = {
        sourceId: 'test',
        type: TransformType.NORMALIZE,
        data: { name: 'John', age: 30, city: 'NYC' },
      };

      const result = await service.transformData(dto);

      expect(result.result).toHaveProperty('name');
      expect(result.result).toHaveProperty('age');
      expect(result.result).toHaveProperty('city');
    });

    it('should normalize array of objects', async () => {
      const dto: TransformDataDto = {
        sourceId: 'test',
        type: TransformType.NORMALIZE,
        data: [
          { name: 'John', age: 30 },
          { name: 'Jane', age: 25 },
        ],
      };

      const result = await service.transformData(dto);

      expect(Array.isArray(result.result)).toBe(true);
      expect(result.result).toHaveLength(2);
    });

    it('should apply lowercase format option', async () => {
      const dto: TransformDataDto = {
        sourceId: 'test',
        type: TransformType.NORMALIZE,
        data: { name: 'JOHN DOE', city: 'NEW YORK' },
        options: { format: 'lowercase' },
      };

      const result = await service.transformData(dto);

      expect(result.result.name).toBe('john doe');
      expect(result.result.city).toBe('new york');
    });

    it('should apply uppercase format option', async () => {
      const dto: TransformDataDto = {
        sourceId: 'test',
        type: TransformType.NORMALIZE,
        data: { name: 'john doe', city: 'new york' },
        options: { format: 'uppercase' },
      };

      const result = await service.transformData(dto);

      expect(result.result.name).toBe('JOHN DOE');
      expect(result.result.city).toBe('NEW YORK');
    });

    it('should normalize only specified fields', async () => {
      const dto: TransformDataDto = {
        sourceId: 'test',
        type: TransformType.NORMALIZE,
        data: { name: 'John', age: 30, email: 'john@example.com' },
        options: { fields: ['name', 'email'] },
      };

      const result = await service.transformData(dto);

      expect(result.result).toHaveProperty('name');
      expect(result.result).toHaveProperty('email');
      expect(result.result).not.toHaveProperty('age');
    });
  });

  describe('AGGREGATE transformation', () => {
    it('should aggregate array data', async () => {
      const dto: TransformDataDto = {
        sourceId: 'test',
        type: TransformType.AGGREGATE,
        data: [{ id: 1 }, { id: 2 }, { id: 3 }],
      };

      const result = await service.transformData(dto);

      expect(result.result).toHaveProperty('count');
      expect(result.result).toHaveProperty('items');
      expect(result.result.count).toBe(3);
      expect(result.result.items).toHaveLength(3);
    });

    it('should aggregate single object', async () => {
      const dto: TransformDataDto = {
        sourceId: 'test',
        type: TransformType.AGGREGATE,
        data: { id: 1, value: 'test' },
      };

      const result = await service.transformData(dto);

      expect(result.result.count).toBe(1);
      expect(result.result.items).toHaveLength(1);
    });

    it('should include aggregatedAt timestamp', async () => {
      const dto: TransformDataDto = {
        sourceId: 'test',
        type: TransformType.AGGREGATE,
        data: [{ id: 1 }],
      };

      const result = await service.transformData(dto);

      expect(result.result).toHaveProperty('aggregatedAt');
      expect(result.result.aggregatedAt).toBeInstanceOf(Date);
    });
  });

  describe('FILTER transformation', () => {
    it('should filter array by criteria', async () => {
      const dto: TransformDataDto = {
        sourceId: 'test',
        type: TransformType.FILTER,
        data: [
          { status: 'active', id: 1 },
          { status: 'inactive', id: 2 },
          { status: 'active', id: 3 },
        ],
        options: { filter: { status: 'active' } },
      };

      const result = await service.transformData(dto);

      expect(result.result).toHaveLength(2);
      expect(result.result.every((item: any) => item.status === 'active')).toBe(true);
    });

    it('should filter by multiple criteria', async () => {
      const dto: TransformDataDto = {
        sourceId: 'test',
        type: TransformType.FILTER,
        data: [
          { status: 'active', type: 'A' },
          { status: 'active', type: 'B' },
          { status: 'inactive', type: 'A' },
        ],
        options: { filter: { status: 'active', type: 'A' } },
      };

      const result = await service.transformData(dto);

      expect(result.result).toHaveLength(1);
      expect(result.result[0]).toEqual({ status: 'active', type: 'A' });
    });

    it('should return original data if no filter specified', async () => {
      const data = [{ id: 1 }, { id: 2 }];
      const dto: TransformDataDto = {
        sourceId: 'test',
        type: TransformType.FILTER,
        data,
      };

      const result = await service.transformData(dto);

      expect(result.result).toEqual(data);
    });

    it('should handle non-array data', async () => {
      const data = { id: 1, name: 'Test' };
      const dto: TransformDataDto = {
        sourceId: 'test',
        type: TransformType.FILTER,
        data,
      };

      const result = await service.transformData(dto);

      expect(result.result).toEqual(data);
    });
  });

  describe('MAP transformation', () => {
    it('should map fields in single object', async () => {
      const dto: TransformDataDto = {
        sourceId: 'test',
        type: TransformType.MAP,
        data: { oldName: 'John', oldAge: 30 },
        options: {
          mapping: {
            name: 'oldName',
            age: 'oldAge',
          },
        },
      };

      const result = await service.transformData(dto);

      expect(result.result).toHaveProperty('name');
      expect(result.result).toHaveProperty('age');
      expect(result.result.name).toBe('John');
      expect(result.result.age).toBe(30);
      expect(result.result).not.toHaveProperty('oldName');
      expect(result.result).not.toHaveProperty('oldAge');
    });

    it('should map fields in array of objects', async () => {
      const dto: TransformDataDto = {
        sourceId: 'test',
        type: TransformType.MAP,
        data: [
          { firstName: 'John', lastName: 'Doe' },
          { firstName: 'Jane', lastName: 'Smith' },
        ],
        options: {
          mapping: {
            name: 'firstName',
            surname: 'lastName',
          },
        },
      };

      const result = await service.transformData(dto);

      expect(result.result).toHaveLength(2);
      expect(result.result[0]).toHaveProperty('name');
      expect(result.result[0]).toHaveProperty('surname');
      expect(result.result[0].name).toBe('John');
      expect(result.result[1].name).toBe('Jane');
    });

    it('should return original data if no mapping specified', async () => {
      const data = { name: 'John' };
      const dto: TransformDataDto = {
        sourceId: 'test',
        type: TransformType.MAP,
        data,
      };

      const result = await service.transformData(dto);

      expect(result.result).toEqual(data);
    });

    it('should ignore unmapped fields', async () => {
      const dto: TransformDataDto = {
        sourceId: 'test',
        type: TransformType.MAP,
        data: { name: 'John', age: 30, city: 'NYC' },
        options: {
          mapping: {
            fullName: 'name',
          },
        },
      };

      const result = await service.transformData(dto);

      expect(result.result).toHaveProperty('fullName');
      expect(result.result.fullName).toBe('John');
      expect(result.result).not.toHaveProperty('age');
      expect(result.result).not.toHaveProperty('city');
    });
  });

  describe('ENRICH transformation', () => {
    it('should enrich single object', async () => {
      const dto: TransformDataDto = {
        sourceId: 'test',
        type: TransformType.ENRICH,
        data: { name: 'John' },
        options: {
          enrichment: {
            timestamp: new Date('2024-01-01'),
            source: 'api',
          },
        },
      };

      const result = await service.transformData(dto);

      expect(result.result).toHaveProperty('name');
      expect(result.result).toHaveProperty('timestamp');
      expect(result.result).toHaveProperty('source');
      expect(result.result.name).toBe('John');
      expect(result.result.source).toBe('api');
    });

    it('should enrich array of objects', async () => {
      const dto: TransformDataDto = {
        sourceId: 'test',
        type: TransformType.ENRICH,
        data: [{ id: 1 }, { id: 2 }],
        options: {
          enrichment: {
            processed: true,
            version: '1.0',
          },
        },
      };

      const result = await service.transformData(dto);

      expect(result.result).toHaveLength(2);
      expect(result.result[0]).toHaveProperty('processed');
      expect(result.result[0]).toHaveProperty('version');
      expect(result.result[0].processed).toBe(true);
      expect(result.result[1].processed).toBe(true);
    });

    it('should handle enrichment without options', async () => {
      const data = { name: 'Test' };
      const dto: TransformDataDto = {
        sourceId: 'test',
        type: TransformType.ENRICH,
        data,
      };

      const result = await service.transformData(dto);

      expect(result.result).toEqual(data);
    });
  });

  describe('getTransformStatus', () => {
    it('should return status for transformation', async () => {
      const status = await service.getTransformStatus('test-id-123');

      expect(status).toHaveProperty('id');
      expect(status).toHaveProperty('status');
      expect(status).toHaveProperty('message');
      expect(status.id).toBe('test-id-123');
    });
  });

  describe('unknown transformation type', () => {
    it('should return original data for unknown type', async () => {
      const data = { test: 'data' };
      const dto: TransformDataDto = {
        sourceId: 'test',
        type: 'UNKNOWN' as TransformType,
        data,
      };

      const result = await service.transformData(dto);

      expect(result.result).toEqual(data);
    });
  });

  describe('complex transformation scenarios', () => {
    it('should handle complex nested objects', async () => {
      const dto: TransformDataDto = {
        sourceId: 'test',
        type: TransformType.NORMALIZE,
        data: {
          user: {
            name: 'John',
            profile: {
              age: 30,
              location: 'NYC',
            },
          },
        },
      };

      const result = await service.transformData(dto);

      expect(result.result).toBeDefined();
    });

    it('should handle empty array', async () => {
      const dto: TransformDataDto = {
        sourceId: 'test',
        type: TransformType.FILTER,
        data: [],
      };

      const result = await service.transformData(dto);

      expect(result.result).toEqual([]);
      expect(result.recordsProcessed).toBe(0);
    });

    it('should handle null values in data', async () => {
      const dto: TransformDataDto = {
        sourceId: 'test',
        type: TransformType.NORMALIZE,
        data: { name: 'John', age: null, city: undefined },
      };

      const result = await service.transformData(dto);

      expect(result.result).toBeDefined();
    });
  });
});
