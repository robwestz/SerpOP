import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BacoService } from './bacowr.service';
import { BacoController } from './bacowr.controller';

/**
 * BACOWR Integration Module
 * Gateway to AI-powered content generation microservice
 *
 * This module provides the KILLER USP of our platform:
 * AI-powered backlink content generation using Claude API.
 */
@Module({
  imports: [
    HttpModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        baseURL:
          configService.get<string>('BACOWR_SERVICE_URL') ||
          'http://localhost:8001',
        timeout: 120000, // 2 minute timeout for AI generation
        headers: {
          'Content-Type': 'application/json',
        },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [BacoController],
  providers: [BacoService],
  exports: [BacoService],
})
export class BacoModule {}
