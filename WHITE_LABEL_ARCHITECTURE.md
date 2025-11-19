# White-Label System Backend Architecture

## System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────┐
│                     Frontend Application (React/Next.js)                 │
│                   white-label-api.service.ts (Frontend)                 │
└────────────────────────────────┬────────────────────────────────────────┘
                                 │
                                 ↓
┌─────────────────────────────────────────────────────────────────────────┐
│                         API Gateway / Router                             │
│                    /api/v1/white-label/* endpoints                       │
└────────────────────────────────┬────────────────────────────────────────┘
                                 │
                    ┌────────────┼────────────┐
                    │            │            │
                    ↓            ↓            ↓
         ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
         │ Auth Guard   │ │ Tenant Check │ │ JWT Verify   │
         └──────────────┘ └──────────────┘ └──────────────┘
                    │            │            │
                    └────────────┼────────────┘
                                 │
                                 ↓
┌─────────────────────────────────────────────────────────────────────────┐
│              WhiteLabelControllerV1 (36 Endpoints)                       │
├─────────────────────────────────────────────────────────────────────────┤
│  /branding      /domains       /email-templates   /landing-pages        │
└────────┬─────────┬──────────────┬──────────────────┬────────────────────┘
         │         │              │                  │
    ┌────┴────┐    │          ┌───┴────────┐        │
    ↓         ↓    ↓          ↓            ↓        ↓
┌─────────┐  │   │      ┌────────────┐  ┌──────────────┐
│Branding │  │   │      │Email       │  │Landing       │
│Service  │  │   │      │Template    │  │Page Service  │
│ ~500LOC │  │   │      │Service     │  │ ~250LOC      │
└────┬────┘  │   │      │~350LOC     │  └──────┬───────┘
     │       │   │      └─────┬──────┘         │
     │    ┌──┴───┴───┐        │               │
     │    ↓          ↓        │               │
     │  ┌────────────────┐    │               │
     │  │Domain Service  │    │               │
     │  │~400LOC         │    │               │
     │  └────────────────┘    │               │
     │                        │               │
     └────────┬───────────────┴───────────────┘
              │
    ┌─────────┴──────────┐
    ↓                    ↓
┌──────────────┐    ┌──────────────┐
│Cache Manager │    │TypeORM       │
│(1-hr TTL)    │    │Repository    │
└──────────────┘    └──────┬───────┘
                           │
                    ┌──────┴────────┐
                    ↓               ↓
              ┌─────────────┐  ┌──────────┐
              │PostgreSQL   │  │File      │
              │Database     │  │Storage   │
              │             │  │(S3/Local)│
              └─────────────┘  └──────────┘
```

---

## Service Dependency Graph

```
┌─────────────────────────────────────────────────────────┐
│           WhiteLabelControllerV1                        │
├─────────────────────────────────────────────────────────┤
│  ├─ BrandingService                                     │
│  │  ├─ Logo Repository (TypeORM)                       │
│  │  ├─ WhiteLabelConfig Repository (TypeORM)           │
│  │  ├─ Cache Manager (@nestjs/cache-manager)           │
│  │  └─ Sharp.js (Image processing)                     │
│  │                                                      │
│  ├─ DomainService                                       │
│  │  ├─ CustomDomain Repository (TypeORM)               │
│  │  ├─ Cache Manager (@nestjs/cache-manager)           │
│  │  └─ DNS Module (Node.js native)                     │
│  │                                                      │
│  ├─ EmailTemplateService                               │
│  │  ├─ EmailTemplate Repository (TypeORM)              │
│  │  ├─ Cache Manager (@nestjs/cache-manager)           │
│  │  ├─ Handlebars.js (Template engine)                 │
│  │  └─ SMTP Client (ready for SendGrid/Mailgun)        │
│  │                                                      │
│  └─ LandingPageService                                  │
│     ├─ LandingPage Repository (TypeORM)                │
│     ├─ Cache Manager (@nestjs/cache-manager)           │
│     └─ Analytics Engine (ready)                        │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

---

## Data Flow Diagrams

### Logo Upload Flow
```
Upload Request
    ↓
File Validation (size, type)
    ↓
Image Optimization (Sharp.js)
    ↓
Extract Metadata (dimensions, format)
    ↓
Generate Dark Mode Version (invert colors)
    ↓
Upload to Storage (S3/Local)
    ↓
Save to Logo Entity
    ↓
Invalidate Cache
    ↓
Response with URL + metadata
```

### Domain Verification Flow
```
Add Domain Request
    ↓
Validate Domain Format
    ↓
Check Uniqueness
    ↓
Generate Verification Token
    ↓
Create DNS Records (TXT or CNAME)
    ↓
Return Setup Instructions
    ↓
[Later] Verify Domain
    ↓
Check DNS Records
    ↓
Update Status (PENDING → VERIFYING → VERIFIED)
    ↓
Store Verification Timestamp
```

### Email Template Rendering Flow
```
Get Template with Variables
    ↓
Validate Variables Match Required
    ↓
Compile Handlebars (subject & blocks)
    ↓
Generate HTML from Blocks
    ↓
Generate Plain Text Version
    ↓
Render with Data
    ↓
Return HTML + Text + Subject
```

### Landing Page Publishing Flow
```
Create Draft Page
    ↓
Add Sections from Templates
    ↓
Configure SEO Settings
    ↓
Add Custom CSS/JS
    ↓
Validate Publish Requirements (SEO title required)
    ↓
Generate Live URL
    ↓
Set Published Flag + Timestamp
    ↓
Cache Invalidation
    ↓
Page Live
```

---

## File Organization

```
backend/src/modules/
├── business-logic/
│   └── white-label/
│       ├── services/
│       │   ├── branding.service.ts          (Logo, Colors, Fonts, CSS, Favicon)
│       │   ├── domain.service.ts            (Domains, DNS, SSL)
│       │   ├── email-template.service.ts    (Templates, Variables, Rendering)
│       │   └── landing-page.service.ts      (Pages, Sections, SEO, Analytics)
│       ├── dto/
│       │   └── white-label.dto.ts           (All Request/Response DTOs)
│       ├── white-label.controller.ts        (36 REST Endpoints)
│       └── white-label.module.ts            (Module Configuration)
│
└── white-label/                             (Existing module - refactored)
    ├── entities/
    │   ├── logo.entity.ts                   (NEW)
    │   ├── domain.entity.ts                 (NEW)
    │   ├── landing-page.entity.ts           (NEW)
    │   ├── email-template.entity.ts         (UPDATED)
    │   └── white-label-config.entity.ts     (EXISTING)
    ├── white-label.controller.ts            (Legacy - kept for compatibility)
    ├── white-label.service.ts               (Legacy - kept for compatibility)
    └── white-label.module.ts                (Legacy - kept for compatibility)
```

---

## Entity Relationships

```
┌────────────────┐
│ Tenant         │ (from tenant module)
└────────┬───────┘
         │
         │ 1:N (many logos per tenant)
         ↓
    ┌─────────────────────────────────────────────────────┐
    │ Logo Entity                                         │
    ├─────────────────────────────────────────────────────┤
    │ PK: id                                              │
    │ FK: tenantId                                        │
    │ Fields: type, url, urlDark, dimensions, position    │
    │ Indexes: (tenantId), (tenantId, type) unique        │
    └─────────────────────────────────────────────────────┘

         │ 1:N (many domains per tenant)
         ↓
    ┌─────────────────────────────────────────────────────┐
    │ CustomDomain Entity                                 │
    ├─────────────────────────────────────────────────────┤
    │ PK: id                                              │
    │ FK: tenantId                                        │
    │ Fields: domain, fullDomain, status, dnsRecords      │
    │ Indexes: (tenantId), (domain) unique, (isPrimary)   │
    └─────────────────────────────────────────────────────┘

         │ 1:N (many templates per tenant)
         ↓
    ┌─────────────────────────────────────────────────────┐
    │ EmailTemplate Entity                                │
    ├─────────────────────────────────────────────────────┤
    │ PK: id                                              │
    │ FK: tenantId                                        │
    │ Fields: type, blocks, variables, version, isDefault │
    │ Indexes: (tenantId), (tenantId, type) unique        │
    └─────────────────────────────────────────────────────┘

         │ 1:N (many pages per tenant)
         ↓
    ┌─────────────────────────────────────────────────────┐
    │ LandingPage Entity                                  │
    ├─────────────────────────────────────────────────────┤
    │ PK: id                                              │
    │ FK: tenantId                                        │
    │ Fields: slug, sections, seoSettings, published      │
    │ Indexes: (tenantId), (tenantId, slug) unique        │
    └─────────────────────────────────────────────────────┘

         │ 1:1 (one config per tenant)
         ↓
    ┌─────────────────────────────────────────────────────┐
    │ WhiteLabelConfig Entity                             │
    ├─────────────────────────────────────────────────────┤
    │ PK: id                                              │
    │ FK: tenantId (unique)                               │
    │ Fields: colors, customCss, metadata, fonts          │
    │ Indexes: (tenantId) unique                          │
    └─────────────────────────────────────────────────────┘
```

---

## API Endpoint Tree

```
/api/v1/white-label/

├── /branding (8 endpoints)
│   ├── GET    /
│   ├── PUT    /
│   ├── POST   /logo
│   ├── DELETE /logo/:logoId
│   ├── POST   /favicon
│   ├── PUT    /css
│   ├── PUT    /fonts
│   ├── POST   /colors/generate
│   └── POST   /colors/validate-contrast
│
├── /domains (8 endpoints)
│   ├── GET    /
│   ├── POST   /
│   ├── GET    /:domainId
│   ├── DELETE /:domainId
│   ├── POST   /:domainId/verify
│   ├── POST   /:domainId/set-primary
│   ├── GET    /:domainId/health
│   └── GET    /:domainId/dns
│
├── /email-templates (9 endpoints)
│   ├── GET    /
│   ├── POST   /
│   ├── GET    /:type
│   ├── PUT    /:templateId
│   ├── DELETE /:templateId
│   ├── POST   /:templateId/preview
│   ├── POST   /:templateId/test
│   └── GET    /:type/variables
│
└── /landing-pages (11 endpoints)
    ├── GET    /
    ├── POST   /
    ├── GET    /:pageId
    ├── PUT    /:pageId
    ├── DELETE /:pageId
    ├── POST   /:pageId/publish
    ├── POST   /:pageId/duplicate
    ├── GET    /:pageId/analytics
    └── /section-templates
        └── GET    /
```

---

## Request/Response Lifecycle

### Example: Upload Logo Request

```
1. Client Request
   POST /api/v1/white-label/branding/logo
   Headers: Authorization: Bearer {token}
   Body: FormData { file, type, altText, position }

2. NestJS Pipeline
   ├─ FileInterceptor extracts file
   ├─ JwtAuthGuard validates token
   ├─ CurrentTenant decorator extracts tenantId
   ├─ Body validation (ParseFilePipe)
   │  ├─ MaxFileSizeValidator (5MB)
   │  └─ FileTypeValidator (image types)
   └─ Route handler executes

3. BrandingService.uploadLogo()
   ├─ validateImageFile()
   ├─ Sharp.js optimize image
   ├─ Extract metadata
   ├─ Generate dark version
   ├─ Repository.save(logo)
   └─ invalidateCache()

4. Response
   {
     "logo": { id, type, url, urlDark, dimensions, ... },
     "url": "...",
     "urlDark": "...",
     "dimensions": { width, height }
   }

5. HTTP Response
   Status: 200 OK
   Headers: Content-Type: application/json
   Body: JSON response from step 4
```

---

## Error Handling Strategy

```
Request
  │
  ├─ Validation Error
  │  └─ 400 Bad Request
  │     { statusCode, message, error }
  │
  ├─ Authorization Error
  │  └─ 401 Unauthorized
  │     { statusCode, message }
  │
  ├─ Tenant Check Error
  │  └─ 403 Forbidden
  │     { statusCode, message }
  │
  ├─ Resource Not Found
  │  └─ 404 Not Found
  │     { statusCode, message, error }
  │
  ├─ Business Logic Error
  │  └─ 400 Bad Request
  │     { statusCode, message, error }
  │
  ├─ Server Error
  │  └─ 500 Internal Server Error
  │     { statusCode, message }
  │
  └─ Success
     └─ 200 OK
        { ...response data }
```

---

## Security Layers

```
Request → [1. Network Layer]
             │
             ├─ HTTPS/TLS
             └─ CORS Validation
                │
         [2. Authentication Layer]
             │
             ├─ JWT Token Verification
             └─ Bearer Token Extraction
                │
         [3. Authorization Layer]
             │
             ├─ Tenant Isolation (tenantId check)
             └─ Guard Enforcement
                │
         [4. Input Validation Layer]
             │
             ├─ DTO Validation (class-validator)
             ├─ File Type Validation
             ├─ Size Limit Validation
             └─ Content Validation (CSS, JS, HTML)
                │
         [5. Business Logic Layer]
             │
             ├─ Domain Format Validation
             ├─ Uniqueness Checks
             ├─ State Validation
             └─ Email Validation
                │
         [6. Output Sanitization Layer]
             │
             ├─ Error Message Filtering
             └─ Response Filtering
                │
         [7. Application Layer]
             │
             └─ Rate Limiting (ready)
```

---

## Caching Strategy

```
Cache Hierarchy:

Level 1: In-Memory Cache (1-hour TTL)
  ├─ branding:{tenantId}
  ├─ email_template:{tenantId}:{type}
  ├─ landing_page:{pageId}
  └─ domain:{tenantId}

Level 2: CDN Cache (for static assets)
  ├─ Logo URLs (versioned)
  ├─ Favicon
  └─ Landing page static assets

Level 3: Browser Cache
  ├─ Public resources
  └─ Configuration (if applicable)

Cache Invalidation:
  ├─ On Update: DELETE cache:key
  ├─ On Delete: DELETE cache:key
  └─ Scheduled: TTL expiration (1 hour)
```

---

## Scalability Considerations

```
Current Implementation:
  ├─ Single Instance: OK
  ├─ Multiple Instances: Cache Manager handles (Redis backend ready)
  └─ High Load: Database indexes optimized

Future Enhancements:
  ├─ Database Sharding by tenantId
  ├─ Read Replicas for queries
  ├─ Write Replicas for updates
  ├─ CDN for logo/asset distribution
  ├─ Queue for async operations (image processing)
  ├─ WebSocket for real-time collaboration
  ├─ GraphQL layer for flexible queries
  └─ API Rate Limiting per tenant
```

---

## Monitoring & Observability

```
Metrics to Track:
  ├─ Request latency
  ├─ Error rates
  ├─ Cache hit ratio
  ├─ Database query performance
  ├─ File upload sizes
  ├─ API endpoint usage
  ├─ DNS verification success rate
  └─ Email template render time

Logging:
  ├─ INFO: Successful operations
  ├─ WARN: Validation failures, DNS checks
  ├─ ERROR: Exceptions, DB errors
  └─ DEBUG: Input/output data (if enabled)

Health Checks:
  ├─ Database connectivity
  ├─ Cache availability
  ├─ File storage accessibility
  └─ DNS resolver functionality
```

