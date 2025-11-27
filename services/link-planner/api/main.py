from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, HttpUrl
from typing import Optional, List, Dict
import asyncio
from datetime import datetime, timedelta
import os
from enum import Enum
import calendar

app = FastAPI(
    title="LinkDB - Strategic Link Planning Service",
    description="Automated link building planning with semantic coordination and analytics",
    version="1.0.0"
)

# CORS for NestJS gateway
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory storage (replace with SQLite/PostgreSQL in production)
monthly_plans: Dict[str, dict] = {}
link_history: List[dict] = []
analytics_data: Dict[str, dict] = {}

# ============= SCHEMAS =============

class LinkType(str, Enum):
    GUEST_POST = "guest_post"
    EDITORIAL = "editorial"
    RESOURCE = "resource"
    DIRECTORY = "directory"
    PARTNERSHIP = "partnership"
    BROKEN_LINK = "broken_link"

class LinkStatus(str, Enum):
    PLANNED = "planned"
    OUTREACH = "outreach"
    PENDING = "pending"
    ACQUIRED = "acquired"
    DECLINED = "declined"
    LOST = "lost"

class AnchorType(str, Enum):
    EXACT_MATCH = "exact_match"
    PARTIAL_MATCH = "partial_match"
    BRANDED = "branded"
    NAKED_URL = "naked_url"
    GENERIC = "generic"

class PlanGenerationRequest(BaseModel):
    """Request schema for generating monthly link plan"""
    target_url: HttpUrl = Field(..., description="Target URL for link building")
    target_keywords: List[str] = Field(..., min_items=1, description="Target keywords")
    month: str = Field(..., description="Month for plan (YYYY-MM format)")
    links_per_month: int = Field(20, ge=5, le=100, description="Target number of links")
    focus_on_topical_authority: bool = Field(True, description="Focus on semantic coordination")
    min_domain_authority: int = Field(30, ge=10, le=100, description="Minimum DA for targets")
    budget: Optional[float] = Field(None, description="Monthly budget for link building")

class LinkOpportunity(BaseModel):
    """Individual link opportunity"""
    opportunity_id: str
    target_domain: str
    target_url: str
    domain_authority: int
    page_authority: int
    relevance_score: float
    link_type: LinkType
    anchor_suggestion: str
    anchor_type: AnchorType
    estimated_cost: Optional[float]
    priority: int = Field(..., ge=1, le=5, description="Priority (1=highest, 5=lowest)")
    semantic_cluster: str
    estimated_success_rate: float
    notes: Optional[str]

class MonthlyPlanResponse(BaseModel):
    """Response schema for monthly plan"""
    plan_id: str
    month: str
    target_url: str
    target_keywords: List[str]
    total_opportunities: int
    opportunities: List[LinkOpportunity]
    semantic_distribution: Dict[str, int]
    anchor_distribution: Dict[str, int]
    estimated_total_cost: Optional[float]
    average_da: float
    topical_authority_score: float
    coordination_score: float = Field(..., description="How well links are coordinated (0-1)")
    recommendations: List[str]
    created_at: str

class LinkAnalysisRequest(BaseModel):
    """Request schema for link quality analysis"""
    source_domain: str = Field(..., description="Domain providing the link")
    source_url: str = Field(..., description="Page URL with the link")
    target_url: HttpUrl = Field(..., description="URL being linked to")
    anchor_text: str = Field(..., description="Anchor text used")
    link_type: LinkType

class LinkAnalysisResponse(BaseModel):
    """Response schema for link analysis"""
    analysis_id: str
    overall_quality: float = Field(..., ge=0, le=1, description="Overall link quality score")
    domain_quality: float = Field(..., ge=0, le=1, description="Domain quality score")
    relevance_score: float = Field(..., ge=0, le=1, description="Topical relevance")
    anchor_quality: float = Field(..., ge=0, le=1, description="Anchor text quality")
    spam_risk: float = Field(..., ge=0, le=1, description="Spam risk score")
    domain_authority: int
    page_authority: int
    estimated_value: str
    recommendations: List[str]
    warnings: List[str]
    analyzed_at: str

