# PHASE 4: QC Validation - Quality Control & Publisher Profiling

**Status**: 🔴 TODO
**Priority**: 🟡 MEDIUM
**Branch**: `feature/qc-validation`

---

## 🎯 Overview

Integrate mcp-blcwrtr (Quality Control & Publisher Profiling) to validate content quality before publication and automatically profile publishers for better outreach targeting.

**What Makes This Special**:
- ✅ Pre-publication quality validation
- 📊 Automated publisher profiling
- 🎯 Editorial guideline matching
- 🔍 Content-publisher fit scoring
- 📈 Success probability prediction

**What Success Looks Like**:
- ✅ Content gets quality scores before sending
- ✅ Publisher profiles automatically created
- ✅ Fit scores help prioritize outreach
- ✅ Reduces rejection rate by 40%+
- ✅ Saves time on manual vetting

---

## 🤖 Recommended Model

**Primary**: Claude Sonnet (fast, straightforward integration)
**Why**: Similar to Phases 1-3, microservice integration
**Fallback**: Claude Haiku (if Sonnet busy)
**Estimated Tokens**: ~80k (medium complexity)

---

## 📊 Scope

- **Estimated LOC**: 11,000
  - Python Service (mcp-blcwrtr): 10,000 (existing)
  - NestJS Integration: 700
  - Frontend Components: 300
- **Estimated Time**: 3-4 days
- **Complexity**: Medium (microservice integration, validation logic)
- **Priority**: MEDIUM (enhances BACOWR, but not blocker)

---

## 🔗 Dependencies

**Must be complete first**:
- ✅ Phase 1: Critical Blockers
- 🔄 Phase 2: BACOWR Integration (works better with QC)

**Blocks these phases**:
- None (independent enhancement)

**Can run in parallel with**:
- Phase 3: SEI-X Integration
- Phase 5: Link Planning
- Phase 6: CSV Import

---

## 🏗️ Implementation Summary

### Day 1-2: Microservice Setup

**Setup mcp-blcwrtr service** (`services/qc-validator/`):
- FastAPI wrapper around existing code
- Quality scoring algorithms
- Publisher profiling system
- PostgreSQL for publisher database
- Redis for caching scores

**Key Endpoints**:
- `POST /validate` - Validate content quality
- `POST /publishers/profile` - Create publisher profile
- `POST /match` - Calculate content-publisher fit
- `GET /publishers/{id}` - Get publisher profile

### Day 3: NestJS Integration

**Create QCModule**:
- HTTP client for mcp-blcwrtr
- DTOs for validation requests
- Controller endpoints
- Service layer

**Integration with BACOWR**:
- Validate generated content before delivery
- Auto-suggest improvements
- Calculate fit scores

### Day 4: Frontend & Testing

**UI Components**:
- Quality validation dashboard
- Publisher profile viewer
- Content-publisher matching interface
- Improvement suggestions display

**Testing**:
- E2E validation flow
- Publisher profiling accuracy
- Fit score correlation with success

---

## ✅ Success Metrics

- ✅ Validation completes in < 2 seconds
- ✅ Quality scores align with manual review (>85% correlation)
- ✅ Publisher profiles are comprehensive
- ✅ Fit scores predict success (>70% accuracy)
- ✅ Rejection rate decreases by 40%+

---

**Makes outreach more effective!** ✅
