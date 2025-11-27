from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, List, Dict
import asyncio
from datetime import datetime
import os
from enum import Enum

app = FastAPI(
    title="QC Validator - Quality Control & Publisher Profiling Service",
    description="Content quality validation and publisher profiling for optimal outreach",
    version="1.0.0"
)

# CORS for NestJS gateway
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],  # NestJS backend + frontend
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory storage (replace with PostgreSQL in production)
publishers_db: Dict[str, dict] = {}
validation_history: List[dict] = []

# ============= SCHEMAS =============

class ContentType(str, Enum):
    ARTICLE = "article"
    BLOG_POST = "blog_post"
    GUEST_POST = "guest_post"
    PRESS_RELEASE = "press_release"

class PublisherCategory(str, Enum):
    NEWS = "news"
    BLOG = "blog"
    MAGAZINE = "magazine"
    INDUSTRY = "industry"
    ACADEMIC = "academic"

class ValidationRequest(BaseModel):
    """Request schema for content validation"""
    content: str = Field(..., description="Content to validate")
    target_keyword: Optional[str] = Field(None, description="Target keyword")
    content_type: ContentType = Field(ContentType.ARTICLE, description="Type of content")
    check_readability: bool = Field(True, description="Check readability metrics")
    check_seo: bool = Field(True, description="Check SEO optimization")
    check_originality: bool = Field(True, description="Check content originality")
    target_publisher_id: Optional[str] = Field(None, description="Validate against specific publisher")

class ValidationResponse(BaseModel):
    """Response schema for validation results"""
    validation_id: str
    overall_score: float = Field(..., ge=0, le=1, description="Overall quality score (0-1)")
    quality_score: float = Field(..., ge=0, le=1, description="Content quality score")
    readability_score: Optional[float] = Field(None, ge=0, le=1, description="Readability score")
    seo_score: Optional[float] = Field(None, ge=0, le=1, description="SEO optimization score")
    originality_score: Optional[float] = Field(None, ge=0, le=1, description="Originality score")
    publisher_fit_score: Optional[float] = Field(None, ge=0, le=1, description="Publisher fit score")
    recommendations: List[str] = []
    issues: List[Dict[str, str]] = []
    metadata: dict = {}
    validated_at: str

class PublisherProfileRequest(BaseModel):
    """Request schema for creating publisher profile"""
    domain: str = Field(..., description="Publisher domain (e.g., techcrunch.com)")
    name: Optional[str] = Field(None, description="Publisher name")
    category: PublisherCategory = Field(PublisherCategory.BLOG, description="Publisher category")
    analyze_content: bool = Field(True, description="Analyze existing content")
    analyze_guidelines: bool = Field(True, description="Extract editorial guidelines")
    depth: int = Field(10, ge=1, le=50, description="Number of articles to analyze")

class PublisherProfile(BaseModel):
    """Publisher profile response"""
    profile_id: str
    domain: str
    name: str
    category: PublisherCategory
    writing_style: str
    average_word_count: int
    tone: str
    common_topics: List[str]
    editorial_guidelines: Dict[str, str]
    quality_threshold: float
    acceptance_criteria: Dict[str, any]
    domain_authority: Optional[int] = None
    monthly_traffic: Optional[int] = None
    created_at: str
    last_updated: str
    status: str

class ContentPublisherMatchRequest(BaseModel):
    """Request schema for content-publisher matching"""
    content: str = Field(..., description="Content to match")
    publisher_id: str = Field(..., description="Publisher profile ID")
    target_keyword: Optional[str] = Field(None, description="Target keyword")

class ContentPublisherMatchResponse(BaseModel):
    """Response schema for content-publisher match"""
    match_id: str
    fit_score: float = Field(..., ge=0, le=1, description="Content-publisher fit score")
    style_match: float = Field(..., ge=0, le=1, description="Writing style match")
    tone_match: float = Field(..., ge=0, le=1, description="Tone match")
    topic_match: float = Field(..., ge=0, le=1, description="Topic relevance")
    guideline_compliance: float = Field(..., ge=0, le=1, description="Editorial guideline compliance")
    success_probability: float = Field(..., ge=0, le=1, description="Predicted acceptance probability")
    recommendations: List[str] = []
    matched_at: str

# ============= HELPER FUNCTIONS =============

async def calculate_content_quality(content: str) -> float:
    """Calculate overall content quality score"""
    await asyncio.sleep(0.3)

    factors = {
        'length': min(len(content) / 2000, 1.0),
        'structure': 0.88 if '##' in content or '\n\n' in content else 0.65,
        'depth': min(content.count('.') / 30, 1.0),
        'formatting': 0.82,
    }

    return sum(factors.values()) / len(factors)

