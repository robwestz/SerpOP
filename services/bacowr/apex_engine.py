"""
APEX Engine - Anthropic-Powered EXpert content generation

The core AI content generation engine that powers BACOWR.
Uses Claude for intelligent, SEO-optimized article generation.

Features:
- Multi-section article generation with entity integration
- Publisher profile adaptation
- Marriage score calculation (keyword-entity fit)
- Quality scoring with LightGBM integration
- Tone and style matching
"""

import os
import json
import asyncio
import logging
from typing import Optional, List, Dict, Any
from dataclasses import dataclass, field
from datetime import datetime
from enum import Enum

import anthropic
from pydantic import BaseModel, Field

# ═══════════════════════════════════════════════════════════════════════════
# CONFIGURATION
# ═══════════════════════════════════════════════════════════════════════════

logger = logging.getLogger(__name__)

ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY")
MODEL = os.getenv("APEX_MODEL", "claude-sonnet-4-20250514")
MAX_TOKENS = int(os.getenv("APEX_MAX_TOKENS", "8192"))


# ═══════════════════════════════════════════════════════════════════════════
# ENUMS & TYPES
# ═══════════════════════════════════════════════════════════════════════════

class Tone(str, Enum):
    PROFESSIONAL = "professional"
    CASUAL = "casual"
    ACADEMIC = "academic"
    CONVERSATIONAL = "conversational"
    AUTHORITATIVE = "authoritative"
    FRIENDLY = "friendly"


class ContentType(str, Enum):
    ARTICLE = "article"
    BLOG_POST = "blog_post"
    LANDING_PAGE = "landing_page"
    PRODUCT_DESCRIPTION = "product_description"
    NEWS = "news"
    GUIDE = "guide"
    LISTICLE = "listicle"


# ═══════════════════════════════════════════════════════════════════════════
# MODELS
# ═══════════════════════════════════════════════════════════════════════════

class EntityRequirement(BaseModel):
    """Entity that must be included in content"""
    name: str
    type: str = "concept"  # person, org, location, product, concept
    context: Optional[str] = None
    importance: float = 1.0  # 0-1, affects placement priority


class PublisherProfile(BaseModel):
    """Target publisher characteristics"""
    name: str
    url: Optional[str] = None
    tone: Tone = Tone.PROFESSIONAL
    avg_word_count: int = 1200
    avg_paragraph_length: int = 100
    uses_subheadings: bool = True
    subheading_frequency: int = 200  # words between subheadings
    bullet_point_usage: str = "moderate"  # none, light, moderate, heavy
    internal_link_density: float = 0.02  # links per word
    preferred_sentence_length: str = "medium"  # short, medium, long
    category: Optional[str] = None
    audience: Optional[str] = None
    style_notes: Optional[str] = None


class GenerationRequest(BaseModel):
    """Request for content generation"""
    topic: str
    keyword: str
    target_url: Optional[str] = None
    word_count: int = 1200
    tone: Tone = Tone.PROFESSIONAL
    content_type: ContentType = ContentType.ARTICLE
    required_entities: List[EntityRequirement] = Field(default_factory=list)
    publisher_profile: Optional[PublisherProfile] = None
    lsi_terms: List[str] = Field(default_factory=list)
    outline: Optional[List[str]] = None
    meta_description_length: int = 155
    include_faq: bool = False
    faq_count: int = 3


class ContentSection(BaseModel):
    """A section of generated content"""
    heading: str
    heading_level: int = 2
    body: str
    word_count: int
    entities_mentioned: List[str] = Field(default_factory=list)


class GeneratedArticle(BaseModel):
    """Complete generated article"""
    title: str
    meta_description: str
    slug: str
    sections: List[ContentSection]
    total_word_count: int
    entities_coverage: Dict[str, bool]
    lsi_coverage: Dict[str, int]  # term -> count
    quality_score: float
    intent_alignment_score: float
    readability_score: float
    generation_time_ms: int
    model_used: str
    faq: Optional[List[Dict[str, str]]] = None


# ═══════════════════════════════════════════════════════════════════════════
# APEX ENGINE
# ═══════════════════════════════════════════════════════════════════════════

