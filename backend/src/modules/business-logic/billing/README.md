# Billing Module

Comprehensive billing system backend for the SEO Intelligence Platform.

## Overview

This module provides a production-ready billing system with complete Stripe integration, invoice management, payment processing, and cost analytics.

## Features

### 1. Invoice Management
- **Invoice Generation**: Automatic and manual invoice generation
- **Invoice Status Tracking**: Draft, Open, Paid, Void, Uncollectible
- **PDF Generation**: Professional invoice PDFs with customizable templates
- **Invoice Reminders**: Automated reminder system for unpaid invoices
- **Invoice Filtering**: Advanced filtering by status, date, amount, and search

### 2. Payment Processing
- **Stripe Integration**: Full Stripe payment processing integration
- **Payment Methods**: Support for cards and bank accounts
- **Payment Intents**: Secure payment intent flow
- **Refunds**: Full and partial refund support
- **Failed Payment Retry**: Automatic retry logic with exponential backoff
- **Transaction History**: Complete audit trail of all transactions

### 3. Cost Analytics
- **Cost Breakdown**: Detailed breakdown by category, subcategory, or feature
- **Cost Trends**: Historical cost analysis with 12-month data
- **Cost Forecasting**: Predictive analytics for future costs
- **Cost Comparison**: Compare costs across different periods
- **Optimization Tips**: AI-powered recommendations for cost savings

### 4. Billing Settings
- **Auto-Pay**: Automatic payment configuration
- **Email Notifications**: Invoice and payment reminder emails
- **Billing Address**: Company billing information management
- **Tax Configuration**: Tax ID and tax rate management
- **Payment Terms**: Configurable payment terms (e.g., Net 30)

## Architecture

```
billing/
├── entities/                   # Database entities
│   ├── invoice.entity.ts       # Invoice with line items
│   ├── transaction.entity.ts   # Payment transactions
│   ├── payment-method.entity.ts # Stripe payment methods
│   └── billing-settings.entity.ts # Billing configuration
├── dto/                        # Data Transfer Objects
│   ├── invoice.dto.ts
│   ├── transaction.dto.ts
│   ├── payment-method.dto.ts
│   ├── cost-analytics.dto.ts
│   ├── billing-settings.dto.ts
│   └── billing-summary.dto.ts
├── services/                   # Business logic
│   ├── invoice.service.ts      # ~600 LOC
│   ├── payment-processing.service.ts # ~500 LOC
│   └── cost-analytics.service.ts # ~400 LOC
├── controllers/
│   └── billing.controller.ts   # ~300 LOC
└── billing.module.ts           # Module configuration
```

## API Endpoints

### Payment Methods
- `POST /billing/stripe/setup-intent` - Create Stripe setup intent
- `GET /billing/payment-methods` - List payment methods
- `GET /billing/payment-methods/:id` - Get payment method
- `POST /billing/payment-methods` - Add payment method
- `PUT /billing/payment-methods/:id` - Update payment method
- `POST /billing/payment-methods/:id/set-default` - Set as default
- `DELETE /billing/payment-methods/:id` - Delete payment method

### Invoices
- `GET /billing/invoices` - List invoices with filters
- `GET /billing/invoices/:id` - Get invoice details
- `POST /billing/invoices/generate` - Generate new invoice
- `POST /billing/invoices/:id/pay` - Pay invoice
- `POST /billing/invoices/:id/void` - Void invoice
- `POST /billing/invoices/:id/remind` - Send reminder
- `GET /billing/invoices/:id/pdf` - Download invoice PDF
- `GET /billing/invoices/:id/download-url` - Get download URL

### Transactions
- `GET /billing/transactions` - Transaction history
- `POST /billing/payments` - Create payment
- `POST /billing/payments/:id/refund` - Refund payment
- `POST /billing/transactions/:id/retry` - Retry failed transaction

### Cost Analytics
- `GET /billing/cost-breakdown` - Comprehensive cost breakdown
- `GET /billing/cost-breakdown/monthly` - Monthly summary
- `GET /billing/cost-breakdown/projections` - Cost forecasts
- `GET /billing/cost-breakdown/optimization-tips` - Optimization recommendations
- `POST /billing/cost/compare` - Compare periods