async def calculate_readability(content: str) -> float:
    """Calculate readability score (Flesch-Kincaid inspired)"""
    await asyncio.sleep(0.2)

    # Simple mock calculation
    word_count = len(content.split())
    sentence_count = max(content.count('.') + content.count('!') + content.count('?'), 1)
    avg_sentence_length = word_count / sentence_count

    # Ideal: 15-20 words per sentence
    if 15 <= avg_sentence_length <= 20:
        return 0.90
    elif 10 <= avg_sentence_length <= 25:
        return 0.75
    else:
        return 0.60

async def calculate_seo_score(content: str, keyword: Optional[str]) -> float:
    """Calculate SEO optimization score"""
    await asyncio.sleep(0.2)

    factors = {
        'keyword_usage': 0.75,
        'heading_structure': 0.85 if '##' in content else 0.50,
        'meta_elements': 0.70,
        'internal_structure': 0.80
    }

    if keyword:
        keyword_count = content.lower().count(keyword.lower())
        factors['keyword_density'] = min(keyword_count / 50, 0.90)

    return sum(factors.values()) / len(factors)

async def calculate_originality(content: str) -> float:
    """Calculate content originality score"""
    await asyncio.sleep(0.3)

    # Mock originality check
    # In production, this would check against databases and web
    return 0.87

async def generate_validation_recommendations(
    quality_score: float,
    readability_score: Optional[float],
    seo_score: Optional[float],
    originality_score: Optional[float],
    content: str
) -> List[str]:
    """Generate improvement recommendations"""
    recommendations = []

    if quality_score < 0.75:
        recommendations.append("Expand content with more detailed information and examples")

    if readability_score and readability_score < 0.70:
        recommendations.append("Simplify sentence structure for better readability")

    if seo_score and seo_score < 0.75:
        recommendations.append("Improve keyword usage and heading structure")

    if originality_score and originality_score < 0.80:
        recommendations.append("Add more unique insights and original analysis")

    if len(content) < 800:
        recommendations.append("Content length is below recommended minimum (800 words)")

    if '##' not in content:
        recommendations.append("Add clear heading structure (H2, H3) for better organization")

    if quality_score >= 0.85 and (not readability_score or readability_score >= 0.75):
        recommendations.append("Excellent quality! Content is ready for publication")

    return recommendations

async def generate_validation_issues(
    content: str,
    quality_score: float,
    seo_score: Optional[float]
) -> List[Dict[str, str]]:
    """Identify specific issues in content"""
    issues = []

    if len(content) < 500:
        issues.append({
            "severity": "high",
            "category": "length",
            "message": "Content is too short (minimum 500 words recommended)"
        })

    if quality_score < 0.60:
        issues.append({
            "severity": "high",
            "category": "quality",
            "message": "Overall quality is below acceptable threshold"
        })

    if seo_score and seo_score < 0.60:
        issues.append({
            "severity": "medium",
            "category": "seo",
            "message": "SEO optimization needs significant improvement"
        })

    # Check for common issues
    if content.count('!') > 10:
        issues.append({
            "severity": "low",
            "category": "style",
            "message": "Excessive use of exclamation marks"
        })

    return issues

async def mock_publisher_profiling(
    domain: str,
    name: Optional[str],
    category: PublisherCategory,
    depth: int
) -> dict:
    """Mock publisher profiling (would scrape and analyze in production)"""
    await asyncio.sleep(1.5)

    # Generate realistic mock data based on category
    profiles = {
        "news": {
            "writing_style": "Journalistic, objective, factual",
            "average_word_count": 600,
            "tone": "professional",
            "common_topics": ["Current Events", "Politics", "Business", "Technology"],
            "quality_threshold": 0.80
        },
        "blog": {
            "writing_style": "Conversational, engaging, personal",
            "average_word_count": 1200,
            "tone": "casual-professional",
            "common_topics": ["Technology", "Lifestyle", "Tips & Tricks"],
            "quality_threshold": 0.75
        },
        "magazine": {
            "writing_style": "Editorial, in-depth, narrative",
            "average_word_count": 1800,
            "tone": "professional",
            "common_topics": ["Features", "Interviews", "Analysis"],
            "quality_threshold": 0.85
        },
        "industry": {
            "writing_style": "Technical, authoritative, data-driven",
            "average_word_count": 1500,
            "tone": "technical",
            "common_topics": ["Industry News", "Research", "Best Practices"],
            "quality_threshold": 0.82
        },
        "academic": {
            "writing_style": "Scholarly, cited, rigorous",
            "average_word_count": 2500,
            "tone": "academic",
            "common_topics": ["Research", "Theory", "Case Studies"],
            "quality_threshold": 0.90
        }
    }

    profile_data = profiles.get(category.value, profiles["blog"])

    return {
        "writing_style": profile_data["writing_style"],
        "average_word_count": profile_data["average_word_count"],
        "tone": profile_data["tone"],
        "common_topics": profile_data["common_topics"],
        "editorial_guidelines": {
            "min_word_count": profile_data["average_word_count"] - 200,
            "max_word_count": profile_data["average_word_count"] + 500,
            "required_elements": ["Introduction", "Body", "Conclusion"],
            "prohibited_content": ["Promotional", "Unverified claims"],
            "citation_style": "APA" if category == PublisherCategory.ACADEMIC else "Inline links"
        },
        "quality_threshold": profile_data["quality_threshold"],
        "acceptance_criteria": {
            "min_quality_score": profile_data["quality_threshold"],
            "min_originality": 0.80,
            "required_structure": True,
            "fact_checking": category in [PublisherCategory.NEWS, PublisherCategory.ACADEMIC]
        },
        "domain_authority": 65,
        "monthly_traffic": 150000
    }

