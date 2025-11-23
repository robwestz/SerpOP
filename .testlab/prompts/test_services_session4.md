# Test Prompt: Service Layer (Session 4)

## Context
8 core business logic services have been built with 2,800+ LOC. This prompt will help you test them in Chat B sandbox environment.

## Files to Test
```
backend/src/services/project.service.ts (335 LOC) - Project management
backend/src/services/keyword.service.ts (447 LOC) - Keyword research & tracking
backend/src/services/ranking.service.ts (463 LOC) - Position tracking & analysis
backend/src/services/backlink.service.ts (398 LOC) - Backlink monitoring
backend/src/services/auth.service.ts (417 LOC) - Authentication & security
backend/src/services/crawler.service.ts (293 LOC) - Crawl orchestration
backend/src/services/report.service.ts (172 LOC) - Report generation
backend/src/services/integration.service.ts (288 LOC) - External integrations
```

## Test Instructions for Chat B

### Phase 1: TypeScript Compilation
```bash
cd backend && npx tsc --noEmit src/services/*.ts
```

### Phase 2: Dependency Verification

Verify all services have correct imports:
- TypeORM decorators (@InjectRepository)
- Entity imports
- NestJS common exceptions
- Third-party libraries (bcrypt, speakeasy, qrcode, uuid)

### Phase 3: Unit Test Structure

Create basic unit tests for each service:

**ProjectService Tests:**
```typescript
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ProjectService } from './project.service';
import { Project } from '../database/entities/Project.entity';

describe('ProjectService', () => {
  let service: ProjectService;
  let mockRepository: any;

  beforeEach(async () => {
    mockRepository = {
      create: jest.fn(),
      save: jest.fn(),
      findOne: jest.fn(),
      createQueryBuilder: jest.fn(() => ({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
      })),
    };

    const module = await Test.createTestingModule({
      providers: [
        ProjectService,
        {
          provide: getRepositoryToken(Project),
          useValue: mockRepository,
        },
        // Add other repository tokens...
      ],
    }).compile();

    service = module.get<ProjectService>(ProjectService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create a project', async () => {
    const dto = {
      name: 'Test Project',
      domain: 'example.com',
    };

    mockRepository.findOne.mockResolvedValue(null); // No duplicate
    mockRepository.create.mockReturnValue(dto);
    mockRepository.save.mockResolvedValue({ id: '123', ...dto });

    const result = await service.create('tenant-123', 'user-123', dto);
    expect(result).toBeDefined();
    expect(mockRepository.save).toHaveBeenCalled();
  });
});
```

**KeywordService Tests:**
```typescript
describe('KeywordService', () => {
  it('should detect search intent correctly', async () => {
    const keywords = [
      { text: 'how to bake bread', expected: 'informational' },
      { text: 'buy running shoes', expected: 'transactional' },
      { text: 'best laptops 2024', expected: 'commercial' },
      { text: 'facebook login', expected: 'navigational' },
    ];

    // Test intent detection logic
    keywords.forEach(kw => {
      const intent = service['detectSearchIntent'](kw.text);
      expect(intent).toBe(kw.expected);
    });
  });

  it('should calculate difficulty scores', async () => {
    // Test difficulty calculation
  });
});
```

**RankingService Tests:**
```typescript
describe('RankingService', () => {
  it('should estimate CTR correctly', () => {
    const ctrTests = [
      { position: 1, expectedMin: 25, expectedMax: 30 },
      { position: 5, expectedMin: 6, expectedMax: 8 },
      { position: 10, expectedMin: 2, expectedMax: 3 },
    ];

    ctrTests.forEach(test => {
      const ctr = service['estimateCTR'](test.position);
      expect(ctr).toBeGreaterThanOrEqual(test.expectedMin);
      expect(ctr).toBeLessThanOrEqual(test.expectedMax);
    });
  });

  it('should calculate visibility score', async () => {
    // Test visibility calculation
  });
});
```

**BacklinkService Tests:**
```typescript
describe('BacklinkService', () => {
  it('should extract domain from URL', () => {
    const tests = [
      { url: 'https://www.example.com/page', expected: 'example.com' },
      { url: 'http://subdomain.example.com', expected: 'subdomain.example.com' },
    ];

    tests.forEach(test => {
      const domain = service['extractDomain'](test.url);
      expect(domain).toBe(test.expected);
    });
  });

  it('should generate disavow file correctly', async () => {
    // Test disavow file format
  });
});
```

**AuthService Tests:**
```typescript
describe('AuthService', () => {
  it('should hash passwords', async () => {
    const password = 'Test123!@#';
    const user = await service.register({
      email: 'test@example.com',
      password,
      firstName: 'Test',
      lastName: 'User',
      tenantName: 'Test Tenant',
    });

    expect(user.user.password).not.toBe(password);
  });

  it('should validate password strength', () => {
    const weakPasswords = ['short', 'alllowercase', 'NoNumbers!'];
    const strongPassword = 'Strong123!@#';

    weakPasswords.forEach(pwd => {
      expect(() => service['validatePassword'](pwd)).toThrow();
    });

    expect(() => service['validatePassword'](strongPassword)).not.toThrow();
  });

  it('should generate valid JWT tokens', async () => {
    // Test token generation and validation
  });
});
```