### Billing Management
- `GET /billing/settings` - Get billing settings
- `PUT /billing/settings` - Update billing settings
- `GET /billing/summary` - Dashboard summary
- `GET /billing/history` - Billing history
- `GET /billing/history/export` - Export to CSV

## Database Schema

### Invoices Table
```sql
- id (UUID, PK)
- invoice_number (VARCHAR, UNIQUE)
- status (ENUM)
- stripe_invoice_id (VARCHAR, UNIQUE)
- subtotal (DECIMAL)
- tax (DECIMAL)
- total (DECIMAL)
- amount_due (DECIMAL)
- amount_paid (DECIMAL)
- currency (VARCHAR)
- line_items (JSONB)
- user_id (UUID, FK)
- tenant_id (UUID, FK)
- payment_method_id (UUID, FK)
- subscription_id (UUID, FK)
- created_at, updated_at, deleted_at
```

### Transactions Table
```sql
- id (UUID, PK)
- type (ENUM: PAYMENT, REFUND, ADJUSTMENT, CREDIT)
- status (ENUM: PENDING, SUCCEEDED, FAILED, CANCELED)
- amount (DECIMAL)
- currency (VARCHAR)
- description (TEXT)
- invoice_id (UUID, FK)
- payment_method_id (UUID, FK)
- stripe_payment_intent_id (VARCHAR)
- stripe_charge_id (VARCHAR)
- stripe_refund_id (VARCHAR)
- retry_count (INT)
- created_at, updated_at
```

### Payment Methods Table
```sql
- id (UUID, PK)
- type (ENUM: CARD, BANK_ACCOUNT, PAYPAL, OTHER)
- is_default (BOOLEAN)
- stripe_payment_method_id (VARCHAR, UNIQUE)
- card (JSONB)
- bank_account (JSONB)
- billing_details (JSONB)
- user_id (UUID, FK)
- tenant_id (UUID, FK)
- created_at, updated_at
```

## Environment Variables

Required environment variables:

```env
STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_PUBLISHABLE_KEY=pk_test_xxx
BCRYPT_ROUNDS=10
```

## Dependencies

```json
{
  "stripe": "^13.0.0",
  "pdfkit": "^0.14.0",
  "@nestjs/schedule": "^4.0.0"
}
```

## Usage Examples

### 1. Generate Invoice
```typescript
POST /api/v1/billing/invoices/generate
{
  "periodStart": "2025-11-01T00:00:00Z",
  "periodEnd": "2025-11-30T23:59:59Z",
  "additionalLineItems": [
    {
      "id": "line-1",
      "description": "Premium Subscription",
      "quantity": 1,
      "unitAmount": 99.00,
      "amount": 99.00,
      "currency": "USD"
    }
  ]
}
```

### 2. Add Payment Method
```typescript
POST /api/v1/billing/payment-methods
{
  "stripePaymentMethodId": "pm_xxx",
  "setAsDefault": true,
  "billingDetails": {
    "name": "John Doe",
    "email": "john@example.com"
  }
}
```

### 3. Get Cost Breakdown
```typescript
GET /api/v1/billing/cost-breakdown?groupBy=category
```

## Security Features

- **PCI Compliance**: No card data stored locally
- **Stripe Elements**: Secure payment form handling
- **Authentication**: JWT-based authentication required
- **Authorization**: Tenant-scoped data access
- **Audit Logging**: Complete transaction history
- **Data Encryption**: Sensitive data encrypted at rest

## Scheduled Jobs

### Automatic Payment Retry
- **Frequency**: Every hour
- **Description**: Retries failed payments with exponential backoff
- **Max Retries**: 3 attempts per transaction

## Error Handling

All services include comprehensive error handling:
- Input validation with class-validator
- Stripe API error handling
- Database transaction rollback
- Detailed error logging
- User-friendly error messages

## Testing

```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# Coverage
npm run test:cov
```

## Future Enhancements

- [ ] Multi-currency support
- [ ] Subscription management integration
- [ ] Usage-based billing
- [ ] Webhook handlers for Stripe events
- [ ] Advanced tax calculation (Stripe Tax)
- [ ] Dunning management
- [ ] Payment plan support
- [ ] Invoice customization templates
- [ ] Real-time billing dashboards
- [ ] Export to accounting software (QuickBooks, Xero)

## License

Proprietary - SEO Intelligence Platform

## Support

For technical support, contact: backend-team@seo-platform.com