async def calculate_content_publisher_fit(
    content: str,
    publisher: dict,
    keyword: Optional[str]
) -> Dict[str, float]:
    """Calculate how well content fits publisher profile"""
    await asyncio.sleep(0.5)

    word_count = len(content.split())
    target_wc = publisher["average_word_count"]

    # Style match (mock)
    style_match = 0.82

    # Tone match (mock)
    tone_match = 0.85

    # Topic match (mock - would use NLP in production)
    topic_match = 0.78

    # Word count match
    wc_diff = abs(word_count - target_wc) / target_wc
    wc_match = max(0, 1 - wc_diff)

    # Guideline compliance
    min_wc = publisher["editorial_guidelines"]["min_word_count"]
    max_wc = publisher["editorial_guidelines"]["max_word_count"]
    guideline_compliance = 0.90 if min_wc <= word_count <= max_wc else 0.65

    # Overall fit score
    fit_score = (
        style_match * 0.25 +
        tone_match * 0.20 +
        topic_match * 0.25 +
        wc_match * 0.15 +
        guideline_compliance * 0.15
    )

    # Success probability (based on fit + publisher acceptance rate)
    base_acceptance_rate = 0.30  # 30% base acceptance rate
    success_probability = min(fit_score * 1.2 * base_acceptance_rate / 0.3, 0.95)

    return {
        "fit_score": fit_score,
        "style_match": style_match,
        "tone_match": tone_match,
        "topic_match": topic_match,
        "guideline_compliance": guideline_compliance,
        "success_probability": success_probability
    }

# ============= ENDPOINTS =============

@app.post("/validate", response_model=ValidationResponse)
async def validate_content(request: ValidationRequest):
    """
    Validate content quality before publication

    Performs comprehensive quality checks including:
    - Overall quality scoring
    - Readability analysis
    - SEO optimization check
    - Originality verification
    - Publisher fit (if specified)
    """
    try:
        validation_id = f"val_{int(datetime.now().timestamp() * 1000)}"

        # Calculate quality metrics
        quality_score = await calculate_content_quality(request.content)

        readability_score = None
        if request.check_readability:
            readability_score = await calculate_readability(request.content)

        seo_score = None
        if request.check_seo:
            seo_score = await calculate_seo_score(request.content, request.target_keyword)

        originality_score = None
        if request.check_originality:
            originality_score = await calculate_originality(request.content)

        # Publisher fit score
        publisher_fit_score = None
        if request.target_publisher_id and request.target_publisher_id in publishers_db:
            publisher = publishers_db[request.target_publisher_id]
            fit_data = await calculate_content_publisher_fit(
                request.content,
                publisher,
                request.target_keyword
            )
            publisher_fit_score = fit_data["fit_score"]

        # Calculate overall score
        scores = [quality_score]
        if readability_score:
            scores.append(readability_score)
        if seo_score:
            scores.append(seo_score)
        if originality_score:
            scores.append(originality_score)
        if publisher_fit_score:
            scores.append(publisher_fit_score)

        overall_score = sum(scores) / len(scores)

        # Generate recommendations and issues
        recommendations = await generate_validation_recommendations(
            quality_score=quality_score,
            readability_score=readability_score,
            seo_score=seo_score,
            originality_score=originality_score,
            content=request.content
        )

        issues = await generate_validation_issues(
            content=request.content,
            quality_score=quality_score,
            seo_score=seo_score
        )

        # Store in history
        validation_result = {
            "validation_id": validation_id,
            "overall_score": round(overall_score, 2),
            "quality_score": round(quality_score, 2),
            "readability_score": round(readability_score, 2) if readability_score else None,
            "seo_score": round(seo_score, 2) if seo_score else None,
            "originality_score": round(originality_score, 2) if originality_score else None,
            "publisher_fit_score": round(publisher_fit_score, 2) if publisher_fit_score else None,
            "recommendations": recommendations,
            "issues": issues,
            "metadata": {
                "word_count": len(request.content.split()),
                "character_count": len(request.content),
                "content_type": request.content_type.value,
                "target_keyword": request.target_keyword
            },
            "validated_at": datetime.now().isoformat()
        }

        validation_history.append(validation_result)

        return ValidationResponse(**validation_result)

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/publishers/profile", response_model=PublisherProfile)
async def create_publisher_profile(request: PublisherProfileRequest):
    """
    Create publisher profile for content matching

    Analyzes publisher's:
    - Writing style and tone
    - Content preferences
    - Editorial guidelines
    - Quality standards
    - Acceptance criteria
    """
    try:
        profile_id = f"pub_{int(datetime.now().timestamp() * 1000)}"

        # Perform publisher profiling
        profile_data = await mock_publisher_profiling(
            domain=request.domain,
            name=request.name,
            category=request.category,
            depth=request.depth
        )

        # Create profile
        publisher_profile = {
            "profile_id": profile_id,
            "domain": request.domain,
            "name": request.name or request.domain.replace('.com', '').title(),
            "category": request.category,
            **profile_data,
            "created_at": datetime.now().isoformat(),
            "last_updated": datetime.now().isoformat(),
            "status": "active"
        }

        # Store in database
        publishers_db[profile_id] = publisher_profile

        return PublisherProfile(**publisher_profile)

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/publishers/{profile_id}", response_model=PublisherProfile)
async def get_publisher_profile(profile_id: str):
    """Get publisher profile by ID"""
    if profile_id not in publishers_db:
        raise HTTPException(status_code=404, detail="Publisher profile not found")

    return PublisherProfile(**publishers_db[profile_id])

