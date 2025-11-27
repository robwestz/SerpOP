# 🚀 SIE-X INTEGRATION UPGRADE PLAN
**Semantic Intelligence Engine X för SEO Intelligence Platform**

**Datum**: 2025-11-16
**Version**: 1.0
**Status**: Ready for Execution
**Estimerad tid**: 1 dag Claude Code credits
**Estimerad LOC**: 15,000-20,000 nya + 5,000 uppgraderade

---

## 📋 EXECUTIVE SUMMARY

Detta dokument beskriver hur **SIE-X (Semantic Intelligence Engine X)** ska integreras i SEO Intelligence Platform för att lyfta backlink-analysen från traditionell till semantisk nivå.

### 🎯 Mål

1. **Semantisk Backlink-analys**: Förstå topic relevance mellan publisher och target
2. **Keyword Extraction**: Extrahera semantiska keywords/entities från sidor
3. **Topic Clustering**: Gruppera keywords i semantiska kluster
4. **Content Gap Analysis**: Identifiera vad som saknas i content
5. **Bridge Finding**: Hitta semantiska bryggor mellan publisher och target för naturliga backlinks
6. **Anchor Text Intelligence**: Generera semantiskt optimerade anchor texts

### 📊 Nulägesanalys

**✅ Vad vi HAR (Befintligt)**:
- ✅ Backend backlink analysis (NestJS TypeScript)
- ✅ Quality scoring (DA, PA, TrustFlow)
- ✅ Toxic link detection
- ✅ Anchor text classification
- ✅ Link velocity tracking
- ✅ ML Service (Python FastAPI)
- ✅ Topic extraction (basic)
- ✅ Intent classification (basic)

**❌ Vad vi SAKNAR (SIE-X kommer fixa)**:
- ❌ Semantisk keyword extraction med embeddings
- ❌ Topic clustering med graph algorithms
- ❌ Content gap analysis mellan publisher/target
- ❌ Semantic bridge finding
- ❌ Advanced anchor text generation
- ❌ SERP alignment analysis
- ❌ Entity relationship mapping

---

## 🏗️ ARKITEKTUR ÖVERSIKT

### Nuvarande Stack
```
Backend (NestJS/TypeScript)
├── backlink-analysis/ (existing)
├── backlinks/ (existing)
└── ml-service (Python) (existing)

Frontend (Next.js/React)
└── backlinks/ (existing)
```

### Ny SIE-X Stack
```
Backend
├── sie-x/ (NEW - TypeScript wrapper)
│   ├── sie-x.module.ts
│   ├── sie-x.service.ts
│   ├── semantic-analyzer.service.ts
│   └── dto/
└── ml-service
    └── sie_x/ (NEW - Python core)
        ├── core/
        │   ├── simple_engine.py
        │   ├── models.py
        │   └── extractors.py
        ├── transformers/
        │   ├── seo_transformer.py
        │   └── backlink_transformer.py
        ├── integrations/
        │   └── backlink_adapter.py
        └── api/
            └── routes.py
```

---

## 📁 FILSTRUKTUR - DETALJERAD

### **GRUPP A: Core SIE-X Engine (Python)**
Dessa filer är hjärtat av SIE-X och ska skapas från scratch.

#### 1. Core Files (Highest Priority)
```
ml-service/app/sie_x/core/
├── models.py                    (Pydantic models)       ~200 LOC
├── simple_engine.py             (Main extraction)       ~300 LOC
├── extractors.py                (Candidates)            ~200 LOC
└── __init__.py                                          ~10 LOC
```

#### 2. Transformer Files
```
ml-service/app/sie_x/transformers/
├── seo_transformer.py           (SEO intelligence)      ~400 LOC
├── backlink_transformer.py      (Backlink analysis)     ~350 LOC
└── __init__.py                                          ~10 LOC
```

#### 3. Integration Layer
```
ml-service/app/sie_x/integrations/
├── backlink_adapter.py          (Connect to existing)   ~300 LOC
├── serp_analyzer.py             (SERP analysis)         ~250 LOC
└── __init__.py                                          ~10 LOC
```

#### 4. API Layer
```
ml-service/app/sie_x/api/
├── routes.py                    (FastAPI endpoints)     ~200 LOC
├── schemas.py                   (Request/Response)      ~150 LOC
└── __init__.py                                          ~10 LOC
```

### **GRUPP B: Backend Integration (TypeScript)**
Dessa filer integrerar SIE-X med befintlig NestJS backend.

#### 5. NestJS Module
```
backend/src/modules/sie-x/
├── sie-x.module.ts              (Module definition)     ~80 LOC
├── sie-x.service.ts             (HTTP client wrapper)   ~200 LOC
├── semantic-analyzer.service.ts (High-level API)        ~250 LOC
├── dto/
│   ├── analyze-semantics.dto.ts                         ~100 LOC
│   └── semantic-response.dto.ts                         ~80 LOC
└── interfaces/
    └── sie-x.interface.ts                               ~100 LOC
```

### **GRUPP C: Backlink Enhancements**
Uppgradera befintliga backlink-filer med SIE-X.

