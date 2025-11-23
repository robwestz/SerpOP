# Testing Guide - SEO Intelligence Platform

**Phase 7** - Comprehensive testing coverage for production quality assurance.

## 🎯 Testing Strategy

Our testing strategy follows the **Testing Pyramid**:
- **70% Unit Tests**: Fast, isolated component/function tests
- **20% Integration Tests**: Module and API integration tests
- **10% E2E Tests**: Complete user workflow tests

## 📊 Coverage Goals

- ✅ **Backend**: >80% code coverage
- ✅ **Frontend**: >75% code coverage
- ✅ **E2E**: All critical user flows
- ✅ **Performance**: <200ms API response, <2s page load

---

## 🧪 Backend Testing

### Unit Tests

**Location**: `backend/test/unit/`

**Framework**: Jest + TypeScript

**What to Test**:
- Service methods (business logic)
- Helper functions
- Data transformations
- Validation logic
- Error handling

**Example**:
```typescript
// backend/test/unit/bulk.service.spec.ts
describe('BulkService', () => {
  describe('suggestColumnMapping', () => {
    it('should suggest correct mapping with exact match', async () => {
      const result = await service.suggestColumnMapping({
        type: ImportType.KEYWORDS,
        columns: ['keyword', 'search_volume'],
        useLevenshtein: false,
      });

      expect(result.suggestedMapping).toHaveProperty('keyword', 'keyword');
      expect(result.confidence.keyword).toBe(1);
    });
  });
});
```

**Running Unit Tests**:
```bash
cd backend
npm run test:unit

# Watch mode
npm run test:unit:watch

# Coverage report
npm run test:unit:coverage
```

### Integration Tests

**Location**: `backend/test/integration/`

**Framework**: Jest + Supertest

**What to Test**:
- Controller endpoints
- Database operations
- Module interactions
- External API integrations
- Authentication flows

**Example**:
```typescript
// backend/test/integration/bulk.controller.spec.ts
describe('BulkController (Integration)', () => {
  it('should suggest column mapping', () => {
    return request(app.getHttpServer())
      .post('/bulk/mapping/suggest')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        type: ImportType.KEYWORDS,
        columns: ['keyword', 'search_volume'],
      })
      .expect(200)
      .expect((res) => {
        expect(res.body.suggestedMapping).toBeDefined();
      });
  });
});
```

**Running Integration Tests**:
```bash
cd backend
npm run test:integration

# With database
npm run test:integration:db
```

### E2E Tests (Backend)

**Location**: `backend/test/e2e/`

**Framework**: Jest + Supertest

**What to Test**:
- Complete user workflows
- Multi-step operations
- Data persistence
- Error scenarios
- Edge cases

**Example**:
```typescript
// backend/test/e2e/import-flow.e2e-spec.ts
describe('Complete Import Flow (E2E)', () => {
  it('should complete full keyword import flow', async () => {
    // 1. Get column mapping suggestions
    const mappingResponse = await request(app.getHttpServer())
      .post('/bulk/mapping/suggest')
      // ...

    // 2. Validate data
    const validationResponse = await request(app.getHttpServer())
      .post('/bulk/validate')
      // ...

    // 3. Start import
    const importResponse = await request(app.getHttpServer())
      .post('/bulk/import')
      // ...

    // 4. Monitor progress
    const statusResponse = await request(app.getHttpServer())
      .get(`/bulk/import/${importId}`)
      // ...

    expect(statusResponse.body.status).toBe('completed');
  });
});
```

**Running E2E Tests**:
```bash
cd backend
npm run test:e2e
```

---

## 🎨 Frontend Testing

### Unit Tests

**Location**: `frontend/tests/unit/`

**Framework**: Vitest + React Testing Library

**What to Test**:
- Component rendering
- Props handling
- State management
- Event handlers
- Conditional rendering
- Error states

**Example**:
```typescript
// frontend/tests/unit/ImportWizard.test.tsx
describe('ImportWizard', () => {
  it('should render upload step initially', () => {
    render(
      <ImportWizard
        type={ImportType.KEYWORDS}
        onComplete={mockOnComplete}
        onCancel={mockOnCancel}
      />
    );

    expect(screen.getByText(/upload file/i)).toBeInTheDocument();
  });

  it('should accept file upload', async () => {
    const file = new File(['data'], 'keywords.csv', {
      type: 'text/csv',
    });

    const fileInput = screen.getByTestId('file-input');
    await userEvent.upload(fileInput, file);

    await waitFor(() => {
      expect(screen.getByText(/keywords\.csv/i)).toBeInTheDocument();
    });
  });
});
```

