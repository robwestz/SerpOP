# PROJECT 3: Site Audit - Production-Ready

**Status**: 🔴 Ready to Start
**Priority**: MEDIUM-HIGH
**Estimated Time**: 2-3 weeks
**Best Model**: Claude Opus (complex crawling logic) + o1 (algorithmic optimization)
**Can Run in Parallel With**: Projects 1, 2, 4

---

## 🎯 Objective

Build a **production-grade site audit tool that matches Screaming Frog and Sitebulb**, performing comprehensive technical SEO audits with 130+ checks, fast crawling (100+ pages/second), and actionable recommendations.

---

## 📊 Current State vs. Target State

### Current State (Basic Crawler)
- ✅ Basic crawler module exists (`backend/src/modules/crawler/`)
- ✅ Can crawl simple websites (single domain)
- ✅ Basic checks: broken links (404s), missing titles, missing meta descriptions
- ❌ Slow crawling speed (<10 pages/second)
- ❌ Only 10-15 checks (need 130+)
- ❌ No JavaScript rendering (can't crawl SPAs)
- ❌ No prioritization (all issues treated equally)
- ❌ No historical comparison
- ❌ No automated scheduling
- ❌ Test coverage <5%

### Target State (Production-Ready)
- ✅ **Match Screaming Frog SEO Spider** in crawling capabilities
- ✅ **Fast crawling**: 100+ pages/second
- ✅ **JavaScript rendering**: Headless Chrome for SPAs (Next.js, React, Vue, Angular)
- ✅ **130+ checks** across categories:
  - Technical SEO (40 checks): canonicals, redirects, hreflang, robots.txt, sitemap
  - On-Page SEO (50 checks): titles, descriptions, headings, content length, keyword usage
  - Performance (20 checks): Core Web Vitals, image optimization, CSS/JS minification
  - Accessibility (20 checks): ARIA labels, alt text, color contrast, keyboard navigation
- ✅ **Priority scoring**: Critical, High, Medium, Low (based on SEO impact)
- ✅ **Historical comparison**: Track issue resolution over time
- ✅ **Automated scheduling**: Daily, weekly, monthly audits
- ✅ **Export functionality**: PDF reports, CSV, Excel
- ✅ **Competitor comparison**: Audit multiple sites, compare scores
- ✅ **Test coverage >25%**

---

## 🏆 Competitor Benchmarks

### Screaming Frog SEO Spider (Market Leader)
**What We Must Match:**
- **Crawl speed**: 100-300 pages/second (depending on server)
- **Crawl depth**: Unlimited (configurable)
- **JavaScript rendering**: Yes, via headless Chrome
- **Checks**: 100+ built-in checks
- **Data extraction**: Custom extraction (regex, XPath, CSS selectors)
- **Export**: CSV, Excel, Google Sheets
- **Performance**: <10GB RAM for 100K pages
- **Cost**: $259/year (one-time), we're $299/month (must justify with extras)

### Sitebulb (Close Second)
**What We Can Learn:**
- **Visual crawl graph**: Interactive map of site structure
- **Prioritization**: Hints (critical, high, medium, low, advisory)
- **Before/after comparison**: Track improvements over time
- **PDF reports**: Executive summary, technical details
- **Integrations**: GSC, GA4 data in reports

### Our Unique Differentiators
- ✨ **AI-powered recommendations** (BACOWR: generate fix suggestions)
- ✨ **Semantic content analysis** (SEI-X: detect thin content, keyword cannibalization)
- ✨ **Automated fix deployment** (for some issues: add missing alt text, fix broken links)
- ✨ **Real-time monitoring**: Alert when new issues appear (broken links, 404s)
- ✨ **Cloud-based**: No desktop software, run from anywhere

---

## 📋 Implementation Tasks

### Phase 1: Crawling Engine (Week 1)

**Task 1.1: High-Performance Crawler** (3 days)
- Implement in `backend/src/modules/crawler/crawler.engine.ts`
- Use Puppeteer Cluster for parallel crawling (10+ instances)
- Respect robots.txt, crawl-delay, rate limiting
- Handle redirects (301, 302, 307, 308), canonicals, hreflang
- Extract:
  - HTML content (titles, meta, headings, text, images, links)
  - HTTP headers (status code, content-type, last-modified)
  - JavaScript variables (schema.org, analytics, GTM)
- **Target**: 100+ pages/second
- **Deliverable**: Fast, reliable crawler

**Task 1.2: JavaScript Rendering** (2 days)
- Puppeteer with headless Chrome
- Wait for network idle (no pending requests)
- Execute client-side JS, then extract rendered DOM
- Handle SPAs (Next.js, React, Vue, Angular)
- **Deliverable**: Can crawl dynamic websites

**Task 1.3: Crawl Configuration** (1 day)
- Max pages (100, 1K, 10K, 100K, unlimited)
- Max depth (3, 5, 10, unlimited)
- Include/exclude patterns (regex)
- User agent (Googlebot, custom)
- Crawl speed (slow, medium, fast)
- **Deliverable**: Flexible crawl settings

**Task 1.4: Database Schema** (1 day)
- Tables:
  - `crawls` (id, site_url, status, pages_crawled, issues_found, started_at, completed_at)
  - `pages` (id, crawl_id, url, status_code, title, meta_description, h1, content_length, load_time)
  - `issues` (id, crawl_id, page_id, issue_type, severity, description, how_to_fix)
- Indexes on `crawl_id`, `url`, `status_code`, `issue_type`, `severity`
- Partitioning by crawl_id (for performance)
- **Deliverable**: Optimized schema for millions of pages

### Phase 2: Technical SEO Checks (Week 1-2)

**Task 2.1: HTTP & Server Checks** (2 days)
- Status codes: 404 (not found), 500 (server error), 301/302 (redirects)
- Redirect chains: A → B → C (should be A → C)
- Orphan pages: Pages with no internal links
- Broken links: Links to 404 pages
- HTTPS: Mixed content (HTTPS page with HTTP resources)
- robots.txt: Blocked pages that should be crawlable
- sitemap.xml: Missing pages, invalid URLs
- **Deliverable**: 10+ HTTP checks

**Task 2.2: On-Page SEO Checks** (3 days)
- Titles: Missing, duplicate, too short (<30 chars), too long (>60 chars)
- Meta descriptions: Missing, duplicate, too short (<120 chars), too long (>160 chars)
- Headings: Missing H1, multiple H1s, H2 before H1 (hierarchy)
- Images: Missing alt text, large file size (>100KB), non-optimized format (use WebP)
- Content: Thin content (<300 words), duplicate content (hash-based detection)
- Links: Broken internal links, broken external links, nofollow internal links (usually bad)
- Canonical: Missing, self-referencing (good), pointing to different page
- **Deliverable**: 25+ on-page checks

**Task 2.3: Performance Checks** (2 days)
- Core Web Vitals (via Lighthouse):
  - LCP (Largest Contentful Paint): <2.5s good, 2.5-4s needs improvement, >4s poor
  - FID (First Input Delay): <100ms good, 100-300ms needs improvement, >300ms poor
  - CLS (Cumulative Layout Shift): <0.1 good, 0.1-0.25 needs improvement, >0.25 poor
- Page speed: Load time >3s = slow
- Resource sizes: CSS >100KB, JS >500KB, images >100KB each
- Compression: Missing Gzip/Brotli compression
- Caching: Missing cache headers (Cache-Control, Expires)
- **Deliverable**: 10+ performance checks

**Task 2.4: Accessibility Checks** (2 days)
- Images: Missing alt text (duplicate check from on-page)
- Forms: Missing labels
- Color contrast: Text vs background (WCAG AA: 4.5:1, AAA: 7:1)
- ARIA: Missing ARIA labels on interactive elements
- Keyboard navigation: Focusable elements in logical order
- Semantic HTML: Use <nav>, <main>, <article>, <aside> instead of <div>
- **Deliverable**: 10+ accessibility checks

### Phase 3: Priority & Recommendations (Week 2)

**Task 3.1: Issue Prioritization** (2 days)
- Severity scoring:
  - **Critical** (90-100): Blocks indexing (robots.txt blocking, 500 errors, noindex on important pages)
  - **High** (70-89): Hurts rankings (missing titles, duplicate content, broken links)
  - **Medium** (40-69): UX issues (slow load times, missing alt text, broken images)
  - **Low** (1-39): Best practices (missing schema.org, redirects instead of direct links)
- SEO impact formula:
  ```
  impact = (frequency * 0.4) + (pages_affected * 0.3) + (ranking_impact * 0.3)
  ```
- Sort by impact: Critical issues first, then by number of pages affected
- **Deliverable**: Prioritized issue list

**Task 3.2: AI-Powered Recommendations** (3 days)
- Integrate BACOWR for fix suggestions:
  - Missing title → Generate SEO-optimized title
  - Missing meta description → Generate compelling description
  - Thin content → Suggest topics to expand on
  - Broken link → Find replacement content on your site
- Store in `issues` table (`how_to_fix` column)
- **Deliverable**: Actionable recommendations

**Task 3.3: Automated Fixes** (2 days)
- For simple issues, offer "Fix it for me" button:
  - Missing alt text → Generate alt text from image recognition API (Google Vision)
  - Broken internal links → Update link to working page
  - Redirect chains → Change to direct link
- Apply fixes, then re-crawl to verify
- **Deliverable**: Automated issue resolution

### Phase 4: Reporting & Scheduling (Week 2-3)

**Task 4.1: Audit Dashboard** (2 days)
- Overview metrics:
  - Overall health score (0-100)
  - Pages crawled
  - Issues found (breakdown by severity)
  - Top issues (most frequent)
- Charts:
  - Issues by category (pie chart)
  - Issues by severity (bar chart)
  - Pages by status code (bar chart)
- **Deliverable**: Executive summary dashboard

**Task 4.2: Detailed Issue Reports** (2 days)
- Tabular view of all issues:
  - Columns: Issue type, severity, pages affected, how to fix
  - Filters: Severity, category, affected pages
- Click issue → See all affected pages
- Click page → See all issues on that page
- **Deliverable**: Detailed issue explorer

**Task 4.3: Historical Comparison** (2 days)
- Track audits over time (store old crawls)
- Compare current vs previous:
  - New issues (appeared since last audit)
  - Fixed issues (resolved since last audit)
  - Worsened issues (more pages affected)
- Chart: Issue count over time (line graph)
- **Deliverable**: Track improvements

**Task 4.4: PDF Report Generation** (2 days)
- Executive summary (1 page):
  - Health score, issues breakdown, top 5 priorities
- Technical details (10+ pages):
  - All issues with affected pages
  - Recommendations
- Generate with Puppeteer (render HTML, export PDF)
- **Deliverable**: Professional PDF reports

**Task 4.5: Automated Scheduling** (1 day)
- Schedule audits: Daily, weekly, monthly
- Email notifications: "Your audit is complete"
- Alerts: "New critical issues found"
- **Deliverable**: Set-and-forget monitoring

### Phase 5: Testing & Polish (Week 3)

**Task 5.1: Unit Tests** (2 days)
- Test crawling logic (robots.txt, redirects, canonicals)
- Test checks (missing titles, duplicate content, broken links)
- Test prioritization (severity scoring)
- **Target**: >80% coverage for audit module

**Task 5.2: Integration Tests** (2 days)
- Test full crawl flow (start → crawl → analyze → store → report)
- Test scheduled audits (trigger, execute, notify)
- Test PDF generation
- **Target**: All critical paths covered

**Task 5.3: E2E Tests** (1 day)
- Playwright: Start audit → Wait for completion → View results → Download report
- Test automated fixes (fix issue → verify fix)
- **Target**: 5+ critical user flows

**Task 5.4: Performance Testing** (2 days)
- Crawl speed: Test with 100, 1K, 10K, 100K page sites
- Memory usage: <10GB for 100K pages
- Database queries: <500ms for issue lists
- **Target**: 100+ pages/second, <10GB RAM

**Task 5.5: UI/UX Polish** (1 day)
- Loading states (progress bar for crawl)
- Empty states ("No issues found. Great job!")
- Error states (crawl failures, timeouts)
- Responsive design (reports on mobile)
- **Target**: Polished UI matching Sitebulb quality

---

## ✅ Definition of Done

Before marking this project as complete, verify ALL criteria:

### Functionality
- [ ] Crawls websites at 100+ pages/second
- [ ] JavaScript rendering works (SPAs crawlable)
- [ ] 130+ checks implemented (technical, on-page, performance, accessibility)
- [ ] Issue prioritization (critical, high, medium, low)
- [ ] AI-powered recommendations (BACOWR integration)
- [ ] Automated fixes (alt text, broken links, redirects)
- [ ] Historical comparison (track improvements)
- [ ] Automated scheduling (daily, weekly, monthly)
- [ ] PDF report generation (executive + technical)
- [ ] Export functionality (CSV, Excel)

### Performance
- [ ] Crawl speed: 100+ pages/second
- [ ] Memory usage: <10GB for 100K pages
- [ ] Database queries: <500ms
- [ ] Report generation: <30 seconds for 10K pages
- [ ] Load test passes: 10 concurrent audits

### Quality
- [ ] Test coverage >25% (unit + integration + E2E)
- [ ] Crawler tested on 10+ real websites (WordPress, Next.js, React, Vue)
- [ ] All 130+ checks verified (compare with Screaming Frog)
- [ ] All integration tests pass (full crawl flow)
- [ ] All E2E tests pass (critical user flows)
- [ ] No TypeScript errors (`npm run type-check`)
- [ ] No linting errors (`npm run lint`)
- [ ] Code reviewed (at least 1 reviewer)

### User Experience
- [ ] Progress indicator during crawl (% complete, pages crawled, time remaining)
- [ ] Empty states ("No issues found")
- [ ] Error states (crawl failures with helpful messages)
- [ ] Responsive design (dashboard works on mobile)
- [ ] Accessibility (ARIA labels, keyboard navigation)

### Documentation
- [ ] API endpoints documented (Swagger)
- [ ] Crawler configuration explained (max pages, depth, speed)
- [ ] Check descriptions (what each check does, why it matters, how to fix)
- [ ] README updated with site audit features
- [ ] Troubleshooting guide (crawl timeouts, memory issues)

---

## 📊 Success Metrics

After deployment, track these metrics:

- **Adoption**: >40% of users run at least 1 audit within 30 days
- **Engagement**: Average 2+ audits per month per user
- **Crawl reliability**: >99% successful crawls (no timeouts, errors)
- **Performance**: 100+ pages/second consistently
- **Issue resolution**: Users fix average 30% of issues within 7 days
- **NPS**: >50 (comparable to Screaming Frog: 65, Sitebulb: 70)

---

## 🚀 Deployment Plan

1. **Week 1 End**: Deploy crawler to staging, test on 10 sample sites
2. **Week 2 End**: Deploy checks + reporting to staging, beta test with 10 internal users
3. **Week 3 End**: Full production deployment with feature flag (enable for 10% of users)
4. **Week 4**: Monitor for 1 week, then 100% rollout

---

## 🔗 Dependencies

- **Puppeteer Cluster** (for parallel crawling)
- **Lighthouse** (for Core Web Vitals)
- **Google Vision API** (optional, for image alt text generation)
- **BACOWR** AI service (for recommendations)
- **SEI-X** semantic analysis (for content quality checks)
- **Redis** (for crawl job queue)
- **Bull Queue** (for background processing)

---

## 📝 Notes

- Screaming Frog is $259/year one-time, we're $299/month subscription
- Must justify pricing with cloud-based, automated, AI-powered features
- Crawl speed is critical: Users expect 100+ pages/second
- PDF reports must look professional (suitable for client presentations)
- Automated fixes are our killer differentiator (no other tool offers this)

---

**Remember**: Site audits are table stakes for SEO tools. Match Screaming Frog's core functionality, then differentiate with AI, automation, and cloud convenience.