class HistoricalAnalyticsResponse(BaseModel):
    """Response schema for historical analytics"""
    total_links_acquired: int
    total_links_planned: int
    success_rate: float
    average_da: float
    average_acquisition_time_days: float
    links_by_type: Dict[str, int]
    links_by_status: Dict[str, int]
    monthly_trend: List[Dict[str, any]]
    topical_authority_trend: List[float]
    top_performing_strategies: List[str]

# ============= HELPER FUNCTIONS =============

async def generate_link_opportunities(
    target_url: str,
    keywords: List[str],
    count: int,
    min_da: int,
    focus_topical: bool
) -> List[LinkOpportunity]:
    """Generate link opportunities based on criteria"""
    await asyncio.sleep(1.5)

    opportunities = []

    # Define semantic clusters from keywords
    clusters = {}
    for keyword in keywords:
        # Simple clustering (in production, use NLP)
        cluster_name = keyword.split()[0] if ' ' in keyword else keyword
        if cluster_name not in clusters:
            clusters[cluster_name] = []
        clusters[cluster_name].append(keyword)

    # Generate opportunities
    for i in range(count):
        cluster = list(clusters.keys())[i % len(clusters)]
        keyword = clusters[cluster][0]

        # Mock domain data
        da = min_da + (i * 3) % (100 - min_da)
        pa = da - 5 + (i % 10)

        # Link types distribution
        link_types = [
            LinkType.GUEST_POST,
            LinkType.EDITORIAL,
            LinkType.RESOURCE,
            LinkType.PARTNERSHIP,
            LinkType.BROKEN_LINK
        ]
        link_type = link_types[i % len(link_types)]

        # Anchor types distribution
        anchor_types = [
            (AnchorType.PARTIAL_MATCH, f"best {keyword} strategies"),
            (AnchorType.EXACT_MATCH, keyword),
            (AnchorType.BRANDED, "Visit this resource"),
            (AnchorType.GENERIC, "click here"),
            (AnchorType.NAKED_URL, target_url)
        ]
        anchor_type, anchor_text = anchor_types[i % len(anchor_types)]

        # Calculate relevance (higher for focused clusters)
        base_relevance = 0.70 + (i % 15) * 0.02
        relevance = min(base_relevance + (0.10 if focus_topical else 0), 0.95)

        # Estimated cost
        cost_factors = {
            LinkType.GUEST_POST: 200,
            LinkType.EDITORIAL: 500,
            LinkType.RESOURCE: 0,
            LinkType.PARTNERSHIP: 100,
            LinkType.BROKEN_LINK: 0
        }
        base_cost = cost_factors[link_type]
        cost = base_cost + (da * 5) if base_cost > 0 else None

        # Priority based on DA and relevance
        if da >= 70 and relevance >= 0.85:
            priority = 1
        elif da >= 60 and relevance >= 0.75:
            priority = 2
        elif da >= 50:
            priority = 3
        elif da >= 40:
            priority = 4
        else:
            priority = 5

        # Success rate
        success_rate = min(0.30 + (relevance * 0.3) + (priority / 10), 0.85)

        opportunities.append(LinkOpportunity(
            opportunity_id=f"opp_{int(datetime.now().timestamp() * 1000)}_{i}",
            target_domain=f"example-site-{i}.com",
            target_url=f"https://example-site-{i}.com/relevant-page",
            domain_authority=da,
            page_authority=pa,
            relevance_score=round(relevance, 2),
            link_type=link_type,
            anchor_suggestion=anchor_text,
            anchor_type=anchor_type,
            estimated_cost=cost,
            priority=priority,
            semantic_cluster=cluster,
            estimated_success_rate=round(success_rate, 2),
            notes=f"High-quality {link_type.value} opportunity in {cluster} niche"
        ))

    return opportunities

async def calculate_semantic_coordination(
    opportunities: List[LinkOpportunity],
    keywords: List[str]
) -> float:
    """Calculate how well links are semantically coordinated"""
    await asyncio.sleep(0.3)

    # Check cluster distribution
    clusters = {}
    for opp in opportunities:
        cluster = opp.semantic_cluster
        clusters[cluster] = clusters.get(cluster, 0) + 1

    # Good coordination = balanced distribution
    total = len(opportunities)
    cluster_count = len(clusters)

    if cluster_count == 0:
        return 0.5

    # Calculate variance from ideal distribution
    ideal_per_cluster = total / cluster_count
    variance = sum(abs(count - ideal_per_cluster) for count in clusters.values()) / total

    # Lower variance = better coordination
    coordination = max(0, 1 - (variance / 2))

    return round(coordination, 2)

