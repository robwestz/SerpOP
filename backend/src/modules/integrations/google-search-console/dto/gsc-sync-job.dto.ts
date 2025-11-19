import { IsString, IsOptional, IsEnum, IsInt, IsObject } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class GSCSyncJobResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  tenantId: string;

  @ApiProperty()
  connectionId: string;

  @ApiProperty({ enum: ['manual', 'scheduled', 'backfill', 'initial'] })
  type: string;

  @ApiProperty({ enum: ['pending', 'running', 'completed', 'failed', 'cancelled'] })
  status: string;

  @ApiProperty()
  startDate: Date;

  @ApiProperty()
  endDate: Date;

  @ApiProperty({ required: false })
  startedAt?: Date;

  @ApiProperty({ required: false })
  completedAt?: Date;

  @ApiProperty()
  totalRows: number;

  @ApiProperty()
  processedRows: number;

  @ApiProperty()
  failedRows: number;

  @ApiProperty()
  progress: number;

  @ApiProperty({ required: false })
  error?: string;

  @ApiProperty()
  config: any;

  @ApiProperty()
  metadata: any;

  @ApiProperty({ required: false })
  result?: any;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
