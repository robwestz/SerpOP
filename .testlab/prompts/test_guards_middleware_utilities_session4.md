# Test Prompt: Guards, Middleware & Utilities (Session 4)

## Context
Guards, Middleware and Utilities have been built with 1,800+ LOC. This prompt will help you test them in Chat B sandbox.

## Files to Test

### Guards & Middleware (12 files, 594 LOC)
```
backend/src/api/guards/auth.guard.ts (85 LOC)
backend/src/api/guards/roles.guard.ts (52 LOC)
backend/src/api/guards/tenant.guard.ts (45 LOC)
backend/src/api/middleware/rate-limit.middleware.ts (102 LOC)
backend/src/api/middleware/logger.middleware.ts (51 LOC)
backend/src/api/decorators/*.ts (28 LOC)
backend/src/api/pipes/validation.pipe.ts (59 LOC)
backend/src/api/filters/http-exception.filter.ts (71 LOC)
backend/src/api/interceptors/*.ts (71 LOC)
```

### Utilities (6 files, 1,257 LOC)
```
backend/src/utils/string.utils.ts (156 LOC)
backend/src/utils/validation.utils.ts (174 LOC)
backend/src/utils/date.utils.ts (206 LOC)
backend/src/utils/seo.utils.ts (287 LOC)
backend/src/utils/crypto.utils.ts (200 LOC)
backend/src/utils/url.utils.ts (234 LOC)
```

## Test Instructions for Chat B

### Phase 1: Compilation Check
```bash
cd backend && npx tsc --noEmit
```

### Phase 2: Guards Testing

**AuthGuard:**
```typescript
describe('AuthGuard', () => {
  it('should allow access with valid JWT', async () => {
    const validToken = 'valid-jwt-token';
    // Test token validation
  });

  it('should reject expired tokens', () => {
    // Test expiry handling
  });

  it('should allow public routes', () => {
    // Test @Public() decorator
  });
});
```

**RolesGuard:**
```typescript
describe('RolesGuard', () => {
  it('should enforce role hierarchy', () => {
    // admin can access manager routes
    // manager cannot access admin routes
  });

  it('should allow multiple roles', () => {
    // @Roles('admin', 'manager')
  });
});
```

**TenantGuard:**
```typescript
describe('TenantGuard', () => {
  it('should prevent cross-tenant access', () => {
    const user = { tenantId: 'tenant-1' };
    const resource = { tenantId: 'tenant-2' };
    // Should throw ForbiddenException
  });
});
```

### Phase 3: Middleware Testing

**RateLimitMiddleware:**
```typescript
describe('RateLimitMiddleware', () => {
  it('should block after max requests', async () => {
    const middleware = new RateLimitMiddleware(60000, 10);

    // Make 10 requests - should succeed
    // 11th request - should throw TooManyRequests
  });

  it('should set rate limit headers', () => {
    // Check X-RateLimit-* headers
  });
});
```

**LoggerMiddleware:**
```typescript
describe('LoggerMiddleware', () => {
  it('should log request details', () => {
    // Verify logging of method, URL, user
  });

  it('should log response time', () => {
    // Verify duration calculation
  });
});
```

### Phase 4: Utilities Testing

**StringUtils:**
```typescript
describe('StringUtils', () => {
  it('should slugify correctly', () => {
    expect(StringUtils.slugify('Hello World!')).toBe('hello-world');
    expect(StringUtils.slugify('  Test  123  ')).toBe('test-123');
  });

  it('should calculate similarity', () => {
    expect(StringUtils.similarity('hello', 'hallo')).toBeGreaterThan(70);
  });

  it('should extract keywords', () => {
    const keywords = StringUtils.extractKeywords('The quick brown fox');
    expect(keywords).not.toContain('the'); // stop word removed
  });
});
```

**ValidationUtils:**
```typescript
describe('ValidationUtils', () => {
  it('should validate emails', () => {
    expect(ValidationUtils.isValidEmail('test@example.com')).toBe(true);
    expect(ValidationUtils.isValidEmail('invalid')).toBe(false);
  });

  it('should validate password strength', () => {
    const weak = ValidationUtils.validatePasswordStrength('password');
    expect(weak.strength).toBe('weak');

    const strong = ValidationUtils.validatePasswordStrength('MyP@ssw0rd123!');
    expect(strong.strength).toBe('strong');
    expect(strong.valid).toBe(true);
  });

  it('should validate URLs', () => {
    expect(ValidationUtils.isValidUrl('https://example.com')).toBe(true);
    expect(ValidationUtils.isValidUrl('not-a-url')).toBe(false);
  });
});
```

**DateUtils:**
```typescript
describe('DateUtils', () => {
  it('should add days correctly', () => {
    const date = new Date('2024-01-01');
    const result = DateUtils.addDays(date, 5);
    expect(result.getDate()).toBe(6);
  });

  it('should calculate date differences', () => {
    const date1 = new Date('2024-01-01');
    const date2 = new Date('2024-01-10');
    expect(DateUtils.diffInDays(date1, date2)).toBe(9);
  });

  it('should format dates', () => {
    const date = new Date('2024-01-15T12:30:00');
    expect(DateUtils.format(date, 'YYYY-MM-DD')).toBe('2024-01-15');
  });
});
```