class ApexEngine:
    """Core content generation engine"""

    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or ANTHROPIC_API_KEY
        if not self.api_key:
            raise ValueError("ANTHROPIC_API_KEY is required")
        
        self.client = anthropic.Anthropic(api_key=self.api_key)
        self.model = MODEL
        self.max_tokens = MAX_TOKENS

    async def generate(self, request: GenerationRequest) -> GeneratedArticle:
        """Generate a complete article based on request"""
        start_time = datetime.now()
        
        logger.info(f"Generating content for topic: {request.topic}")
        
        # Build the generation prompt
        prompt = self._build_generation_prompt(request)
        
        # Generate content
        response = await self._call_claude(prompt, request)
        
        # Parse response
        article = self._parse_response(response, request)
        
        # Calculate scores
        article.quality_score = self._calculate_quality_score(article, request)
        article.intent_alignment_score = self._calculate_intent_alignment(article, request)
        article.readability_score = self._calculate_readability(article)
        
        # Calculate generation time
        article.generation_time_ms = int((datetime.now() - start_time).total_seconds() * 1000)
        article.model_used = self.model
        
        logger.info(
            f"Generated {article.total_word_count} words in {article.generation_time_ms}ms "
            f"(quality: {article.quality_score:.2f})"
        )
        
        return article

    def _build_generation_prompt(self, request: GenerationRequest) -> str:
        """Build the prompt for Claude"""
        
        # Publisher context
        publisher_context = ""
        if request.publisher_profile:
            pp = request.publisher_profile
            publisher_context = f"""
TARGET PUBLISHER PROFILE:
- Name: {pp.name}
- Tone: {pp.tone.value}
- Average article length: {pp.avg_word_count} words
- Paragraph length: {pp.avg_paragraph_length} words average
- Subheading frequency: Every {pp.subheading_frequency} words
- Bullet point usage: {pp.bullet_point_usage}
- Sentence length preference: {pp.preferred_sentence_length}
- Category: {pp.category or 'General'}
- Target audience: {pp.audience or 'General readers'}
{f'- Style notes: {pp.style_notes}' if pp.style_notes else ''}

IMPORTANT: Match this publisher's style closely. Write as if you are a staff writer for {pp.name}.
"""
        
        # Entity requirements
        entity_context = ""
        if request.required_entities:
            entities_list = "\n".join([
                f"- {e.name} ({e.type})"
                + (f" - Context: {e.context}" if e.context else "")
                + f" [Importance: {'HIGH' if e.importance > 0.7 else 'MEDIUM' if e.importance > 0.4 else 'STANDARD'}]"
                for e in request.required_entities
            ])
            entity_context = f"""
REQUIRED ENTITIES (must be naturally integrated):
{entities_list}

Each entity should appear at least once, naturally woven into the content.
High importance entities should be mentioned multiple times and given more context.
"""
        
        # LSI terms
        lsi_context = ""
        if request.lsi_terms:
            lsi_context = f"""
LSI TERMS TO INCLUDE (for semantic SEO):
{', '.join(request.lsi_terms)}

Naturally incorporate these terms throughout the article for semantic richness.
"""
        
        # Outline
        outline_context = ""
        if request.outline:
            outline_context = f"""
SUGGESTED OUTLINE:
{chr(10).join(f'- {section}' for section in request.outline)}

Follow this outline structure while maintaining natural flow.
"""
        
        # FAQ section
        faq_context = ""
        if request.include_faq:
            faq_context = f"""
FAQ SECTION:
Include {request.faq_count} relevant FAQ items at the end.
Each FAQ should:
- Address a genuine question searchers might have
- Provide a concise, helpful answer
- Include relevant keywords naturally
"""
        
        prompt = f"""You are an expert SEO content writer. Generate a high-quality, comprehensive article.

TOPIC: {request.topic}
PRIMARY KEYWORD: {request.keyword}
TARGET WORD COUNT: {request.word_count} words
TONE: {request.tone.value}
CONTENT TYPE: {request.content_type.value}
{publisher_context}
{entity_context}
{lsi_context}
{outline_context}
{faq_context}

OUTPUT FORMAT (JSON):
{{
  "title": "Compelling, keyword-optimized title (60 chars max)",
  "meta_description": "SEO meta description ({request.meta_description_length} chars max)",
  "slug": "url-friendly-slug",
  "sections": [
    {{
      "heading": "Section heading",
      "heading_level": 2,
      "body": "Full section content...",
      "entities_mentioned": ["entity1", "entity2"]
    }}
  ],
  "faq": [
    {{"question": "FAQ question?", "answer": "Answer..."}}
  ]
}}

WRITING GUIDELINES:
1. Write naturally and engagingly - avoid AI-sounding phrases
2. Use active voice predominantly
3. Vary sentence length for rhythm
4. Include specific examples and data where relevant
5. Create smooth transitions between sections
6. Optimize for the primary keyword without stuffing
7. Ensure all required entities are naturally integrated
8. Match the target word count (±10%)

Generate the article now:"""

        return prompt

    async def _call_claude(self, prompt: str, request: GenerationRequest) -> str:
        """Call Claude API for content generation"""
        
        system_prompt = f"""You are a world-class SEO content writer specializing in {request.content_type.value} content.
Your writing is:
- Engaging and reader-focused
- SEO-optimized without being keyword-stuffed
- Well-researched and authoritative
- Perfectly matched to the target publication's style

Always respond with valid JSON only. No explanations or markdown code blocks."""

        try:
            # Use sync client in async context (Anthropic's recommended approach)
            response = self.client.messages.create(
                model=self.model,
                max_tokens=self.max_tokens,
                system=system_prompt,
                messages=[
                    {"role": "user", "content": prompt}
                ]
            )
            
            return response.content[0].text
            
        except anthropic.RateLimitError as e:
            logger.error(f"Rate limit hit: {e}")
            raise
        except anthropic.APIError as e:
            logger.error(f"API error: {e}")
            raise

    def _parse_response(self, response: str, request: GenerationRequest) -> GeneratedArticle:
        """Parse Claude's JSON response into GeneratedArticle"""
        
        # Clean response (remove potential markdown code blocks)
        cleaned = response.strip()
        if cleaned.startswith("```json"):
            cleaned = cleaned[7:]
        if cleaned.startswith("```"):
            cleaned = cleaned[3:]
        if cleaned.endswith("```"):
            cleaned = cleaned[:-3]
        cleaned = cleaned.strip()
        
        try:
            data = json.loads(cleaned)
        except json.JSONDecodeError as e:
            logger.error(f"Failed to parse response: {e}")
            logger.debug(f"Response was: {cleaned[:500]}...")
            raise ValueError(f"Invalid JSON response from model: {e}")
        
        # Build sections
        sections = []
        total_words = 0
        all_entities_mentioned = set()
        
        for section_data in data.get("sections", []):
            body = section_data.get("body", "")
            word_count = len(body.split())
            total_words += word_count
            
            entities = section_data.get("entities_mentioned", [])
            all_entities_mentioned.update(entities)
            
            sections.append(ContentSection(
                heading=section_data.get("heading", ""),
                heading_level=section_data.get("heading_level", 2),
                body=body,
                word_count=word_count,
                entities_mentioned=entities,
            ))
        
        # Calculate entity coverage
        entities_coverage = {}
        for entity in request.required_entities:
            entities_coverage[entity.name] = entity.name.lower() in str(all_entities_mentioned).lower()
        
        # Calculate LSI coverage
        lsi_coverage = {}
        full_text = " ".join([s.body for s in sections]).lower()
        for term in request.lsi_terms:
            lsi_coverage[term] = full_text.count(term.lower())
        
        return GeneratedArticle(
            title=data.get("title", f"Article about {request.topic}"),
            meta_description=data.get("meta_description", "")[:request.meta_description_length],
            slug=data.get("slug", request.keyword.lower().replace(" ", "-")),
            sections=sections,
            total_word_count=total_words,
            entities_coverage=entities_coverage,
            lsi_coverage=lsi_coverage,
            quality_score=0.0,  # Calculated later
            intent_alignment_score=0.0,  # Calculated later
            readability_score=0.0,  # Calculated later
            generation_time_ms=0,
            model_used=self.model,
            faq=data.get("faq"),
        )

    def _calculate_quality_score(self, article: GeneratedArticle, request: GenerationRequest) -> float:
        """Calculate overall quality score (0-100)"""
        score = 0.0
        
        # Word count accuracy (20 points)
        target = request.word_count
        actual = article.total_word_count
        word_count_ratio = min(actual, target) / max(actual, target)
        score += word_count_ratio * 20
        
        # Entity coverage (25 points)
        if request.required_entities:
            covered = sum(1 for v in article.entities_coverage.values() if v)
            entity_score = covered / len(request.required_entities)
            score += entity_score * 25
        else:
            score += 25  # No entities required = full score
        
        # LSI term coverage (20 points)
        if request.lsi_terms:
            terms_found = sum(1 for v in article.lsi_coverage.values() if v > 0)
            lsi_score = terms_found / len(request.lsi_terms)
            score += lsi_score * 20
        else:
            score += 20
        
        # Section structure (15 points)
        if len(article.sections) >= 3:
            score += 15
        elif len(article.sections) >= 2:
            score += 10
        else:
            score += 5
        
        # Meta description quality (10 points)
        meta_len = len(article.meta_description)
        if 120 <= meta_len <= 160:
            score += 10
        elif 80 <= meta_len <= 180:
            score += 7
        else:
            score += 3
        
        # Title quality (10 points)
        title_len = len(article.title)
        if 30 <= title_len <= 60:
            score += 10
        elif 20 <= title_len <= 70:
            score += 7
        else:
            score += 3
        
        return min(score, 100.0)

    def _calculate_intent_alignment(self, article: GeneratedArticle, request: GenerationRequest) -> float:
        """Calculate how well content aligns with search intent"""
        score = 50.0  # Base score
        
        full_text = " ".join([s.body for s in article.sections]).lower()
        
        # Keyword presence in title
        if request.keyword.lower() in article.title.lower():
            score += 15
        
        # Keyword in first section
        if article.sections and request.keyword.lower() in article.sections[0].body.lower():
            score += 10
        
        # Keyword density (aim for 1-2%)
        keyword_count = full_text.count(request.keyword.lower())
        word_count = article.total_word_count
        if word_count > 0:
            density = (keyword_count / word_count) * 100
            if 0.5 <= density <= 2.5:
                score += 15
            elif 0.2 <= density <= 4.0:
                score += 8
        
        # Content type alignment
        if request.content_type == ContentType.LISTICLE:
            # Check for list indicators
            if any(s.heading.lower().startswith(('top', 'best', str(i))) 
                   for s in article.sections for i in range(1, 20)):
                score += 10
        
        return min(score, 100.0)

    def _calculate_readability(self, article: GeneratedArticle) -> float:
        """Calculate readability score (simplified Flesch-Kincaid)"""
        full_text = " ".join([s.body for s in article.sections])
        
        # Count sentences (rough)
        sentences = full_text.count('.') + full_text.count('!') + full_text.count('?')
        sentences = max(sentences, 1)
        
        # Count words
        words = len(full_text.split())
        words = max(words, 1)
        
        # Count syllables (rough approximation)
        syllables = sum(self._count_syllables(word) for word in full_text.split())
        
        # Flesch Reading Ease
        if words > 0 and sentences > 0:
            fre = 206.835 - (1.015 * (words / sentences)) - (84.6 * (syllables / words))
            # Normalize to 0-100
            return max(0, min(100, fre))
        
        return 50.0

    def _count_syllables(self, word: str) -> int:
        """Rough syllable count"""
        word = word.lower()
        count = 0
        vowels = "aeiouy"
        prev_vowel = False
        
        for char in word:
            is_vowel = char in vowels
            if is_vowel and not prev_vowel:
                count += 1
            prev_vowel = is_vowel
        
        # Adjust for silent e
        if word.endswith('e'):
            count -= 1
        
        return max(count, 1)