async def calculate_topical_authority_score(
    opportunities: List[LinkOpportunity]
) -> float:
    """Calculate topical authority potential"""
    await asyncio.sleep(0.2)

    # Factors: cluster diversity, relevance, DA
    avg_relevance = sum(opp.relevance_score for opp in opportunities) / len(opportunities)
    avg_da = sum(opp.domain_authority for opp in opportunities) / len(opportunities)

    clusters = set(opp.semantic_cluster for opp in opportunities)
    cluster_diversity = min(len(clusters) / 5, 1.0)  # Ideal: 5+ clusters

    score = (
        avg_relevance * 0.40 +
        (avg_da / 100) * 0.30 +
        cluster_diversity * 0.30
    )

    return round(score, 2)

async def generate_plan_recommendations(
    opportunities: List[LinkOpportunity],
    coordination_score: float,
    topical_authority_score: float
) -> List[str]:
    """Generate strategic recommendations"""
    recommendations = []

    # Check priority distribution
    high_priority = sum(1 for opp in opportunities if opp.priority <= 2)
    if high_priority < len(opportunities) * 0.3:
        recommendations.append("Increase focus on high-priority opportunities (DA 60+)")

    # Check anchor text diversity
    anchor_types = {}
    for opp in opportunities:
        anchor_types[opp.anchor_type] = anchor_types.get(opp.anchor_type, 0) + 1

    if anchor_types.get(AnchorType.EXACT_MATCH, 0) > len(opportunities) * 0.3:
        recommendations.append("Reduce exact match anchors to avoid over-optimization")

    # Check semantic coordination
    if coordination_score < 0.70:
        recommendations.append("Improve semantic coordination by balancing link distribution across topics")

    if topical_authority_score >= 0.80:
        recommendations.append("Excellent topical authority strategy! Maintain this approach")
    elif topical_authority_score < 0.60:
        recommendations.append("Focus on higher relevance and DA to build topical authority")

    # Check link type diversity
    link_types = set(opp.link_type for opp in opportunities)
    if len(link_types) < 3:
        recommendations.append("Diversify link types for more natural backlink profile")

    return recommendations

async def analyze_link_quality(
    source_domain: str,
    anchor_text: str,
    link_type: LinkType
) -> Dict[str, any]:
    """Analyze link quality metrics"""
    await asyncio.sleep(0.8)

    # Mock domain analysis
    # In production, would use Moz/Ahrefs/Semrush APIs
    da = 55 + (len(source_domain) % 40)
    pa = da - 10 + (len(anchor_text) % 15)

    # Domain quality factors
    domain_age_factor = 0.85
    traffic_factor = 0.75
    spam_score = max(0, 1 - (da / 100))

    domain_quality = (da / 100) * 0.5 + domain_age_factor * 0.3 + traffic_factor * 0.2

    # Relevance (mock - would use NLP)
    relevance = 0.78

    # Anchor quality
    anchor_length = len(anchor_text.split())
    if 2 <= anchor_length <= 5:
        anchor_quality = 0.90
    elif anchor_length <= 8:
        anchor_quality = 0.75
    else:
        anchor_quality = 0.60

    # Overall quality
    overall = (domain_quality * 0.40 + relevance * 0.35 + anchor_quality * 0.25)

    return {
        "overall_quality": round(overall, 2),
        "domain_quality": round(domain_quality, 2),
        "relevance_score": round(relevance, 2),
        "anchor_quality": round(anchor_quality, 2),
        "spam_risk": round(spam_score, 2),
        "domain_authority": da,
        "page_authority": pa
    }