**CrawlerService Tests:**
```typescript
describe('CrawlerService', () => {
  it('should calculate pages per minute', () => {
    const crawl = {
      startedAt: new Date(Date.now() - 60000), // 1 minute ago
      successfulPages: 30,
    };

    const ppm = service['calculatePagesPerMinute'](crawl as any);
    expect(ppm).toBe(30);
  });
});
```

**ReportService Tests:**
```typescript
describe('ReportService', () => {
  it('should queue report generation', async () => {
    const dto = {
      projectId: 'project-123',
      name: 'Test Report',
      type: 'comprehensive',
      format: 'pdf',
      config: {},
    };

    const result = await service.create('tenant-123', 'user-123', dto as any);
    expect(result.report).toBeDefined();
    expect(result.jobId).toBeDefined();
  });
});
```

**IntegrationService Tests:**
```typescript
describe('IntegrationService', () => {
  it('should encrypt and decrypt credentials', () => {
    const credentials = {
      apiKey: 'test-api-key-12345',
      secret: 'secret-value',
    };

    const encrypted = service['encryptCredentials'](credentials);
    expect(encrypted).toHaveProperty('encrypted');
    expect(encrypted).toHaveProperty('iv');
    expect(encrypted).toHaveProperty('authTag');

    const decrypted = service['decryptCredentials'](encrypted);
    expect(decrypted).toEqual(credentials);
  });
});
```

### Phase 4: Integration Tests

Test service interactions:

```typescript
describe('Service Integration', () => {
  it('should create project and add keywords', async () => {
    // Create project
    const project = await projectService.create(tenantId, userId, projectDto);

    // Add keywords
    const keyword = await keywordService.create(tenantId, {
      projectId: project.id,
      keyword: 'test keyword',
    });

    expect(keyword.projectId).toBe(project.id);
  });

  it('should track ranking for keyword', async () => {
    // Create keyword
    // Record ranking
    // Verify keyword position updated
  });
});
```

### Phase 5: Security Tests

**AuthService Security:**
```typescript
it('should prevent brute force attacks', async () => {
  for (let i = 0; i < 5; i++) {
    await expect(
      service.login({ email: 'test@example.com', password: 'wrong' })
    ).rejects.toThrow();
  }

  // Account should be locked
  await expect(
    service.login({ email: 'test@example.com', password: 'correct' })
  ).rejects.toThrow('locked');
});

it('should sanitize user data', () => {
  const user = service['sanitizeUser']({
    id: '123',
    email: 'test@example.com',
    password: 'hashed',
    refreshToken: 'token',
    twoFactorSecret: 'secret',
  } as any);

  expect(user.password).toBeUndefined();
  expect(user.refreshToken).toBeUndefined();
  expect(user.twoFactorSecret).toBeUndefined();
});
```

**IntegrationService Security:**
```typescript
it('should use AES-256-GCM for encryption', () => {
  // Verify encryption algorithm
  // Verify key length
  // Verify IV randomness
});
```

### Phase 6: Performance Tests

```typescript
describe('Performance', () => {
  it('should handle bulk keyword import efficiently', async () => {
    const keywords = Array.from({ length: 1000 }, (_, i) => ({
      keyword: `test keyword ${i}`,
    }));

    const start = Date.now();
    const result = await keywordService.bulkImport(tenantId, {
      projectId: 'test',
      keywords,
    });
    const duration = Date.now() - start;

    expect(duration).toBeLessThan(5000); // Should complete in 5 seconds
    expect(result.imported).toBe(1000);
  });
});
```

## Expected Results

✅ All TypeScript compiles without errors
✅ All services are instantiable
✅ Repository patterns work correctly
✅ Business logic validates properly
✅ Security functions work (hashing, encryption, JWT)
✅ Helper methods return correct values
✅ Error handling throws appropriate exceptions
✅ Multi-tenant isolation works

## Known Limitations

- External API integrations not implemented (mocked)
- Email sending not implemented
- File storage not implemented
- Background job queueing simulated
- Some calculations use simplified algorithms

## Success Criteria

1. **Compilation**: All services compile without TypeScript errors
2. **Dependencies**: All required dependencies resolve
3. **Business Logic**: Core logic functions correctly
4. **Security**: Auth & encryption work properly
5. **Validation**: Input validation catches invalid data
6. **Multi-tenancy**: Tenant isolation enforced

## Test Execution Command for Chat B

```bash
# Copy this entire section into Chat B:

I need to test the 8 service layer files that were just built.

Please help me:
1. Verify all TypeScript files compile without errors
2. Create unit tests for each service
3. Test business logic methods
4. Verify security features (password hashing, JWT, encryption)
5. Test helper methods and calculations
6. Ensure multi-tenant data isolation

The services are located in:
- backend/src/services/project.service.ts
- backend/src/services/keyword.service.ts
- backend/src/services/ranking.service.ts
- backend/src/services/backlink.service.ts
- backend/src/services/auth.service.ts
- backend/src/services/crawler.service.ts
- backend/src/services/report.service.ts
- backend/src/services/integration.service.ts

Focus on:
- Business logic correctness
- Security vulnerabilities
- Performance issues
- Edge cases and error handling
```

---

**Generated**: Session 4 Service Layer Completion (2025-11-09)
**Commit**: 0fa2aeb
**Files**: 8 services, 2,813 LOC