**Running Frontend Unit Tests**:
```bash
cd frontend
npm run test

# Watch mode
npm run test:watch

# Coverage
npm run test:coverage
```

### Integration Tests (Frontend)

**Location**: `frontend/tests/integration/`

**Framework**: Vitest + React Testing Library + MSW

**What to Test**:
- API integration
- Form submissions
- Data fetching
- Error handling
- Loading states

**Example**:
```typescript
describe('Import Integration', () => {
  it('should fetch and display import history', async () => {
    // Mock API response
    server.use(
      rest.get('/api/bulk/history', (req, res, ctx) => {
        return res(
          ctx.json({
            imports: [/* mock data */],
            total: 5,
          })
        );
      })
    );

    render(<ImportHistory />);

    await waitFor(() => {
      expect(screen.getByText(/import history/i)).toBeInTheDocument();
      expect(screen.getAllByTestId('import-row')).toHaveLength(5);
    });
  });
});
```

**Running Frontend Integration Tests**:
```bash
cd frontend
npm run test:integration
```

### E2E Tests (Frontend)

**Location**: `frontend/tests/e2e/`

**Framework**: Playwright

**What to Test**:
- Complete user journeys
- Cross-browser compatibility
- Mobile responsiveness
- Performance
- Accessibility

**Example**:
```typescript
// frontend/tests/e2e/import-workflow.spec.ts
test('should complete keyword import successfully', async ({ page }) => {
  await page.goto('/import/keywords');

  // Upload file
  await page.setInputFiles('[data-testid="file-input"]', 'keywords.csv');

  // Configure mapping
  await page.click('[data-testid="next-button"]');

  // Validate
  await page.click('[data-testid="next-button"]');

  // Import
  await page.click('[data-testid="import-button"]');

  // Verify completion
  await expect(page.locator('[data-testid="success-message"]'))
    .toContainText('successfully');
});
```

**Running E2E Tests**:
```bash
cd frontend
npm run test:e2e

# Specific browser
npm run test:e2e -- --project=chromium
npm run test:e2e -- --project=firefox
npm run test:e2e -- --project=webkit

# Headed mode (see browser)
npm run test:e2e -- --headed

# Debug mode
npm run test:e2e -- --debug
```

---

## 🔧 Testing Tools & Setup

### Backend Dependencies

```bash
npm install --save-dev \
  @nestjs/testing \
  jest \
  @types/jest \
  supertest \
  @types/supertest \
  ts-jest
```

### Frontend Dependencies

```bash
npm install --save-dev \
  vitest \
  @testing-library/react \
  @testing-library/user-event \
  @testing-library/jest-dom \
  @playwright/test \
  msw \
  jsdom
```

### Configuration Files

**Backend: jest.config.js**
```javascript
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/test'],
  testMatch: ['**/*.spec.ts'],
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/main.ts',
  ],
  coverageThresholds: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80,
    },
  },
};
```

**Frontend: vitest.config.ts**
```typescript
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './tests/setup.ts',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      lines: 75,
      functions: 75,
      branches: 75,
      statements: 75,
    },
  },
});
```

**Frontend: playwright.config.ts**
```typescript
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
    {
      name: 'Mobile Chrome',
      use: { ...devices['Pixel 5'] },
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
  },
});
```

---

## 📝 Writing Good Tests

### Best Practices

1. **AAA Pattern**: Arrange, Act, Assert
```typescript
it('should calculate total correctly', () => {
  // Arrange
  const items = [{ price: 10 }, { price: 20 }];

  // Act
  const total = calculateTotal(items);

  // Assert
  expect(total).toBe(30);
});
```

2. **Descriptive Test Names**
```typescript
// Bad
it('works', () => { ... });

// Good
it('should return validation error when email is invalid', () => { ... });
```