#### 6. Enhanced Backlink Analysis
```
backend/src/modules/backlink-analysis/
├── backlink-quality-analyzer.service.ts (UPGRADE +~200 LOC)
├── semantic-backlink-analyzer.service.ts (NEW ~300 LOC)
└── backlink-opportunity-finder.service.ts (NEW ~400 LOC)
```

### **GRUPP D: Demo & SDK**
För att visa värdet och göra det lätt att använda.

#### 7. Demo Files
```
demos/sie-x/
├── quickstart.py                (Python demo)           ~150 LOC
├── semantic-backlink-demo.ts    (TypeScript demo)       ~200 LOC
└── index.html                   (Web demo)              ~250 LOC
```

#### 8. SDK Client
```
sdks/python/seo_platform/sie_x/
├── client.py                    (Python SDK)            ~200 LOC
└── __init__.py                                          ~10 LOC
```

### **GRUPP E: Infrastructure**
Docker, dependencies, konfiguration.

#### 9. Configuration
```
ml-service/
├── requirements.txt             (UPGRADE +5 deps)
└── Dockerfile                   (UPGRADE)

docker-compose.yml               (UPGRADE add SIE-X service)
```

---

## 🎯 EXECUTION PLAN - PARALLEL CLAUDE CODE SESSIONS

### **SESSION STRUKTUR**

Kör **8 parallella Claude Code sessions** för maximal effektivitet:

```
┌─────────────────────────────────────────────────────────┐
│  SESSION 1-4: Skapa NYA filer (GRUPP A-B)              │
│  SESSION 5-6: Uppgradera BEFINTLIGA (GRUPP C)          │
│  SESSION 7-8: Demo & Infrastructure (GRUPP D-E)         │
└─────────────────────────────────────────────────────────┘
```

---

## 📝 CLAUDE CODE PROMPTS - KOMPLETT PROMPT PACK

### **SESSION 1: Core SIE-X Models & Engine**
**Branch**: `feature/sie-x-core`

#### INTRO PROMPT
```markdown
You are building SIE-X (Semantic Intelligence Engine X) - a semantic keyword extraction system
for SEO Intelligence Platform.

This session creates the CORE ENGINE (Python).

PROJECT CONTEXT:
- Platform: SEO Intelligence Platform (173k LOC)
- Backend: NestJS TypeScript
- ML Service: Python FastAPI (existing at ml-service/app/)
- Task: Add semantic analysis for backlink intelligence

WHAT TO CREATE IN THIS SESSION:
1. ml-service/app/sie_x/core/models.py
2. ml-service/app/sie_x/core/simple_engine.py
3. ml-service/app/sie_x/core/extractors.py
4. ml-service/app/sie_x/core/__init__.py

REQUIREMENTS:
- Use sentence-transformers (all-MiniLM-L6-v2)
- Use spaCy (en_core_web_sm)
- Use NetworkX for graph algorithms
- Implement semantic keyword extraction with embeddings
- PageRank-based ranking
- Return structured Keyword objects

START HERE ↓
```

#### PROMPT 1A: Core Models
```markdown
FOCUS FILE: ml-service/app/sie_x/core/models.py

Create Pydantic models for SIE-X.

MODELS TO CREATE:
1. Keyword:
   - text: str
   - score: float (0-1)
   - type: str (NER type: PERSON, ORG, LOC, CONCEPT)
   - count: int = 1
   - confidence: float = 1.0
   - positions: List[Tuple[int, int]] = []
   - metadata: Dict[str, Any] = {}

2. ExtractionOptions:
   - top_k: int = 10
   - min_confidence: float = 0.3
   - include_entities: bool = True
   - include_concepts: bool = True
   - language: str = "en"

3. ExtractionRequest:
   - text: str (max 10000 chars)
   - url: Optional[str] = None
   - mode: str = "analyze"  # analyze, publisher, target
   - options: Optional[ExtractionOptions] = None

4. ExtractionResponse:
   - keywords: List[Keyword]
   - processing_time: float
   - version: str = "1.0.0"
   - metadata: Dict[str, Any] = {}

IMPLEMENTATION:
- Add field validators (score 0-1, confidence 0-1)
- Add JSON schema examples in docstrings
- Custom __str__ for Keyword
- Config for JSON serialization

EXPECTED OUTPUT: Complete models.py (~200 lines)
```