**SEOUtils:**
```typescript
describe('SEOUtils', () => {
  it('should calculate keyword difficulty', () => {
    const difficulty = SEOUtils.calculateKeywordDifficulty({
      searchVolume: 5000,
      competition: 0.7,
      topDomainsAuthority: [90, 85, 80],
      backlinkCount: 500,
    });
    expect(difficulty).toBeGreaterThan(50);
    expect(difficulty).toBeLessThanOrEqual(100);
  });

  it('should estimate CTR by position', () => {
    expect(SEOUtils.estimateCTR(1)).toBeGreaterThan(25);
    expect(SEOUtils.estimateCTR(10)).toBeGreaterThan(2);
    expect(SEOUtils.estimateCTR(100)).toBeLessThan(1);
  });

  it('should detect search intent', () => {
    expect(SEOUtils.detectSearchIntent('how to bake bread')).toBe('informational');
    expect(SEOUtils.detectSearchIntent('buy running shoes')).toBe('transactional');
    expect(SEOUtils.detectSearchIntent('best laptops 2024')).toBe('commercial');
  });

  it('should calculate readability', () => {
    const text = 'The quick brown fox jumps over the lazy dog.';
    const score = SEOUtils.calculateReadabilityScore(text);
    expect(score).toBeGreaterThan(0);
    expect(score).toBeLessThanOrEqual(100);
  });
});
```

**CryptoUtils:**
```typescript
describe('CryptoUtils', () => {
  it('should hash and verify passwords', async () => {
    const password = 'MySecureP@ss123';
    const hash = await CryptoUtils.hashPassword(password);

    expect(hash).not.toBe(password);
    expect(await CryptoUtils.comparePassword(password, hash)).toBe(true);
    expect(await CryptoUtils.comparePassword('wrong', hash)).toBe(false);
  });

  it('should encrypt and decrypt', () => {
    const data = 'sensitive information';
    const key = 'my-encryption-key-32-characters!';

    const encrypted = CryptoUtils.encrypt(data, key);
    const decrypted = CryptoUtils.decrypt(encrypted, key);

    expect(decrypted).toBe(data);
  });

  it('should generate secure tokens', () => {
    const token1 = CryptoUtils.generateToken(32);
    const token2 = CryptoUtils.generateToken(32);

    expect(token1).toHaveLength(64); // hex string
    expect(token1).not.toBe(token2); // unique
  });
});
```

**URLUtils:**
```typescript
describe('URLUtils', () => {
  it('should parse URLs correctly', () => {
    const parsed = URLUtils.parse('https://www.example.com:8080/path?key=value#hash');

    expect(parsed.protocol).toBe('https');
    expect(parsed.hostname).toBe('www.example.com');
    expect(parsed.port).toBe('8080');
    expect(parsed.pathname).toBe('/path');
    expect(parsed.domain).toBe('example.com');
  });

  it('should extract domain', () => {
    expect(URLUtils.extractDomain('https://www.example.com/path')).toBe('example.com');
  });

  it('should normalize URLs', () => {
    const normalized = URLUtils.normalize('https://www.example.com/path/?b=2&a=1');
    expect(normalized).toContain('example.com'); // www removed
    expect(normalized).toContain('?a=1&b=2'); // params sorted
  });

  it('should detect same domain', () => {
    expect(URLUtils.isSameDomain(
      'https://example.com/page1',
      'https://example.com/page2'
    )).toBe(true);

    expect(URLUtils.isSameDomain(
      'https://example.com',
      'https://other.com'
    )).toBe(false);
  });
});
```

### Phase 5: Integration Tests

**Guards with Services:**
```typescript
it('should work together: Auth + Roles + Tenant', () => {
  // Request flow:
  // 1. AuthGuard validates JWT
  // 2. RolesGuard checks role
  // 3. TenantGuard validates tenant access
});
```

**Utilities with Real Data:**
```typescript
it('should process real SEO data', () => {
  const keywords = [
    { keyword: 'best headphones 2024', position: 5, searchVolume: 10000 },
    { keyword: 'how to fix laptop', position: 15, searchVolume: 5000 },
  ];

  keywords.forEach(kw => {
    const intent = SEOUtils.detectSearchIntent(kw.keyword);
    const traffic = SEOUtils.estimateTraffic(kw.searchVolume, kw.position);
    // Validate results
  });
});
```

## Expected Results

✅ All TypeScript compiles without errors
✅ Guards properly protect routes
✅ Rate limiting works correctly
✅ Validation catches invalid input
✅ String utilities handle edge cases
✅ Date utilities calculate correctly
✅ SEO calculations are accurate
✅ Crypto operations are secure
✅ URL parsing handles all formats

## Success Criteria

1. **Compilation**: All files compile without errors
2. **Security**: Guards prevent unauthorized access
3. **Performance**: Rate limiting protects from abuse
4. **Accuracy**: SEO calculations match expectations
5. **Reliability**: Edge cases handled properly

## Test Execution Command for Chat B

```bash
I need to test the Guards, Middleware, and Utilities layers.

Please help me:
1. Verify all files compile
2. Test guard authorization logic
3. Test middleware functionality
4. Test all utility functions
5. Verify security features

Focus on:
- Edge cases and error handling
- Security vulnerabilities
- Performance under load
- Accuracy of calculations
```

---

**Generated**: Session 4 Guards/Middleware/Utilities Completion
**Commits**: 2e8d562 (Guards), afa1550 (Utilities)
**Total**: 18 files, 1,851 LOC
