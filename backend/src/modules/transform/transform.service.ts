import { Injectable, Logger } from '@nestjs/common';
import { TransformDataDto, TransformType } from './dto/transform-data.dto';

/**
 * Transform Service
 * Handles data transformation operations
 */
@Injectable()
export class TransformService {
  private readonly logger = new Logger(TransformService.name);

  /**
   * Transform data based on configuration
   */
  async transformData(dto: TransformDataDto) {
    this.logger.log(
      `Transforming data: ${dto.type} for source ${dto.sourceId}`,
    );

    let transformedData: any;

    switch (dto.type) {
      case TransformType.NORMALIZE:
        transformedData = this.normalizeData(dto.data, dto.options);
        break;

      case TransformType.AGGREGATE:
        transformedData = this.aggregateData(dto.data, dto.options);
        break;

      case TransformType.FILTER:
        transformedData = this.filterData(dto.data, dto.options);
        break;

      case TransformType.MAP:
        transformedData = this.mapData(dto.data, dto.options);
        break;

      case TransformType.ENRICH:
        transformedData = this.enrichData(dto.data, dto.options);
        break;

      default:
        transformedData = dto.data;
    }

    return {
      sourceId: dto.sourceId,
      type: dto.type,
      transformedAt: new Date(),
      result: transformedData,
      recordsProcessed: this.countRecords(dto.data),
    };
  }

  /**
   * Get transformation status
   */
  async getTransformStatus(id: string) {
    // Placeholder for tracking transformation jobs
    return {
      id,
      status: 'completed',
      message: 'Transformation status tracking not yet implemented',
    };
  }

  /**
   * Normalize data
   */
  private normalizeData(data: any, options?: Record<string, any>): any {
    // Simple normalization example
    if (Array.isArray(data)) {
      return data.map((item) => this.normalizeObject(item, options));
    }
    return this.normalizeObject(data, options);
  }

  /**
   * Normalize single object
   */
  private normalizeObject(obj: any, options?: Record<string, any>): any {
    const normalized: any = {};
    const fields = options?.fields || Object.keys(obj);

    for (const field of fields) {
      if (obj[field] !== undefined) {
        let value = obj[field];

        // Apply format if specified
        if (options?.format === 'lowercase' && typeof value === 'string') {
          value = value.toLowerCase();
        } else if (options?.format === 'uppercase' && typeof value === 'string') {
          value = value.toUpperCase();
        }

        normalized[field] = value;
      }
    }

    return normalized;
  }

  /**
   * Aggregate data
   */
  private aggregateData(data: any, options?: Record<string, any>): any {
    if (!Array.isArray(data)) {
      return { count: 1, items: [data] };
    }

    return {
      count: data.length,
      items: data,
      aggregatedAt: new Date(),
    };
  }

  /**
   * Filter data
   */
  private filterData(data: any, options?: Record<string, any>): any {
    if (!Array.isArray(data)) {
      return data;
    }

    if (!options?.filter) {
      return data;
    }

    // Simple filtering based on options
    return data.filter((item) => {
      for (const [key, value] of Object.entries(options.filter)) {
        if (item[key] !== value) {
          return false;
        }
      }
      return true;
    });
  }

  /**
   * Map data
   */
  private mapData(data: any, options?: Record<string, any>): any {
    if (!Array.isArray(data)) {
      return this.mapObject(data, options?.mapping);
    }

    return data.map((item) => this.mapObject(item, options?.mapping));
  }

  /**
   * Map single object
   */
  private mapObject(obj: any, mapping?: Record<string, string>): any {
    if (!mapping) {
      return obj;
    }

    const mapped: any = {};

    for (const [targetKey, sourceKey] of Object.entries(mapping)) {
      if (obj[sourceKey] !== undefined) {
        mapped[targetKey] = obj[sourceKey];
      }
    }

    return mapped;
  }

  /**
   * Enrich data
   */
  private enrichData(data: any, options?: Record<string, any>): any {
    const enrichment = options?.enrichment || {};

    if (Array.isArray(data)) {
      return data.map((item) => ({ ...item, ...enrichment }));
    }

    return { ...data, ...enrichment };
  }

  /**
   * Count records in data
   */
  private countRecords(data: any): number {
    if (Array.isArray(data)) {
      return data.length;
    }
    return 1;
  }
}