#### PROMPT 1B: Simple Engine
```markdown
FOCUS FILE: ml-service/app/sie_x/core/simple_engine.py

Create the CORE extraction engine.

IMPORTS NEEDED:
- spacy
- sentence_transformers
- networkx
- numpy
- from .models import Keyword, ExtractionOptions

CLASS: SimpleSemanticEngine

METHODS:
1. __init__(model_name: str = "sentence-transformers/all-MiniLM-L6-v2")
   - Load SentenceTransformer
   - Load spacy.load("en_core_web_sm")
   - Initialize embedding_cache = {}

2. extract(text: str, top_k: int = 10, min_confidence: float = 0.3) -> List[Keyword]:
   - Generate candidates (NER + noun phrases)
   - Create embeddings (with caching)
   - Build similarity graph
   - Run PageRank
   - Return top-k Keywords

3. _generate_candidates(text: str) -> Dict[str, Keyword]:
   - Use spaCy for NER
   - Extract noun chunks
   - Return dict of normalized_text -> Keyword

4. _get_embeddings(texts: List[str]) -> np.ndarray:
   - Batch embed with caching
   - Check cache first

5. _build_graph(keywords: List[Keyword], embeddings: np.ndarray) -> nx.Graph:
   - Create weighted graph
   - Edges = cosine similarity > 0.3

6. _rank_keywords(graph: nx.Graph, keywords: List[Keyword]) -> List[Keyword]:
   - PageRank + frequency weighting
   - Sort by combined score

IMPLEMENTATION DETAILS:
- Cache embeddings by hash(text)
- Handle empty text gracefully
- Add logging throughout
- Keep under 300 lines
- Add comprehensive docstrings

EXPECTED OUTPUT: Working simple_engine.py that extracts semantic keywords
```

#### PROMPT 1C: Extractors
```markdown
FOCUS FILE: ml-service/app/sie_x/core/extractors.py

Create utility functions for candidate extraction.

CLASSES:
1. CandidateExtractor:
   - extract_entities(doc) -> List[Tuple[str, str]]
   - extract_noun_phrases(doc) -> List[str]
   - extract_key_phrases(text: str) -> List[str]
   - normalize_text(text: str) -> str

2. TermFilter:
   - is_valid(term: str) -> bool
   - filter_candidates(candidates: List[str]) -> List[str]

IMPLEMENTATION:
- Handle edge cases
- Filter noise (numbers, special chars)
- Keep meaningful phrases
- ~200 lines

EXPECTED OUTPUT: Complete extractors.py
```

---

### **SESSION 2: SEO & Backlink Transformers**
**Branch**: `feature/sie-x-transformers`

#### INTRO PROMPT
```markdown
You are building SIE-X TRANSFORMERS - specialized semantic analyzers for SEO and backlinks.

SESSION FOCUS: Create transformer layer that adds SEO intelligence to SIE-X core.

DEPENDENCIES:
- Session 1 files (models.py, simple_engine.py, extractors.py) are complete
- You can import from sie_x.core

WHAT TO CREATE:
1. ml-service/app/sie_x/transformers/seo_transformer.py
2. ml-service/app/sie_x/transformers/backlink_transformer.py
3. ml-service/app/sie_x/transformers/__init__.py

START HERE ↓
```

#### PROMPT 2A: SEO Transformer
```markdown
FOCUS FILE: ml-service/app/sie_x/transformers/seo_transformer.py

Create SEO-specific transformer that wraps SimpleSemanticEngine.

CLASS: SEOTransformer

PURPOSE: Analyze pages for SEO with focus on:
- Entity extraction
- Topic clustering
- Content gaps
- SERP alignment

METHODS:
1. analyze_publisher(text: str, keywords: List[Keyword], url: str) -> Dict:
   Returns:
   - entities: List of primary entities
   - topics: List of topic clusters
   - content_type: Classification (news, blog, product, etc)
   - authority_signals: Domain authority indicators
   - link_placement_spots: Suggested areas for links
   - semantic_themes: High-level themes
   - concept_graph: Relationships between concepts

2. analyze_target(text: str, keywords: List[Keyword], url: str, serp_context: Dict) -> Dict:
   Returns:
   - primary_entities: Top entities
   - target_topics: Main topics
   - content_gaps: Missing topics vs SERP
   - serp_alignment: How well aligned with SERP
   - anchor_candidates: Suggested anchor texts
   - anchor_risk_scores: Over-optimization risk
   - key_concepts: Core concepts
   - semantic_clusters: Grouped keywords

3. find_bridge_topics(publisher_analysis: Dict, target_analysis: Dict) -> List[Dict]:
   Returns list of semantic bridges with:
   - publisher_topic
   - target_topic
   - similarity score
   - bridge_type
   - content_angle suggestion

4. generate_content_brief(bridge: Dict, publisher: Dict, target: Dict) -> Dict:
   Returns:
   - primary_topic
   - must_mention_entities
   - context_entities
   - semantic_keywords
   - content_gaps_to_fill
   - tone_alignment

IMPLEMENTATION:
- Use clustering (DBSCAN or KMeans)
- Calculate topic similarity with cosine
- ~400 lines
- Comprehensive docstrings

EXPECTED OUTPUT: Production-ready seo_transformer.py
```

