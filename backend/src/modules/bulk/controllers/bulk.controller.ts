import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { BulkService } from '../services/bulk.service';
import {
  ImportRequestDto,
  ValidateImportDto,
  ColumnMappingDto,
  RollbackImportDto,
} from '../dto/import-request.dto';
import {
  ImportResponseDto,
  ValidationResultDto,
  ColumnMappingResponseDto,
  ImportHistoryDto,
} from '../dto/import-response.dto';

@Controller('bulk')
@UseGuards(JwtAuthGuard)
export class BulkController {
  constructor(private readonly bulkService: BulkService) {}

  /**
   * Suggest column mapping for uploaded file
   * POST /bulk/mapping/suggest
   */
  @Post('mapping/suggest')
  @HttpCode(HttpStatus.OK)
  async suggestColumnMapping(
    @Body() dto: ColumnMappingDto,
  ): Promise<ColumnMappingResponseDto> {
    return this.bulkService.suggestColumnMapping(dto);
  }

  /**
   * Validate import data before processing
   * POST /bulk/validate
   */
  @Post('validate')
  @HttpCode(HttpStatus.OK)
  async validateImport(@Body() dto: ValidateImportDto): Promise<ValidationResultDto> {
    return this.bulkService.validateImport(dto);
  }

  /**
   * Start bulk import
   * POST /bulk/import
   */
  @Post('import')
  @UseInterceptors(FileInterceptor('file'))
  async startImport(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: ImportRequestDto,
    @Request() req: any,
  ): Promise<ImportResponseDto> {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    // Parse file based on format (CSV, XLSX, JSON)
    // For mock implementation, we'll just create the import record
    const totalRows = 100; // Mock - would be parsed from file

    return this.bulkService.createImport(dto, req.user.id, totalRows);
  }

  /**
   * Get import status
   * GET /bulk/import/:id
   */
  @Get('import/:id')
  async getImport(@Param('id') id: string): Promise<ImportResponseDto> {
    return this.bulkService.getImport(id);
  }

  /**
   * Get import history
   * GET /bulk/history
   */
  @Get('history')
  async getImportHistory(
    @Request() req: any,
    @Query('page') page?: number,
    @Query('pageSize') pageSize?: number,
  ): Promise<ImportHistoryDto> {
    return this.bulkService.getImportHistory(
      req.user.id,
      page ? Number(page) : 1,
      pageSize ? Number(pageSize) : 50,
    );
  }

  /**
   * Rollback import
   * POST /bulk/rollback/:id
   */
  @Post('rollback/:id')
  @HttpCode(HttpStatus.OK)
  async rollbackImport(
    @Param('id') id: string,
    @Request() req: any,
  ): Promise<ImportResponseDto> {
    return this.bulkService.rollbackImport({ importId: id }, req.user.id);
  }

  /**
   * Delete import record
   * DELETE /bulk/import/:id
   */
  @Delete('import/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteImport(@Param('id') id: string, @Request() req: any): Promise<void> {
    return this.bulkService.deleteImport(id, req.user.id);
  }
}