async def generate_link_recommendations(
    quality_data: dict,
    link_type: LinkType
) -> tuple:
    """Generate recommendations and warnings"""
    recommendations = []
    warnings = []

    if quality_data["overall_quality"] >= 0.80:
        recommendations.append("Excellent link quality! Prioritize acquisition")
    elif quality_data["overall_quality"] < 0.60:
        recommendations.append("Consider finding higher quality alternatives")

    if quality_data["spam_risk"] > 0.50:
        warnings.append("High spam risk detected. Verify domain quality manually")

    if quality_data["relevance_score"] < 0.60:
        warnings.append("Low topical relevance. May not contribute to topical authority")

    if quality_data["domain_authority"] < 30:
        warnings.append("Low domain authority. Limited SEO value")

    if link_type == LinkType.GUEST_POST and quality_data["domain_authority"] >= 60:
        recommendations.append("High-value guest post opportunity")

    return recommendations, warnings

# ============= ENDPOINTS =============

@app.post("/plans/generate", response_model=MonthlyPlanResponse)
async def generate_monthly_plan(request: PlanGenerationRequest):
    """
    Generate automated monthly link building plan

    Creates strategic plan with:
    - Semantic coordination for topical authority
    - Optimized anchor text distribution
    - Quality-focused opportunities
    - Budget allocation
    """
    try:
        plan_id = f"plan_{int(datetime.now().timestamp() * 1000)}"

        # Generate opportunities
        opportunities = await generate_link_opportunities(
            target_url=str(request.target_url),
            keywords=request.target_keywords,
            count=request.links_per_month,
            min_da=request.min_domain_authority,
            focus_topical=request.focus_on_topical_authority
        )

        # Sort by priority
        opportunities.sort(key=lambda x: (x.priority, -x.domain_authority))

        # Calculate metrics
        coordination_score = await calculate_semantic_coordination(
            opportunities=opportunities,
            keywords=request.target_keywords
        )

        topical_authority_score = await calculate_topical_authority_score(
            opportunities=opportunities
        )

        # Calculate distributions
        semantic_dist = {}
        anchor_dist = {}
        for opp in opportunities:
            semantic_dist[opp.semantic_cluster] = semantic_dist.get(opp.semantic_cluster, 0) + 1
            anchor_dist[opp.anchor_type.value] = anchor_dist.get(opp.anchor_type.value, 0) + 1

        # Calculate costs
        estimated_cost = sum(
            opp.estimated_cost for opp in opportunities if opp.estimated_cost
        )

        # Calculate average DA
        avg_da = sum(opp.domain_authority for opp in opportunities) / len(opportunities)

        # Generate recommendations
        recommendations = await generate_plan_recommendations(
            opportunities=opportunities,
            coordination_score=coordination_score,
            topical_authority_score=topical_authority_score
        )

        # Create plan
        plan = {
            "plan_id": plan_id,
            "month": request.month,
            "target_url": str(request.target_url),
            "target_keywords": request.target_keywords,
            "total_opportunities": len(opportunities),
            "opportunities": [opp.dict() for opp in opportunities],
            "semantic_distribution": semantic_dist,
            "anchor_distribution": anchor_dist,
            "estimated_total_cost": estimated_cost,
            "average_da": round(avg_da, 1),
            "topical_authority_score": topical_authority_score,
            "coordination_score": coordination_score,
            "recommendations": recommendations,
            "created_at": datetime.now().isoformat()
        }

        # Store plan
        monthly_plans[request.month] = plan

        return MonthlyPlanResponse(**plan)

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/plans/{month}", response_model=MonthlyPlanResponse)
async def get_monthly_plan(month: str):
    """Get existing plan for specific month (YYYY-MM format)"""
    if month not in monthly_plans:
        raise HTTPException(status_code=404, detail="Plan not found for this month")

    return MonthlyPlanResponse(**monthly_plans[month])

@app.get("/plans")
async def list_plans():
    """List all monthly plans"""
    return {
        "total": len(monthly_plans),
        "months": list(monthly_plans.keys()),
        "plans": list(monthly_plans.values())
    }