#### PROMPT 2B: Backlink Transformer
```markdown
FOCUS FILE: ml-service/app/sie_x/transformers/backlink_transformer.py

Create backlink-specific semantic analyzer.

CLASS: BacklinkTransformer

PURPOSE: Semantic analysis specifically for backlink opportunities.

METHODS:
1. analyze_backlink_opportunity(
   publisher_url: str,
   publisher_text: str,
   target_url: str,
   target_text: str,
   serp_data: Optional[Dict] = None
) -> Dict:
   Returns:
   - relevance_score: 0-100
   - topic_alignment: How well topics match
   - semantic_distance: Embedding distance
   - bridge_opportunities: List of connection points
   - anchor_suggestions: Top 10 anchor texts
   - risk_assessment: Over-optimization risk
   - naturalness_score: How natural the link would be

2. score_anchor_text(
   anchor: str,
   publisher_keywords: List[Keyword],
   target_keywords: List[Keyword]
) -> Dict:
   Returns:
   - relevance: 0-1
   - risk: 0-1 (over-optimization)
   - type: exact/partial/branded/generic
   - suggestions: Alternative anchors

3. find_optimal_placement(
   publisher_text: str,
   target_topic: str,
   keywords: List[Keyword]
) -> List[Dict]:
   Returns list of placement spots with:
   - paragraph_index
   - sentence
   - relevance_score
   - context

IMPLEMENTATION:
- Use sentence embeddings for placement
- Calculate semantic similarity
- ~350 lines

EXPECTED OUTPUT: Complete backlink_transformer.py
```

---

### **SESSION 3: Integration Layer**
**Branch**: `feature/sie-x-integration`

#### INTRO PROMPT
```markdown
You are creating the INTEGRATION LAYER for SIE-X.

SESSION FOCUS: Connect SIE-X to existing backlink analysis system.

EXISTING CODE TO INTEGRATE WITH:
- backend/src/modules/backlink-analysis/backlink-quality-analyzer.service.ts
- backend/src/modules/backlink-analysis/entities/backlink-analysis.entity.ts

WHAT TO CREATE:
1. ml-service/app/sie_x/integrations/backlink_adapter.py
2. ml-service/app/sie_x/integrations/serp_analyzer.py
3. ml-service/app/sie_x/integrations/__init__.py

START HERE ↓
```

#### PROMPT 3A: Backlink Adapter
```markdown
FOCUS FILE: ml-service/app/sie_x/integrations/backlink_adapter.py

Create adapter to integrate SIE-X with existing backlink system.

CLASS: BacklinkAdapter

DEPENDENCIES:
- from ..core.simple_engine import SimpleSemanticEngine
- from ..transformers.seo_transformer import SEOTransformer
- from ..transformers.backlink_transformer import BacklinkTransformer

METHODS:
1. __init__():
   - Initialize all engines/transformers

2. async enhance_backlink_analysis(
   source_url: str,
   source_text: str,
   target_url: str,
   target_text: str,
   existing_analysis: Dict
) -> Dict:
   Returns existing_analysis enhanced with:
   - semantic_relevance
   - topic_clusters
   - content_gaps
   - anchor_suggestions
   - bridge_topics
   - naturalness_score

3. async analyze_publisher_page(url: str, text: str) -> Dict:
   Full publisher analysis

4. async analyze_target_page(url: str, text: str, serp_context: Dict) -> Dict:
   Full target analysis

5. async find_backlink_opportunities(
   publisher_analysis: Dict,
   target_analysis: Dict
) -> List[Dict]:
   Returns scored opportunities

INTEGRATION POINTS:
This will be called from:
- BacklinkQualityAnalyzerService (TypeScript)
- Via HTTP to ml-service

EXPECTED OUTPUT: Complete backlink_adapter.py (~300 lines)
```

#### PROMPT 3B: SERP Analyzer
```markdown
FOCUS FILE: ml-service/app/sie_x/integrations/serp_analyzer.py

Create SERP semantic analyzer.

CLASS: SERPAnalyzer

PURPOSE: Analyze SERP results to understand topic landscape.

METHODS:
1. analyze_serp_results(
   query: str,
   results: List[Dict]  # title, snippet, url
) -> Dict:
   Returns:
   - dominant_topics: Top 5 topics
   - entity_distribution: Common entities
   - intent_classification: informational/commercial/etc
   - content_gaps: Underserved topics
   - ranking_patterns: Common characteristics

2. calculate_serp_alignment(
   page_keywords: List[Keyword],
   serp_topics: List[str]
) -> float:
   Returns 0-100 score

EXPECTED OUTPUT: Complete serp_analyzer.py (~250 lines)
```

---

### **SESSION 4: API Layer**
**Branch**: `feature/sie-x-api`

#### INTRO PROMPT
```markdown
You are creating the FastAPI endpoints for SIE-X.

SESSION FOCUS: Expose SIE-X functionality via REST API.

EXISTING:
- ml-service/app/main.py (FastAPI app exists)
- You will add new router

WHAT TO CREATE:
1. ml-service/app/sie_x/api/routes.py
2. ml-service/app/sie_x/api/schemas.py
3. ml-service/app/sie_x/api/__init__.py

Then UPDATE:
4. ml-service/app/main.py (add router)

START HERE ↓
```