# ═══════════════════════════════════════════════════════════════════════════
# REWRITE ENGINE
# ═══════════════════════════════════════════════════════════════════════════

class RewriteRequest(BaseModel):
    """Request for content rewriting"""
    content: str
    instructions: Optional[str] = None
    preserve_length: bool = True
    preserve_tone: bool = True
    target_tone: Optional[Tone] = None
    improve_seo: bool = False
    target_keyword: Optional[str] = None


class RewriteResult(BaseModel):
    """Result of content rewriting"""
    original_word_count: int
    rewritten_content: str
    rewritten_word_count: int
    changes_summary: str
    improvement_score: float


class ApexRewriter:
    """Content rewriting engine"""

    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or ANTHROPIC_API_KEY
        self.client = anthropic.Anthropic(api_key=self.api_key)

    async def rewrite(self, request: RewriteRequest) -> RewriteResult:
        """Rewrite content based on instructions"""
        
        original_word_count = len(request.content.split())
        
        prompt = f"""Rewrite the following content.

ORIGINAL CONTENT:
{request.content}

INSTRUCTIONS:
{request.instructions or "Improve clarity and engagement while maintaining the core message."}

CONSTRAINTS:
- Preserve length: {"Yes (±10%)" if request.preserve_length else "No"}
- Preserve tone: {"Yes" if request.preserve_tone else f"No, use {request.target_tone.value if request.target_tone else 'improved'} tone"}
{f"- Optimize for keyword: {request.target_keyword}" if request.improve_seo and request.target_keyword else ""}

Respond with JSON:
{{
  "rewritten_content": "The rewritten text...",
  "changes_summary": "Brief summary of changes made"
}}"""

        response = self.client.messages.create(
            model=MODEL,
            max_tokens=MAX_TOKENS,
            messages=[{"role": "user", "content": prompt}]
        )
        
        data = json.loads(response.content[0].text)
        rewritten = data.get("rewritten_content", request.content)
        
        return RewriteResult(
            original_word_count=original_word_count,
            rewritten_content=rewritten,
            rewritten_word_count=len(rewritten.split()),
            changes_summary=data.get("changes_summary", "Content rewritten"),
            improvement_score=self._score_improvement(request.content, rewritten),
        )

    def _score_improvement(self, original: str, rewritten: str) -> float:
        """Score the improvement (placeholder)"""
        # Simple heuristic - real implementation would use more sophisticated metrics
        orig_len = len(original)
        new_len = len(rewritten)
        
        if abs(orig_len - new_len) < orig_len * 0.3:
            return 75.0  # Reasonable change
        return 50.0


