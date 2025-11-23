import { Module } from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';
import { ApiUsageController } from './api-usage.controller';
import { ApiUsageService } from './api-usage.service';
import { ApiUsageInterceptor } from './api-usage.interceptor';

@Module({
  imports: [CacheModule.register()],
  controllers: [ApiUsageController],
  providers: [ApiUsageService, ApiUsageInterceptor],
  exports: [ApiUsageService, ApiUsageInterceptor],
})
export class ApiUsageModule {}