#### PROMPT 4A: API Routes
```markdown
FOCUS FILE: ml-service/app/sie_x/api/routes.py

Create FastAPI routes for SIE-X.

ENDPOINTS:
1. POST /sie-x/extract
   - Extract keywords from text
   - Body: {text, url?, options?}
   - Returns: ExtractionResponse

2. POST /sie-x/analyze/publisher
   - Analyze publisher page
   - Body: {url, text}
   - Returns: PublisherAnalysis

3. POST /sie-x/analyze/target
   - Analyze target page
   - Body: {url, text, serp_context?}
   - Returns: TargetAnalysis

4. POST /sie-x/backlink/opportunity
   - Analyze backlink opportunity
   - Body: {publisher_url, publisher_text, target_url, target_text}
   - Returns: OpportunityAnalysis

5. POST /sie-x/backlink/bridge
   - Find semantic bridges
   - Body: {publisher_analysis, target_analysis}
   - Returns: List[Bridge]

6. POST /sie-x/anchor/generate
   - Generate anchor text suggestions
   - Body: {publisher_keywords, target_keywords, target_url}
   - Returns: List[AnchorSuggestion]

7. GET /sie-x/health
   - Health check
   - Returns: {status, models_loaded}

IMPLEMENTATION:
- Use existing pattern from ml-service
- Async endpoints
- Proper error handling
- ~200 lines

EXPECTED OUTPUT: Complete routes.py
```

#### PROMPT 4B: API Schemas
```markdown
FOCUS FILE: ml-service/app/sie_x/api/schemas.py

Create Pydantic schemas for API.

SCHEMAS:
1. ExtractRequest
2. PublisherAnalysisRequest
3. TargetAnalysisRequest
4. OpportunityAnalysisRequest
5. BridgeRequest
6. AnchorGenerationRequest
7. All corresponding Response schemas

EXPECTED OUTPUT: Complete schemas.py (~150 lines)
```

---

### **SESSION 5: Backend NestJS Integration**
**Branch**: `feature/sie-x-backend`

#### INTRO PROMPT
```markdown
You are creating NestJS TypeScript integration for SIE-X.

SESSION FOCUS: Create TypeScript wrapper that calls SIE-X Python API.

EXISTING:
- backend/src/modules/backlink-analysis/
- ml-service with SIE-X API (created in previous sessions)

WHAT TO CREATE:
1. backend/src/modules/sie-x/sie-x.module.ts
2. backend/src/modules/sie-x/sie-x.service.ts
3. backend/src/modules/sie-x/semantic-analyzer.service.ts
4. backend/src/modules/sie-x/dto/*.dto.ts
5. backend/src/modules/sie-x/interfaces/*.interface.ts

START HERE ↓
```

#### PROMPT 5: NestJS Module
```markdown
CREATE COMPLETE MODULE: backend/src/modules/sie-x/

1. sie-x.module.ts:
   - Define module
   - Import HttpModule
   - Provide SieXService, SemanticAnalyzerService

2. sie-x.service.ts:
   - HTTP client wrapper for ml-service/sie-x API
   - Methods matching Python API endpoints
   - Error handling
   - Retry logic

3. semantic-analyzer.service.ts:
   - High-level semantic analysis API
   - Used by other modules
   - Methods:
     * analyzePublisher()
     * analyzeTarget()
     * findBacklinkOpportunities()
     * generateAnchorTexts()

4. dto/analyze-semantics.dto.ts:
   - Request DTOs
   - Validation

5. dto/semantic-response.dto.ts:
   - Response DTOs

6. interfaces/sie-x.interface.ts:
   - TypeScript interfaces matching Python models

IMPLEMENTATION:
- Follow existing NestJS patterns in project
- Use class-validator for DTOs
- Add comprehensive JSDoc comments
- ~800 lines total

EXPECTED OUTPUT: Complete working NestJS module
```

---

### **SESSION 6: Enhance Existing Backlink Analysis**
**Branch**: `feature/enhance-backlink-analysis`

#### INTRO PROMPT
```markdown
You are UPGRADING existing backlink analysis with SIE-X semantic intelligence.

SESSION FOCUS: Add semantic analysis to existing backlink system.

EXISTING FILES TO UPGRADE:
- backend/src/modules/backlink-analysis/backlink-quality-analyzer.service.ts

NEW FILES TO CREATE:
- backend/src/modules/backlink-analysis/semantic-backlink-analyzer.service.ts
- backend/src/modules/backlink-analysis/backlink-opportunity-finder.service.ts

START HERE ↓
```

#### PROMPT 6A: Upgrade Quality Analyzer
```markdown
FOCUS FILE: backend/src/modules/backlink-analysis/backlink-quality-analyzer.service.ts

UPGRADE TASK: Add semantic analysis to existing quality analyzer.

CHANGES TO MAKE:
1. Inject SemanticAnalyzerService (from sie-x module)

2. Update analyzeBacklink() method:
   - After existing analysis, call semantic analyzer
   - Add fields to BacklinkAnalysis:
     * semanticRelevance: number
     * topicClusters: string[]
     * contentGaps: string[]
     * anchorSuggestions: string[]
     * bridgeTopics: string[]
     * naturalnessScore: number

3. Update getBacklinkProfile():
   - Add semantic metrics to profile
   - Include topic distribution
   - Include semantic quality score

4. Add new method: analyzeSemanticOpportunities():
   - Find semantic backlink opportunities
   - Score by relevance + naturalness

IMPLEMENTATION:
- Keep existing code intact
- Add semantic layer on top
- ~200 lines added

EXPECTED OUTPUT: Enhanced backlink-quality-analyzer.service.ts
```

