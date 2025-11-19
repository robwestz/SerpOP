import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { WebhookController } from './webhook.controller';
import { WebhookService } from './webhook.service';
import { WebhookDeliveryService } from './delivery.service';
import { WebhookEventService } from './services/webhook-event.service';
import { Webhook } from './entities/webhook.entity';
import { WebhookDelivery } from './entities/webhook-delivery.entity';
import { WebhookDeliveryLog } from './entities/webhook-delivery-log.entity';

/**
 * Webhook Module
 * Provides complete webhook management, delivery, and event handling
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([Webhook, WebhookDelivery, WebhookDeliveryLog]),
    ScheduleModule.forRoot(),
  ],
  controllers: [WebhookController],
  providers: [
    WebhookService,
    WebhookDeliveryService,
    WebhookEventService,
  ],
  exports: [
    WebhookService,
    WebhookDeliveryService,
    WebhookEventService,
    TypeOrmModule,
  ],
})
export class WebhookModule {}
