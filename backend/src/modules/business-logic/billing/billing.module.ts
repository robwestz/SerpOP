import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';

// Entities
import {
  Invoice,
  Transaction,
  PaymentMethod,
  BillingSettings,
} from './entities';

// Services
import {
  InvoiceService,
  PaymentProcessingService,
  CostAnalyticsService,
} from './services';

// Controllers
import { BillingController } from './controllers/billing.controller';

/**
 * Billing Module
 * Comprehensive billing system with invoices, payments, and cost analytics
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      Invoice,
      Transaction,
      PaymentMethod,
      BillingSettings,
    ]),
    ScheduleModule.forRoot(),
  ],
  controllers: [BillingController],
  providers: [
    InvoiceService,
    PaymentProcessingService,
    CostAnalyticsService,
  ],
  exports: [
    InvoiceService,
    PaymentProcessingService,
    CostAnalyticsService,
  ],
})
export class BillingModule {}