#### PROMPT 6B: Semantic Backlink Analyzer
```markdown
FOCUS FILE: backend/src/modules/backlink-analysis/semantic-backlink-analyzer.service.ts

CREATE NEW SERVICE: Dedicated semantic analysis for backlinks.

CLASS: SemanticBacklinkAnalyzerService

METHODS:
1. analyzeSemanticRelevance(
   sourceUrl: string,
   sourceContent: string,
   targetUrl: string,
   targetContent: string
): Promise<SemanticRelevanceAnalysis>
   Returns:
   - relevanceScore: number (0-100)
   - topicAlignment: TopicAlignment[]
   - sharedEntities: Entity[]
   - semanticDistance: number
   - confidenceLevel: 'high' | 'medium' | 'low'

2. findTopicBridges(
   publisherAnalysis: PublisherAnalysis,
   targetAnalysis: TargetAnalysis
): Promise<TopicBridge[]>
   Returns bridges with content angles

3. scoreAnchorTextNaturalness(
   anchorText: string,
   publisherContext: string,
   targetContext: string
): Promise<NaturalnessScore>
   Returns:
   - score: number (0-100)
   - riskLevel: 'low' | 'medium' | 'high'
   - suggestions: string[]

EXPECTED OUTPUT: Complete semantic-backlink-analyzer.service.ts (~300 lines)
```

#### PROMPT 6C: Opportunity Finder
```markdown
FOCUS FILE: backend/src/modules/backlink-analysis/backlink-opportunity-finder.service.ts

CREATE NEW SERVICE: Find backlink opportunities using semantic analysis.

CLASS: BacklinkOpportunityFinderService

METHODS:
1. findOpportunities(
   targetUrl: string,
   targetContent: string,
   potentialPublishers: PublisherCandidate[]
): Promise<BacklinkOpportunity[]>
   Returns ranked opportunities

2. scoreOpportunity(
   publisher: PublisherCandidate,
   target: TargetPage
): Promise<OpportunityScore>
   Scores based on:
   - Semantic relevance
   - Topic alignment
   - Authority
   - Naturalness
   - Competition

3. generateOutreachBrief(
   opportunity: BacklinkOpportunity
): Promise<OutreachBrief>
   Returns:
   - pitch_angle: string
   - content_suggestions: string[]
   - anchor_recommendations: string[]
   - placement_suggestions: string[]

EXPECTED OUTPUT: Complete backlink-opportunity-finder.service.ts (~400 lines)
```

---

### **SESSION 7: Demo & Documentation**
**Branch**: `feature/sie-x-demo`

#### INTRO PROMPT
```markdown
You are creating DEMOS and DOCUMENTATION for SIE-X.

SESSION FOCUS: Make SIE-X easy to understand and use.

WHAT TO CREATE:
1. demos/sie-x/quickstart.py
2. demos/sie-x/semantic-backlink-demo.ts
3. demos/sie-x/index.html
4. docs/SIE-X_GUIDE.md

START HERE ↓
```

#### PROMPT 7: Create Demos
```markdown
CREATE COMPLETE DEMO SUITE:

1. demos/sie-x/quickstart.py:
   - Python demo showing keyword extraction
   - Publisher/target analysis
   - Bridge finding
   - Usage examples
   - ~150 lines

2. demos/sie-x/semantic-backlink-demo.ts:
   - TypeScript demo using NestJS client
   - Full backlink opportunity analysis workflow
   - ~200 lines

3. demos/sie-x/index.html:
   - Web UI demo (no build required)
   - Interactive keyword extraction
   - Visualize topics and bridges
   - Uses Alpine.js or vanilla JS
   - ~300 lines

4. docs/SIE-X_GUIDE.md:
   - Complete usage guide
   - API documentation
   - Integration examples
   - Architecture diagram
   - ~500 lines

EXPECTED OUTPUT: Complete demo suite that shows SIE-X value
```

---

### **SESSION 8: Infrastructure & Deployment**
**Branch**: `feature/sie-x-infrastructure`

#### INTRO PROMPT
```markdown
You are setting up INFRASTRUCTURE for SIE-X.

SESSION FOCUS: Make SIE-X deployable and production-ready.

WHAT TO UPDATE:
1. ml-service/requirements.txt
2. ml-service/Dockerfile
3. docker-compose.yml
4. .env.example

WHAT TO CREATE:
5. ml-service/app/sie_x/config.py
6. scripts/setup-sie-x.sh
7. tests/sie-x/

START HERE ↓
```

