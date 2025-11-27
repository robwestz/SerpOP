import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BulkController } from './controllers/bulk.controller';
import { BulkService } from './services/bulk.service';
import { ImportHistory } from './entities/import-history.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ImportHistory])],
  controllers: [BulkController],
  providers: [BulkService],
  exports: [BulkService],
})
export class BulkModule {}