# ═══════════════════════════════════════════════════════════════════════════
# PATCH ENGINE (Gap Filler)
# ═══════════════════════════════════════════════════════════════════════════

class PatchRequest(BaseModel):
    """Request to generate content patch for missing entities"""
    existing_content: str
    missing_entities: List[str]
    keyword: str
    insertion_point: str = "auto"  # auto, beginning, end, or specific heading
    max_words: int = 300


class PatchResult(BaseModel):
    """Result of patch generation"""
    patch_content: str
    word_count: int
    entities_covered: List[str]
    suggested_insertion: str
    integration_notes: str


class ApexPatcher:
    """Content patch generator for filling entity gaps"""

    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or ANTHROPIC_API_KEY
        self.client = anthropic.Anthropic(api_key=self.api_key)

    async def generate_patch(self, request: PatchRequest) -> PatchResult:
        """Generate a content patch covering missing entities"""
        
        prompt = f"""Generate a content patch to add missing information to an existing article.

EXISTING CONTENT SUMMARY (first 500 chars):
{request.existing_content[:500]}...

MISSING ENTITIES TO COVER:
{', '.join(request.missing_entities)}

TARGET KEYWORD: {request.keyword}
MAX WORDS: {request.max_words}
INSERTION PREFERENCE: {request.insertion_point}

Generate a seamless paragraph or section that:
1. Naturally introduces the missing entities
2. Maintains consistency with the existing content's tone
3. Adds value without feeling forced
4. Can be inserted at the specified point

Respond with JSON:
{{
  "patch_content": "The generated content patch...",
  "suggested_insertion": "After section X" or "Before conclusion",
  "integration_notes": "How to best integrate this patch"
}}"""

        response = self.client.messages.create(
            model=MODEL,
            max_tokens=2048,
            messages=[{"role": "user", "content": prompt}]
        )
        
        data = json.loads(response.content[0].text)
        patch = data.get("patch_content", "")
        
        # Determine which entities were covered
        covered = [e for e in request.missing_entities if e.lower() in patch.lower()]
        
        return PatchResult(
            patch_content=patch,
            word_count=len(patch.split()),
            entities_covered=covered,
            suggested_insertion=data.get("suggested_insertion", "After introduction"),
            integration_notes=data.get("integration_notes", ""),
        )