#### PROMPT 8: Infrastructure Setup
```markdown
UPDATE AND CREATE INFRASTRUCTURE FILES:

1. ml-service/requirements.txt:
   ADD:
   - sentence-transformers==2.2.2
   - spacy==3.5.3
   - networkx==3.1
   - scikit-learn==1.3.0

2. ml-service/Dockerfile:
   ADD after pip install:
   - python -m spacy download en_core_web_sm

3. docker-compose.yml:
   ENSURE ml-service has enough memory (4GB+)

4. ml-service/app/sie_x/config.py:
   - Configuration class
   - Model paths
   - Cache settings

5. scripts/setup-sie-x.sh:
   - Download models
   - Setup environment
   - Run tests

6. tests/sie-x/:
   - Unit tests for core engine
   - Integration tests for API
   - ~500 lines total

EXPECTED OUTPUT: Production-ready infrastructure
```

---

## 🔄 WORKFLOW - STEP-BY-STEP

### **Förberedelser (5 min)**
```bash
cd /home/user/seo-intelligence-platform

# Skapa branches för varje session
git checkout -b feature/sie-x-core
git checkout main
git checkout -b feature/sie-x-transformers
git checkout main
git checkout -b feature/sie-x-integration
git checkout main
git checkout -b feature/sie-x-api
git checkout main
git checkout -b feature/sie-x-backend
git checkout main
git checkout -b feature/enhance-backlink-analysis
git checkout main
git checkout -b feature/sie-x-demo
git checkout main
git checkout -b feature/sie-x-infrastructure
git checkout main
```

### **Execution (Parallellt)**

#### **Wave 1: Core Foundation (Sessions 1-4)**
Starta 4 Claude Code-flikar samtidigt:
```
Tab 1: Session 1 (Core)
Tab 2: Session 2 (Transformers)
Tab 3: Session 3 (Integration)
Tab 4: Session 4 (API)
```

**Förväntad tid**: 2-3 timmar
**Output**: ~2,500 lines Python kod (SIE-X core)

#### **Wave 2: Backend Integration (Sessions 5-6)**
```
Tab 5: Session 5 (NestJS module)
Tab 6: Session 6 (Enhance backlink)
```

**Förväntad tid**: 2-3 timmar
**Output**: ~1,300 lines TypeScript kod

#### **Wave 3: Demo & Deploy (Sessions 7-8)**
```
Tab 7: Session 7 (Demos)
Tab 8: Session 8 (Infrastructure)
```

**Förväntad tid**: 1-2 timmar
**Output**: Demos + deployment setup

### **Integration & Testing (Efter alla sessions)**
```bash
# Merge alla branches
git checkout main
git merge feature/sie-x-core
git merge feature/sie-x-transformers
git merge feature/sie-x-integration
git merge feature/sie-x-api
git merge feature/sie-x-backend
git merge feature/enhance-backlink-analysis
git merge feature/sie-x-demo
git merge feature/sie-x-infrastructure

# Test
docker-compose up --build

# Run demos
python demos/sie-x/quickstart.py
```

---

## 📊 FÖRVÄNTADE RESULTAT

### **LOC Summary**
```
Python (ml-service/app/sie_x/):
├── core/               ~   710 LOC
├── transformers/       ~   760 LOC
├── integrations/       ~   550 LOC
└── api/                ~   360 LOC
                        ─────────────
                        ~ 2,380 LOC (New Python)

TypeScript (backend/src/modules/sie-x/):
├── Module & Services   ~   530 LOC
├── DTOs & Interfaces   ~   280 LOC
└── Enhanced Backlink   ~   900 LOC
                        ─────────────
                        ~ 1,710 LOC (New TypeScript)

Demos & Docs:
├── Python demo         ~   150 LOC
├── TypeScript demo     ~   200 LOC
├── Web demo            ~   300 LOC
└── Documentation       ~   500 LOC
                        ─────────────
                        ~ 1,150 LOC (Demos)

Tests:
└── Unit + Integration  ~   500 LOC

TOTAL NEW CODE:         ~ 5,740 LOC
TOTAL UPGRADED:         ~   200 LOC
═══════════════════════════════════
GRAND TOTAL:            ~ 5,940 LOC
```

### **Feature Capabilities**
Efter implementation kan systemet:

✅ **Semantic Keyword Extraction**
- Extrahera semantiska keywords med sentence-transformers
- NER + concept extraction
- Graph-based ranking

✅ **Topic Clustering**
- Gruppera keywords i semantiska kluster
- Identifiera huvudteman

✅ **Publisher/Target Analysis**
- Analysera publisher-sidor för backlink-möjligheter
- Analysera target-sidor för SEO gaps
- Jämföra med SERP

✅ **Bridge Finding**
- Hitta semantiska kopplingar mellan publisher och target
- Föreslå content angles

✅ **Anchor Text Intelligence**
- Generera semantiskt optimerade anchor texts
- Risk-bedömning för över-optimering
- Naturalness scoring

✅ **Backlink Opportunity Scoring**
- Semantisk relevans
- Topic alignment
- Natural fit assessment

---

## 🎯 SUCCESS METRICS

### **Technical Metrics**
- [ ] All 8 sessions completed
- [ ] All tests passing
- [ ] Docker builds successfully
- [ ] API responds < 500ms (p95)
- [ ] Python test coverage > 80%
- [ ] TypeScript test coverage > 70%