@app.get("/publishers")
async def list_publishers():
    """List all publisher profiles"""
    return {
        "total": len(publishers_db),
        "publishers": list(publishers_db.values())
    }

@app.post("/match", response_model=ContentPublisherMatchResponse)
async def match_content_publisher(request: ContentPublisherMatchRequest):
    """
    Calculate content-publisher fit score

    Analyzes:
    - Style compatibility
    - Tone alignment
    - Topic relevance
    - Guideline compliance
    - Success probability
    """
    try:
        if request.publisher_id not in publishers_db:
            raise HTTPException(status_code=404, detail="Publisher profile not found")

        match_id = f"match_{int(datetime.now().timestamp() * 1000)}"
        publisher = publishers_db[request.publisher_id]

        # Calculate fit scores
        fit_data = await calculate_content_publisher_fit(
            content=request.content,
            publisher=publisher,
            keyword=request.target_keyword
        )

        # Generate recommendations
        recommendations = []

        if fit_data["style_match"] < 0.75:
            recommendations.append(f"Adjust writing style to match {publisher['writing_style']}")

        if fit_data["tone_match"] < 0.75:
            recommendations.append(f"Adapt tone to be more {publisher['tone']}")

        word_count = len(request.content.split())
        target_wc = publisher["average_word_count"]
        if abs(word_count - target_wc) > 300:
            recommendations.append(f"Adjust length to ~{target_wc} words (current: {word_count})")

        if fit_data["guideline_compliance"] < 0.80:
            recommendations.append("Review and comply with publisher's editorial guidelines")

        if fit_data["success_probability"] > 0.70:
            recommendations.append("Great fit! High probability of acceptance")
        elif fit_data["success_probability"] < 0.40:
            recommendations.append("Consider targeting a different publisher or significant content revision")

        match_result = {
            "match_id": match_id,
            **fit_data,
            "recommendations": recommendations,
            "matched_at": datetime.now().isoformat()
        }

        return ContentPublisherMatchResponse(**match_result)

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/history")
async def get_validation_history(limit: int = 50):
    """Get validation history"""
    return {
        "total": len(validation_history),
        "validations": validation_history[-limit:]
    }

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "service": "qc-validator",
        "version": "1.0.0",
        "publishers_count": len(publishers_db),
        "validations_count": len(validation_history),
        "timestamp": datetime.now().isoformat()
    }

@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "service": "QC Validator - Quality Control & Publisher Profiling",
        "version": "1.0.0",
        "status": "operational",
        "endpoints": {
            "validate": "POST /validate",
            "create_profile": "POST /publishers/profile",
            "get_profile": "GET /publishers/{profile_id}",
            "list_publishers": "GET /publishers",
            "match": "POST /match",
            "history": "GET /history",
            "health": "GET /health"
        },
        "description": "Pre-publication quality validation and publisher profiling for optimal outreach"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8002)
