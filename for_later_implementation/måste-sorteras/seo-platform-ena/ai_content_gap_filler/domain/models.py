from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import List, Optional

from pydantic import BaseModel, Field, HttpUrl, field_validator


class LanguageCode(str, Enum):
    """Supported content languages (extend as needed)."""

    EN = "en"
    SV = "sv"
    DE = "de"
    FR = "fr"


class GapFillRequest(BaseModel):
    """
    Command object for the AI Content Gap Filler.

    Represents a single keyword + target URL pair to analyze and optionally
    generate a publication-ready article for.
    """

    keyword: str = Field(..., min_length=1, description="Primary keyword or query.")
    target_url: HttpUrl = Field(..., description="URL of the page to improve/target.")
    language: LanguageCode = Field(
        default=LanguageCode.EN, description="Language of the target content."
    )
    market: str = Field(
        default="en-US",
        description="Market/locale code, e.g. 'en-US', 'sv-SE'.",
        min_length=2,
    )
    max_competitors: int = Field(
        default=10,
        ge=1,
        le=20,
        description="How many top SERP competitors to include in the analysis.",
    )
    generate_article: bool = Field(
        default=True,
        description="If true, generate a full article in addition to the spec.",
    )
    min_word_count: int = Field(
        default=900,
        ge=300,
        description="Minimum target word count for the generated article.",
    )

    @field_validator("keyword")
    @classmethod
    def strip_keyword(cls, v: str) -> str:
        stripped = v.strip()
        if not stripped:
            raise ValueError("keyword must not be empty")
        return stripped


class SerpDocument(BaseModel):
    """Normalized representation of a SERP result document."""

    url: HttpUrl
    title: str
    snippet: Optional[str] = None
    rank: int = Field(..., ge=1)
    word_count_estimate: Optional[int] = Field(
        default=None,
        ge=0,
        description="Optional rough estimate of content length.",
    )
    headings: Optional[List[str]] = Field(
        default=None, description="Optional list of H1–H3 headings extracted."
    )
    last_crawled_at: Optional[datetime] = None


class SerpSnapshot(BaseModel):
    """
    A snapshot of the competitive landscape for a given keyword & market.

    This is the main raw input to the gap analysis.
    """

    keyword: str
    language: LanguageCode
    market: str
    captured_at: datetime = Field(default_factory=datetime.utcnow)
    documents: List[SerpDocument]

    @field_validator("documents")
    @classmethod
    def non_empty_documents(cls, docs: List[SerpDocument]) -> List[SerpDocument]:
        if not docs:
            raise ValueError("SerpSnapshot.documents must not be empty")
        return docs


class GapTopic(BaseModel):
    """
    A semantic topic or aspect that should be covered in the article.

    importance_score: how critical it is (0–1) for ranking and completeness.
    competitor_coverage_ratio: fraction of competitors covering this topic.
    present_in_target: whether the current target URL already covers it.
    """

    id: str
    label: str
    description: Optional[str] = None
    importance_score: float = Field(..., ge=0.0, le=1.0)
    competitor_coverage_ratio: float = Field(..., ge=0.0, le=1.0)
    present_in_target: bool = False


class ArticleOutlineSection(BaseModel):
    """
    A hierarchical section of the article outline.

    children: nested subsections (for H3+ etc.).
    """

    heading: str
    slug: str
    purpose: Optional[str] = None
    word_count_target: int = Field(..., ge=50)
    topics: List[str] = Field(
        default_factory=list,
        description="IDs of GapTopic objects this section primarily addresses.",
    )
    children: List["ArticleOutlineSection"] = Field(default_factory=list)

    @field_validator("slug")
    @classmethod
    def normalize_slug(cls, v: str) -> str:
        slug = v.strip().lower().replace(" ", "-")
        return slug


ArticleOutlineSection.model_rebuild()


class ArticleSpec(BaseModel):
    """
    A complete specification for an SEO article built from SERP analysis.

    This is what is passed into the article generator / APEX orchestrator.
    """

    keyword: str
    target_url: HttpUrl
    language: LanguageCode
    market: str
    word_count_target: int = Field(..., ge=300)
    primary_topics: List[GapTopic]
    outline: List[ArticleOutlineSection]

    @field_validator("outline")
    @classmethod
    def non_empty_outline(
        cls, outline: List[ArticleOutlineSection]
    ) -> List[ArticleOutlineSection]:
        if not outline:
            raise ValueError("ArticleSpec.outline must not be empty")
        return outline


class ArticleDraft(BaseModel):
    """
    The generated article text, tied to the spec used to create it.
    """

    spec: ArticleSpec
    title: str
    meta_description: str
    body_markdown: str
    word_count: int = Field(..., ge=0)
    quality_score: Optional[float] = Field(
        default=None, ge=0.0, le=1.0, description="Optional domain-specific score."
    )
    warnings: List[str] = Field(default_factory=list)


class GapFillResponse(BaseModel):
    """
    Top-level response for the AI Content Gap Filler.

    Contains both the article spec and optionally a generated article.
    """

    request: GapFillRequest
    spec: ArticleSpec
    article: Optional[ArticleDraft] = None
    analysis_only: bool = False
    warnings: List[str] = Field(default_factory=list)