@app.post("/links/analyze", response_model=LinkAnalysisResponse)
async def analyze_link(request: LinkAnalysisRequest):
    """
    Analyze link quality and value

    Evaluates:
    - Domain and page authority
    - Topical relevance
    - Anchor text quality
    - Spam risk
    - Estimated SEO value
    """
    try:
        analysis_id = f"analysis_{int(datetime.now().timestamp() * 1000)}"

        # Perform analysis
        quality_data = await analyze_link_quality(
            source_domain=request.source_domain,
            anchor_text=request.anchor_text,
            link_type=request.link_type
        )

        # Generate recommendations and warnings
        recommendations, warnings = await generate_link_recommendations(
            quality_data=quality_data,
            link_type=request.link_type
        )

        # Estimate value
        overall = quality_data["overall_quality"]
        if overall >= 0.85:
            value = "Very High"
        elif overall >= 0.75:
            value = "High"
        elif overall >= 0.65:
            value = "Medium"
        else:
            value = "Low"

        analysis = {
            "analysis_id": analysis_id,
            **quality_data,
            "estimated_value": value,
            "recommendations": recommendations,
            "warnings": warnings,
            "analyzed_at": datetime.now().isoformat()
        }

        # Store in history
        link_history.append({
            **analysis,
            "source_domain": request.source_domain,
            "target_url": str(request.target_url),
            "link_type": request.link_type.value
        })

        return LinkAnalysisResponse(**analysis)

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/analytics/history", response_model=HistoricalAnalyticsResponse)
async def get_historical_analytics(
    months: int = Query(6, ge=1, le=24, description="Number of months to analyze")
):
    """
    Get historical link building analytics

    Provides:
    - Success rates
    - Trends over time
    - Performance by strategy
    - Topical authority progression
    """
    try:
        # Mock analytics data
        # In production, query from database

        total_planned = sum(plan["total_opportunities"] for plan in monthly_plans.values())
        total_acquired = int(total_planned * 0.35)  # 35% success rate

        success_rate = 0.35

        # Calculate from link history
        if link_history:
            avg_da = sum(link["domain_authority"] for link in link_history) / len(link_history)
        else:
            avg_da = 58.5

        avg_acquisition_time = 23.5  # days

        # Links by type
        links_by_type = {
            "guest_post": int(total_acquired * 0.40),
            "editorial": int(total_acquired * 0.25),
            "resource": int(total_acquired * 0.20),
            "partnership": int(total_acquired * 0.10),
            "broken_link": int(total_acquired * 0.05)
        }

        # Links by status
        links_by_status = {
            "planned": int(total_planned * 0.35),
            "outreach": int(total_planned * 0.25),
            "pending": int(total_planned * 0.15),
            "acquired": total_acquired,
            "declined": int(total_planned * 0.20),
            "lost": int(total_planned * 0.05)
        }

        # Monthly trend
        monthly_trend = []
        for i in range(months):
            month_date = datetime.now() - timedelta(days=30 * i)
            monthly_trend.append({
                "month": month_date.strftime("%Y-%m"),
                "planned": 20,
                "acquired": 7,
                "success_rate": 0.35
            })
        monthly_trend.reverse()

        # Topical authority trend
        topical_authority_trend = [0.65, 0.68, 0.72, 0.75, 0.78, 0.82][:months]

        # Top performing strategies
        top_strategies = [
            "Guest posts on DA 60+ sites (45% success rate)",
            "Resource page additions (60% success rate)",
            "Editorial mentions in industry blogs (30% success rate)"
        ]

        analytics = {
            "total_links_acquired": total_acquired,
            "total_links_planned": total_planned,
            "success_rate": success_rate,
            "average_da": round(avg_da, 1),
            "average_acquisition_time_days": avg_acquisition_time,
            "links_by_type": links_by_type,
            "links_by_status": links_by_status,
            "monthly_trend": monthly_trend,
            "topical_authority_trend": topical_authority_trend,
            "top_performing_strategies": top_strategies
        }

        return HistoricalAnalyticsResponse(**analytics)

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "service": "link-planner",
        "version": "1.0.0",
        "active_plans": len(monthly_plans),
        "total_analyses": len(link_history),
        "timestamp": datetime.now().isoformat()
    }

@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "service": "LinkDB - Strategic Link Planning",
        "version": "1.0.0",
        "status": "operational",
        "endpoints": {
            "generate_plan": "POST /plans/generate",
            "get_plan": "GET /plans/{month}",
            "list_plans": "GET /plans",
            "analyze_link": "POST /links/analyze",
            "analytics": "GET /analytics/history",
            "health": "GET /health"
        },
        "description": "Automated monthly link plans with semantic coordination and analytics"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8003)
