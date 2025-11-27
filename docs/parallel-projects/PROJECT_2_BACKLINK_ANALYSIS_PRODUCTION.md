# PROJECT 2: Backlink Analysis - Production-Ready

**Status**: 🔴 Ready to Start
**Priority**: HIGH
**Estimated Time**: 2-3 weeks
**Best Model**: Claude Opus (complex algorithms) + Claude Sonnet (implementation)
**Can Run in Parallel With**: Projects 1, 3, 4

---

## 🎯 Objective

Build a **production-grade backlink analysis feature that matches or exceeds Ahrefs' capabilities**, including live index, link quality scoring, toxic link detection, and competitor link gap analysis.

---

## 📊 Current State vs. Target State

### Current State (Shell/Skeleton)
- ✅ Basic backlink table in database
- ✅ Simple CRUD API (`GET /backlinks`, `POST /backlinks`)
- ✅ Basic frontend showing backlink list
- ❌ No live backlink index (Ahrefs has 15-minute fresh index)
- ❌ No link quality scoring (Domain Rating, URL Rating)
- ❌ No toxic link detection
- ❌ No competitor link gap analysis
- ❌ No historical backlink data
- ❌ No disavow file generation
- ❌ Test coverage <5%

### Target State (Production-Ready)
- ✅ **Match Ahrefs Site Explorer** in core functionality
- ✅ **Fresh backlink index** (updated every 15 minutes via Ahrefs API)
- ✅ **Domain Rating (DR)** calculation (0-100 scale)
- ✅ **URL Rating (UR)** calculation (0-100 scale)
- ✅ **Link quality scoring** (considering DR, anchor text, dofollow/nofollow, placement)
- ✅ **Toxic link detection** (spam score, PBN detection, anchor over-optimization)
- ✅ **Competitor link gap analysis** (find backlinks competitors have but you don't)
- ✅ **Anchor text distribution** (branded, exact match, partial match, naked URL, generic)
- ✅ **Link velocity tracking** (new/lost links over time)
- ✅ **Historical data** (unlimited retention, track 12+ months)
- ✅ **Disavow file generator** (for Google Search Console)
- ✅ **Bulk operations** (analyze 100+ domains at once)
- ✅ **Export functionality** (CSV, Excel, disavow.txt)
- ✅ **Test coverage >25%**

---

## 🏆 Competitor Benchmarks

### Ahrefs Site Explorer (Market Leader)
**What We Must Match:**
- **Index size**: 30+ trillion backlinks (we'll use Ahrefs API for this)
- **Freshness**: Updated every 15 minutes
- **Domain Rating**: 0-100 logarithmic scale, highly accurate
- **URL Rating**: 0-100 scale for individual pages
- **Referring domains**: Count of unique domains linking to site
- **Dofollow/Nofollow**: Separate counts and percentages
- **Anchor text analysis**: Top anchors with distribution
- **Link velocity**: New/lost links chart (daily, weekly, monthly)
- **Toxic links**: Spam score detection
- **Export**: CSV with 1000+ rows, disavow file
- **Performance**: <2s to load dashboard, <500ms to filter

### Majestic SEO (Close Second)
**What We Can Learn:**
- **Trust Flow & Citation Flow**: Dual metrics for link quality
- **Topical Trust Flow**: Categories of linking sites
- **Link context**: Surrounding text around backlinks

### Moz Link Explorer (Third Place)
**What We Can Learn:**
- **Spam Score**: 0-17 flags for spammy links
- **Link equity**: Estimated PageRank passed

### Our Unique Differentiators
- ✨ **AI-powered link outreach** (BACOWR: generate personalized outreach emails)
- ✨ **Semantic link relevance** (SEI-X: measure topical similarity)
- ✨ **Automated toxic link alerts** (email when new toxic links found)
- ✨ **Link reclamation** (find broken backlinks, suggest replacement)

---

## 📋 Implementation Tasks

### Phase 1: Data Foundation (Week 1)

**Task 1.1: Integrate Ahrefs API** (2 days)
- Implement Ahrefs API client in `backend/src/modules/api-integrations/ahrefs/`
- Endpoints needed:
  - `/backlinks` - Get backlinks for domain
  - `/refdomains` - Get referring domains
  - `/metrics` - Get DR, UR, backlinks count
  - `/anchors` - Get anchor text distribution
- Rate limiting: 500 requests/hour (implement queue)
- Caching: 15min TTL (Ahrefs index freshness)
- **Deliverable**: Can fetch backlink data for any domain

**Task 1.2: Domain Rating (DR) Algorithm** (2 days)
- Study Ahrefs' DR calculation (logarithmic scale, considers linking domains' DR)
- Implement in `backend/src/modules/backlinks/domain-rating.calculator.ts`
- Formula: `DR = log10(referring_domains * weighted_by_their_DR) * scaling_factor`
- Test against 100 domains (compare with Ahrefs, must be ±3 points)
- **Deliverable**: DR calculation matching Ahrefs

**Task 1.3: URL Rating (UR) Algorithm** (1 day)
- Calculate UR for individual pages (considers backlinks quality + quantity)
- Formula similar to DR but for specific URL
- **Deliverable**: UR calculation matching Ahrefs

**Task 1.4: Database Schema Enhancement** (1 day)
- Tables:
  - `backlinks` (id, source_url, target_url, anchor_text, dofollow, first_seen, last_seen, status)
  - `domains` (id, domain, dr, referring_domains, backlinks_count, updated_at)
  - `toxic_links` (id, backlink_id, spam_score, flags, detected_at)
- Indexes on `target_url`, `source_url`, `domain`, `dr`, `first_seen`
- Partitioning for backlinks (by month, for performance)
- **Deliverable**: Optimized schema for millions of backlinks

### Phase 2: Core Features (Week 2)

**Task 2.1: Backlink Dashboard** (3 days)
- Summary metrics:
  - Total backlinks (dofollow + nofollow counts)
  - Referring domains (unique domains linking)
  - Domain Rating (0-100)
  - Link velocity (new vs lost links this week/month)
- Charts:
  - Backlink growth over time (line chart)
  - Referring domains growth (line chart)
  - Dofollow vs nofollow (pie chart)
  - Anchor text distribution (bar chart)
- **Deliverable**: Dashboard matching Ahrefs Site Explorer

**Task 2.2: Backlink List with Advanced Filters** (3 days)
- Show all backlinks in table (virtual scrolling for 10K+ rows)
- Filters:
  - Dofollow/nofollow/both
  - DR range (0-20, 21-40, 41-60, 61-80, 81-100)
  - Link type (text, image, redirect, form)
  - First seen (last 7 days, last 30 days, last 3 months, all time)
  - Status (active, lost, broken)
  - Anchor text (exact match, contains, regex)
- Sorting: by DR, UR, first seen, last seen
- **Deliverable**: Can filter/sort 10K backlinks in <500ms

**Task 2.3: Anchor Text Analysis** (2 days)
- Extract and categorize anchor text:
  - Branded (contains brand name)
  - Exact match (target keyword)
  - Partial match (contains target keyword)
  - Naked URL (just URL)
  - Generic (click here, read more, etc.)
  - Image (alt text from image link)
- Show distribution chart
- Flag over-optimization (>30% exact match = risky)
- **Deliverable**: Anchor text analysis matching Ahrefs

### Phase 3: Advanced Features (Week 2)

**Task 3.1: Toxic Link Detection** (3 days)
- Implement spam score algorithm (0-100):
  - Domain age (<6 months = +15 spam score)
  - TLD (.xyz, .top, .tk = +10)
  - Thin content (<300 words = +10)
  - Exact match anchor over-optimization (>50% = +20)
  - Link velocity (gained >100 links in 1 day = +15)
  - PBN detection (IP address C-block clusters = +25)
- Flag toxic links (spam score >60)
- **Deliverable**: Toxic link detection with >90% accuracy

**Task 3.2: Competitor Link Gap Analysis** (3 days)
- Input: Your domain + up to 5 competitor domains
- Find backlinks competitors have but you don't
- Score opportunities:
  - High DR domains (80+ = priority)
  - Relevant topically (SEI-X integration)
  - Likely to accept guest posts (has /guest-post/, /contribute/)
- Output: List of 100+ link opportunities
- **Deliverable**: Link gap analysis matching Ahrefs

**Task 3.3: Historical Tracking & Link Velocity** (2 days)
- Track backlinks over time (daily snapshots)
- Detect new links (first_seen = today)
- Detect lost links (last_seen < 30 days ago)
- Calculate velocity: new/lost links per day/week/month
- Chart: Line graph showing net new links over 12 months
- **Deliverable**: Historical data with velocity tracking

### Phase 4: Outreach & Automation (Week 3)

**Task 4.1: Disavow File Generator** (1 day)
- Select toxic/unwanted links
- Generate disavow.txt file (Google format)
- Example:
  ```
  # Toxic links detected on 2025-11-27
  domain:spammy-site.com
  http://bad-link.com/page
  ```
- Download button
- **Deliverable**: GSC-compatible disavow file

**Task 4.2: Link Reclamation** (2 days)
- Find broken backlinks (status code 404, 410, 500)
- Suggest replacement:
  - Similar content on your site
  - Redirect old URL to new URL
- Generate outreach email (BACOWR integration):
  - "Hi [name], your link to [old_url] is broken. Please update to [new_url]."
- **Deliverable**: Automated link reclamation workflow

**Task 4.3: Link Monitoring & Alerts** (2 days)
- Email alerts:
  - New toxic links detected (spam score >60)
  - Lost high-value links (DR >70)
  - Spike in link velocity (>50 new links in 1 day = possible attack)
- Configure alert frequency (instant, daily, weekly)
- **Deliverable**: Proactive link monitoring

**Task 4.4: Bulk Domain Analysis** (1 day)
- Analyze up to 100 domains at once
- Background job processing (Bull queue)
- Show summary: domain, DR, referring domains, backlinks
- Export to CSV
- **Deliverable**: Bulk analysis for agencies managing multiple clients

### Phase 5: Testing & Polish (Week 3)

**Task 5.1: Unit Tests** (2 days)
- Test DR/UR calculation (10+ domains, compare with Ahrefs)
- Test toxic link detection (20+ test cases: spam vs legitimate)
- Test anchor text categorization (50+ samples)
- **Target**: >80% coverage for backlink module

**Task 5.2: Integration Tests** (2 days)
- Test Ahrefs API integration (mock responses)
- Test bulk domain analysis
- Test disavow file generation
- Test link gap analysis
- **Target**: All critical paths covered

**Task 5.3: E2E Tests** (1 day)
- Playwright: View backlinks → Filter by DR → Flag toxic links → Generate disavow file
- Test competitor link gap flow
- Test link reclamation workflow
- **Target**: 5+ critical user flows

**Task 5.4: Performance Testing** (1 day)
- Load test: 100 concurrent users analyzing domains
- Database query benchmarks (<500ms for backlink list)
- Test virtual scrolling with 10K+ rows
- **Target**: p95 <500ms, smooth scrolling

**Task 5.5: UI/UX Polish** (1 day)
- Loading states (skeleton loaders for dashboard)
- Empty states ("No backlinks found. Start building links!")
- Error states (Ahrefs API failures, rate limits)
- Responsive design (charts adapt to mobile)
- **Target**: Polished UI matching Ahrefs quality

---

## ✅ Definition of Done

Before marking this project as complete, verify ALL criteria:

### Functionality
- [ ] Backlink dashboard shows summary metrics (total, referring domains, DR, velocity)
- [ ] Domain Rating (DR) matches Ahrefs within ±3 points
- [ ] URL Rating (UR) calculated accurately
- [ ] Backlink list with 10+ filters (DR, dofollow/nofollow, date, status, anchor)
- [ ] Anchor text analysis with categorization (branded, exact, partial, naked, generic, image)
- [ ] Toxic link detection with spam score (>90% accuracy)
- [ ] Competitor link gap analysis (find opportunities)
- [ ] Historical tracking (new/lost links over 12 months)
- [ ] Disavow file generator (GSC-compatible format)
- [ ] Link reclamation workflow (find broken links, suggest replacements)
- [ ] Email alerts (toxic links, lost links, velocity spikes)
- [ ] Bulk domain analysis (100+ domains)
- [ ] Export functionality (CSV, Excel, disavow.txt)

### Performance
- [ ] API response time <500ms (p95)
- [ ] Backlink dashboard loads in <2s
- [ ] Virtual scrolling handles 10K+ rows smoothly
- [ ] Bulk analysis: 100 domains in <5 minutes
- [ ] Database queries all <500ms
- [ ] Load test passes: 100 concurrent users, no errors

### Quality
- [ ] Test coverage >25% (unit + integration + E2E)
- [ ] DR calculation tested against 100 domains (±3 points variance)
- [ ] Toxic link detector tested (>90% accuracy)
- [ ] All integration tests pass (Ahrefs API, bulk analysis, disavow file)
- [ ] All E2E tests pass (critical user flows)
- [ ] No TypeScript errors (`npm run type-check`)
- [ ] No linting errors (`npm run lint`)
- [ ] Code reviewed (at least 1 reviewer)

### User Experience
- [ ] Loading states implemented (skeleton loaders)
- [ ] Empty states implemented (helpful messages)
- [ ] Error states implemented (user-friendly error messages)
- [ ] Responsive design (works on mobile, tablet, desktop)
- [ ] Accessibility (ARIA labels, keyboard navigation)
- [ ] Performance feels instant (<100ms interactions)

### Documentation
- [ ] API endpoints documented (Swagger)
- [ ] DR/UR calculation explained (algorithm documentation)
- [ ] Toxic link detection explained (spam score factors)
- [ ] README updated with backlink analysis features
- [ ] Troubleshooting guide (Ahrefs API errors, rate limits)

---

## 📊 Success Metrics

After deployment, track these metrics:

- **Adoption**: >50% of users check backlinks within 30 days
- **Engagement**: Average 3+ competitor analyses per month
- **Accuracy**: User-reported DR accuracy >95%
- **Performance**: p95 response time <500ms
- **Error rate**: <0.1% (1 error per 1000 requests)
- **Toxic link detection**: User confirms >90% of flagged links as truly toxic

---

## 🚀 Deployment Plan

1. **Week 1 End**: Deploy data foundation to staging, test Ahrefs API integration
2. **Week 2 End**: Deploy core features to staging, beta test with 10 internal users
3. **Week 3 End**: Full production deployment with feature flag (enable for 10% of users)
4. **Week 4**: Monitor for 1 week, then 100% rollout

---

## 🔗 Dependencies

- **Ahrefs API** (required, ~$500/month for API access)
- **SEI-X** semantic analysis service (for topical relevance)
- **BACOWR** AI service (for outreach email generation)
- **Redis** (for caching Ahrefs responses)
- **Bull Queue** (for background jobs: bulk analysis, historical tracking)

---

## 📝 Notes

- Ahrefs charges $99-399/month, our $299 pricing is justified if we match core features + add AI
- Users will compare DR directly to Ahrefs, accuracy is critical
- Toxic link detection is subjective, allow users to override (whitelist good links)
- Link gap analysis is our killer feature for agencies (saves hours of manual work)

---

**Remember**: Ahrefs is the gold standard for backlink analysis. Match their core features, then differentiate with AI-powered outreach and automation.