### **Functional Metrics**
- [ ] Can extract keywords from text
- [ ] Can analyze publisher pages
- [ ] Can analyze target pages
- [ ] Can find semantic bridges
- [ ] Can generate anchor texts
- [ ] Can score backlink opportunities

### **Integration Metrics**
- [ ] SIE-X integrates with existing backlink analysis
- [ ] Existing backlink endpoints enhanced with semantic data
- [ ] Demo works end-to-end
- [ ] Documentation complete

---

## 🚨 RISK MITIGATION

### **Potential Issues**

1. **Model Download Failures**
   - **Risk**: sentence-transformers or spaCy models fail to download
   - **Mitigation**: Pre-download models in Dockerfile, add retry logic

2. **Memory Issues**
   - **Risk**: Embeddings consume too much RAM
   - **Mitigation**: Use smaller model (all-MiniLM-L6-v2 vs all-mpnet-base-v2), implement LRU cache

3. **Performance Bottlenecks**
   - **Risk**: Embedding generation too slow
   - **Mitigation**: Batch processing, caching, async processing

4. **Integration Conflicts**
   - **Risk**: Parallel sessions create merge conflicts
   - **Mitigation**: Clear file ownership per session, merge in order

---

## 📞 NEXT STEPS

### **Immediate Actions**

1. **Read this document carefully**
2. **Set up 8 Claude Code tabs**
3. **Create all feature branches**
4. **Start Session 1-4 in parallel** (Wave 1)
5. **Monitor progress and merge**
6. **Continue with Wave 2 and 3**

### **After Completion**

1. **Test everything**
2. **Run demos**
3. **Create PR to main**
4. **Deploy to staging**
5. **Measure performance**
6. **Iterate based on feedback**

---

## 📚 APPENDIX

### **A. Dependency Versions**
```
# Python
sentence-transformers==2.2.2
spacy==3.5.3
networkx==3.1
scikit-learn==1.3.0
numpy==1.24.4

# TypeScript (package.json)
@nestjs/common==^10.0.0
@nestjs/axios==^3.0.0
```

### **B. Useful Commands**
```bash
# Test Python SIE-X
cd ml-service
python -m pytest tests/sie-x/

# Test TypeScript
cd backend
npm test -- --testPathPattern=sie-x

# Run full stack
docker-compose up

# Run specific demo
python demos/sie-x/quickstart.py

# Check API health
curl http://localhost:8001/sie-x/health
```

### **C. Architecture Diagram**
```
┌─────────────────────────────────────────────────────────────┐
│                      Frontend (Next.js)                      │
│                  Enhanced Backlink UI                        │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ↓
┌─────────────────────────────────────────────────────────────┐
│                   Backend (NestJS)                           │
│  ┌────────────────────────────────────────────────────┐     │
│  │  Backlink Analysis Module                          │     │
│  │  ├── BacklinkQualityAnalyzer (enhanced)            │     │
│  │  ├── SemanticBacklinkAnalyzer (NEW)                │     │
│  │  └── BacklinkOpportunityFinder (NEW)               │     │
│  └────────────────────┬───────────────────────────────┘     │
│                       │                                      │
│  ┌────────────────────┴───────────────────────────────┐     │
│  │  SIE-X Module (NEW)                                │     │
│  │  ├── SieXService (HTTP client)                     │     │
│  │  └── SemanticAnalyzerService                       │     │
│  └────────────────────┬───────────────────────────────┘     │
└───────────────────────┼──────────────────────────────────────┘
                        │
                        ↓ HTTP
┌─────────────────────────────────────────────────────────────┐
│              ML Service (Python FastAPI)                     │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  SIE-X Engine                                        │    │
│  │  ├── Core                                            │    │
│  │  │   ├── SimpleSemanticEngine                       │    │
│  │  │   ├── Models                                      │    │
│  │  │   └── Extractors                                  │    │
│  │  ├── Transformers                                    │    │
│  │  │   ├── SEOTransformer                             │    │
│  │  │   └── BacklinkTransformer                        │    │
│  │  ├── Integrations                                    │    │
│  │  │   ├── BacklinkAdapter                            │    │
│  │  │   └── SERPAnalyzer                               │    │
│  │  └── API                                             │    │
│  │      └── Routes                                      │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                               │
│  Uses: sentence-transformers, spaCy, NetworkX                │
└───────────────────────────────────────────────────────────────┘
```

---

## ✅ SIGN-OFF

**Document Version**: 1.0
**Ready for Execution**: ✅ YES
**Estimated Completion**: 1 working day with Claude Code
**Estimated LOC**: ~5,940 new lines
**Risk Level**: LOW (well-defined, incremental approach)

**Approvals Required**:
- [ ] Architecture Review
- [ ] Security Review (if handling sensitive data)
- [ ] Performance Budget Check

---

**Let's build SIE-X! 🚀**

Start with SESSION 1 and work through in parallel waves.

Questions? Check the prompts above - they're designed to be self-contained.

**END OF UPGRADE PLAN**