3. **Test One Thing**
```typescript
// Bad - testing multiple things
it('should handle user registration', () => {
  // Tests validation
  // Tests database insertion
  // Tests email sending
  // Tests redirect
});

// Good - separate tests
it('should validate user input before registration', () => { ... });
it('should save user to database after validation', () => { ... });
it('should send welcome email after registration', () => { ... });
it('should redirect to dashboard after successful registration', () => { ... });
```

4. **Use Test Doubles Appropriately**
```typescript
// Mock external dependencies
const mockEmailService = {
  send: jest.fn().mockResolvedValue(true),
};

// Spy on methods
const spy = jest.spyOn(service, 'sendEmail');
```

5. **Clean Up After Tests**
```typescript
afterEach(() => {
  jest.clearAllMocks();
});

afterAll(async () => {
  await app.close();
  await connection.close();
});
```

---

## 🎯 Test Coverage

### Viewing Coverage Reports

**Backend**:
```bash
cd backend
npm run test:coverage
open coverage/lcov-report/index.html
```

**Frontend**:
```bash
cd frontend
npm run test:coverage
open coverage/index.html
```

### Coverage Requirements

**Must have >80% coverage**:
- Services (business logic)
- Controllers (API endpoints)
- Utilities (helper functions)

**Must have >75% coverage**:
- Components (UI)
- Hooks (state management)

**Can have lower coverage**:
- Type definitions
- Configuration files
- Test utilities

---

## 🚀 CI/CD Integration

### GitHub Actions Workflow

```yaml
# .github/workflows/test.yml
name: Tests

on: [push, pull_request]

jobs:
  backend-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: cd backend && npm ci
      - run: cd backend && npm run test:coverage
      - uses: codecov/codecov-action@v3
        with:
          files: ./backend/coverage/lcov.info

  frontend-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: cd frontend && npm ci
      - run: cd frontend && npm run test:coverage
      - uses: codecov/codecov-action@v3
        with:
          files: ./frontend/coverage/lcov.info

  e2e-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: cd frontend && npm ci
      - run: cd frontend && npx playwright install
      - run: cd frontend && npm run test:e2e
```

---

## 📋 Testing Checklist

### Before Committing

- [ ] All unit tests pass
- [ ] All integration tests pass
- [ ] Coverage meets thresholds
- [ ] No console errors/warnings
- [ ] ESLint passes
- [ ] TypeScript compiles

### Before Pull Request

- [ ] All tests pass in CI
- [ ] E2E tests pass
- [ ] Code review completed
- [ ] Documentation updated
- [ ] Changelog updated

### Before Deployment

- [ ] All tests pass
- [ ] E2E tests pass in staging
- [ ] Performance benchmarks met
- [ ] Security scan passed
- [ ] Manual QA completed

---

## 🐛 Debugging Tests

### Backend Tests

```bash
# Run single test file
npm test -- bulk.service.spec.ts

# Run tests matching pattern
npm test -- --testNamePattern="column mapping"

# Debug mode
node --inspect-brk node_modules/.bin/jest --runInBand
```

### Frontend Tests

```bash
# Run single test file
npm test -- ImportWizard.test.tsx

# Debug mode
npm test -- --inspect-brk

# UI mode (Vitest)
npm test -- --ui
```

### E2E Tests

```bash
# Run single test
npm run test:e2e -- import-workflow.spec.ts

# Debug with inspector
npm run test:e2e -- --debug

# Headed mode
npm run test:e2e -- --headed

# Slow motion
npm run test:e2e -- --slow-mo=1000
```

---

## 📚 Resources

### Documentation
- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [Testing Library](https://testing-library.com/docs/react-testing-library/intro/)
- [Playwright](https://playwright.dev/docs/intro)
- [Vitest](https://vitest.dev/guide/)

### Best Practices
- [Testing Best Practices](https://testingjavascript.com/)
- [React Testing Patterns](https://kentcdodds.com/blog/common-mistakes-with-react-testing-library)
- [E2E Testing Strategies](https://martinfowler.com/articles/practical-test-pyramid.html)

---

## ✅ Success Metrics

**Quality Gates**:
- ✅ Zero P0 bugs in production
- ✅ <5 P1 bugs per month
- ✅ <1% error rate
- ✅ 99.9% uptime

**Development Velocity**:
- ✅ CI/CD runs all tests automatically
- ✅ PRs require passing tests
- ✅ Coverage reports on every commit
- ✅ Developers can run tests locally

---

**Ensures production quality!** ✅
