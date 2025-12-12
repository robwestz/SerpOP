"""
Publisher Profiler

Analyzes target publishers to understand their content style:
- Tone and voice
- Article structure
- Formatting preferences
- Average metrics
- Audience characteristics
"""

import os
import re
import logging
from typing import Optional, List, Dict, Any
from dataclasses import dataclass
from urllib.parse import urlparse

import httpx
from bs4 import BeautifulSoup
from pydantic import BaseModel, Field

logger = logging.getLogger(__name__)


# ═══════════════════════════════════════════════════════════════════════════
# MODELS
# ═══════════════════════════════════════════════════════════════════════════

class PublisherAnalysis(BaseModel):
    """Complete publisher analysis result"""
    name: str
    url: str
    category: str
    audience: str
    
    # Tone analysis
    tone: str
    formality_score: float  # 0 (casual) to 1 (formal)
    
    # Structure
    avg_word_count: int
    avg_paragraph_length: int
    avg_sentence_length: int
    uses_subheadings: bool
    subheading_frequency: int
    
    # Formatting
    bullet_point_usage: str  # none, light, moderate, heavy
    uses_images: bool
    avg_images_per_article: float
    uses_pull_quotes: bool
    
    # SEO indicators
    avg_internal_links: float
    avg_external_links: float
    uses_schema_markup: bool
    
    # Derived profile
    style_notes: str
    content_guidelines: List[str]
    
    # Confidence
    confidence: float
    articles_analyzed: int


class ArticleMetrics(BaseModel):
    """Metrics from a single article"""
    url: str
    title: str
    word_count: int
    paragraph_count: int
    avg_paragraph_length: float
    sentence_count: int
    avg_sentence_length: float
    heading_count: int
    bullet_points: int
    image_count: int
    internal_links: int
    external_links: int


# ═══════════════════════════════════════════════════════════════════════════
# PROFILER
# ═══════════════════════════════════════════════════════════════════════════

class PublisherProfiler:
    """Analyzes publisher content style"""

    def __init__(self):
        self.http_client = httpx.AsyncClient(
            timeout=30.0,
            follow_redirects=True,
            headers={
                "User-Agent": "Mozilla/5.0 (compatible; SEOBot/1.0; +https://example.com/bot)"
            }
        )

    async def analyze(self, url: str, sample_size: int = 5) -> PublisherAnalysis:
        """Analyze a publisher from their URL"""
        
        logger.info(f"Analyzing publisher: {url}")
        
        # Parse domain
        parsed = urlparse(url)
        domain = parsed.netloc or parsed.path
        
        # Fetch homepage to find articles
        try:
            homepage = await self._fetch_page(url)
            article_urls = self._extract_article_urls(homepage, url)[:sample_size]
        except Exception as e:
            logger.warning(f"Could not fetch homepage: {e}")
            article_urls = [url]  # Analyze the provided URL
        
        # Analyze articles
        articles: List[ArticleMetrics] = []
        for article_url in article_urls:
            try:
                metrics = await self._analyze_article(article_url)
                if metrics:
                    articles.append(metrics)
            except Exception as e:
                logger.warning(f"Could not analyze {article_url}: {e}")
        
        if not articles:
            # Return default profile
            return self._default_profile(domain, url)
        
        # Aggregate metrics
        return self._aggregate_analysis(domain, url, articles)

    async def analyze_competitors(
        self, 
        urls: List[str]
    ) -> Dict[str, Any]:
        """Analyze multiple competitor URLs"""
        
        results = {}
        for url in urls:
            try:
                metrics = await self._analyze_article(url)
                if metrics:
                    results[url] = {
                        "word_count": metrics.word_count,
                        "structure": {
                            "paragraphs": metrics.paragraph_count,
                            "headings": metrics.heading_count,
                            "bullet_points": metrics.bullet_points,
                        },
                        "links": {
                            "internal": metrics.internal_links,
                            "external": metrics.external_links,
                        }
                    }
            except Exception as e:
                logger.warning(f"Could not analyze competitor {url}: {e}")
        
        # Aggregate
        if results:
            avg_words = sum(r["word_count"] for r in results.values()) / len(results)
            avg_headings = sum(r["structure"]["headings"] for r in results.values()) / len(results)
            
            return {
                "competitors_analyzed": len(results),
                "avg_word_count": int(avg_words),
                "avg_headings": int(avg_headings),
                "details": results,
                "recommendation": self._competitor_recommendation(results),
            }
        
        return {"competitors_analyzed": 0, "details": {}}

    async def _fetch_page(self, url: str) -> str:
        """Fetch page HTML"""
        response = await self.http_client.get(url)
        response.raise_for_status()
        return response.text

    def _extract_article_urls(self, html: str, base_url: str) -> List[str]:
        """Extract article URLs from homepage"""
        soup = BeautifulSoup(html, "html.parser")
        urls = []
        
        # Look for common article link patterns
        for link in soup.find_all("a", href=True):
            href = link["href"]
            
            # Skip non-article links
            if any(x in href.lower() for x in [
                "category", "tag", "author", "about", "contact",
                "privacy", "terms", "login", "signup", "#"
            ]):
                continue
            
            # Look for article patterns
            if any(pattern in href for pattern in [
                "/blog/", "/news/", "/article/", "/post/",
                "/20", "/19",  # Year patterns
            ]) or href.count("/") >= 2:
                
                # Make absolute URL
                if href.startswith("/"):
                    parsed = urlparse(base_url)
                    href = f"{parsed.scheme}://{parsed.netloc}{href}"
                elif not href.startswith("http"):
                    href = f"{base_url.rstrip('/')}/{href}"
                
                if href not in urls:
                    urls.append(href)
        
        return urls

    async def _analyze_article(self, url: str) -> Optional[ArticleMetrics]:
        """Analyze a single article"""
        try:
            html = await self._fetch_page(url)
            soup = BeautifulSoup(html, "html.parser")
            
            # Find main content
            content = self._extract_main_content(soup)
            if not content:
                return None
            
            # Get title
            title_elem = soup.find("h1") or soup.find("title")
            title = title_elem.get_text(strip=True) if title_elem else "Unknown"
            
            # Count metrics
            text = content.get_text()
            words = text.split()
            word_count = len(words)
            
            paragraphs = content.find_all("p")
            paragraph_count = len(paragraphs)
            
            sentences = re.split(r'[.!?]+', text)
            sentence_count = len([s for s in sentences if s.strip()])
            
            headings = content.find_all(["h1", "h2", "h3", "h4", "h5", "h6"])
            heading_count = len(headings)
            
            bullets = content.find_all(["li"])
            bullet_count = len(bullets)
            
            images = content.find_all("img")
            image_count = len(images)
            
            links = content.find_all("a", href=True)
            parsed_base = urlparse(url)
            internal_links = sum(1 for a in links if parsed_base.netloc in str(a.get("href", "")))
            external_links = len(links) - internal_links
            
            return ArticleMetrics(
                url=url,
                title=title[:100],
                word_count=word_count,
                paragraph_count=paragraph_count,
                avg_paragraph_length=word_count / max(paragraph_count, 1),
                sentence_count=sentence_count,
                avg_sentence_length=word_count / max(sentence_count, 1),
                heading_count=heading_count,
                bullet_points=bullet_count,
                image_count=image_count,
                internal_links=internal_links,
                external_links=external_links,
            )
            
        except Exception as e:
            logger.error(f"Error analyzing article {url}: {e}")
            return None

    def _extract_main_content(self, soup: BeautifulSoup):
        """Extract main article content"""
        # Try common content containers
        selectors = [
            "article",
            '[class*="content"]',
            '[class*="article"]',
            '[class*="post"]',
            "main",
            '[role="main"]',
        ]
        
        for selector in selectors:
            content = soup.select_one(selector)
            if content and len(content.get_text()) > 200:
                return content
        
        # Fallback to body
        return soup.find("body")

    def _aggregate_analysis(
        self,
        domain: str,
        url: str,
        articles: List[ArticleMetrics],
    ) -> PublisherAnalysis:
        """Aggregate article metrics into publisher profile"""
        
        n = len(articles)
        
        # Calculate averages
        avg_words = sum(a.word_count for a in articles) / n
        avg_para_len = sum(a.avg_paragraph_length for a in articles) / n
        avg_sent_len = sum(a.avg_sentence_length for a in articles) / n
        avg_headings = sum(a.heading_count for a in articles) / n
        avg_bullets = sum(a.bullet_points for a in articles) / n
        avg_images = sum(a.image_count for a in articles) / n
        avg_internal = sum(a.internal_links for a in articles) / n
        avg_external = sum(a.external_links for a in articles) / n
        
        # Determine characteristics
        uses_subheadings = avg_headings >= 2
        subheading_freq = int(avg_words / max(avg_headings, 1)) if avg_headings > 0 else 300
        
        # Bullet point usage
        if avg_bullets == 0:
            bullet_usage = "none"
        elif avg_bullets < 5:
            bullet_usage = "light"
        elif avg_bullets < 15:
            bullet_usage = "moderate"
        else:
            bullet_usage = "heavy"
        
        # Determine tone/formality
        formality = self._calculate_formality(avg_sent_len, avg_para_len)
        tone = self._determine_tone(formality, bullet_usage)
        
        # Category detection (simplified)
        category = self._detect_category(domain, articles)
        audience = self._detect_audience(formality, category)
        
        # Generate style notes
        style_notes = self._generate_style_notes(
            avg_words, avg_sent_len, bullet_usage, uses_subheadings, avg_images
        )
        
        # Content guidelines
        guidelines = self._generate_guidelines(
            avg_words, subheading_freq, bullet_usage, avg_internal, avg_external
        )
        
        return PublisherAnalysis(
            name=domain,
            url=url,
            category=category,
            audience=audience,
            tone=tone,
            formality_score=formality,
            avg_word_count=int(avg_words),
            avg_paragraph_length=int(avg_para_len),
            avg_sentence_length=int(avg_sent_len),
            uses_subheadings=uses_subheadings,
            subheading_frequency=subheading_freq,
            bullet_point_usage=bullet_usage,
            uses_images=avg_images > 0,
            avg_images_per_article=round(avg_images, 1),
            uses_pull_quotes=False,  # Would need more analysis
            avg_internal_links=round(avg_internal, 1),
            avg_external_links=round(avg_external, 1),
            uses_schema_markup=False,  # Would need separate check
            style_notes=style_notes,
            content_guidelines=guidelines,
            confidence=min(0.5 + (n * 0.1), 0.95),
            articles_analyzed=n,
        )

    def _calculate_formality(self, avg_sentence_len: float, avg_para_len: float) -> float:
        """Calculate formality score based on metrics"""
        # Longer sentences and paragraphs = more formal
        sent_score = min(avg_sentence_len / 30, 1.0)
        para_score = min(avg_para_len / 150, 1.0)
        return (sent_score + para_score) / 2

    def _determine_tone(self, formality: float, bullet_usage: str) -> str:
        """Determine tone from metrics"""
        if formality > 0.7:
            return "authoritative" if bullet_usage == "none" else "professional"
        elif formality > 0.4:
            return "professional" if bullet_usage in ["none", "light"] else "conversational"
        else:
            return "casual" if bullet_usage == "heavy" else "friendly"

    def _detect_category(self, domain: str, articles: List[ArticleMetrics]) -> str:
        """Detect publisher category"""
        domain_lower = domain.lower()
        
        categories = {
            "technology": ["tech", "digital", "software", "cyber", "ai", "data"],
            "business": ["business", "finance", "entrepreneur", "startup", "market"],
            "health": ["health", "medical", "wellness", "fitness", "nutrition"],
            "lifestyle": ["lifestyle", "fashion", "beauty", "travel", "food"],
            "news": ["news", "times", "post", "herald", "tribune"],
            "education": ["edu", "learn", "academy", "university", "college"],
        }
        
        for category, keywords in categories.items():
            if any(kw in domain_lower for kw in keywords):
                return category
        
        return "general"

    def _detect_audience(self, formality: float, category: str) -> str:
        """Detect target audience"""
        if category in ["technology", "business"]:
            return "professionals" if formality > 0.5 else "enthusiasts"
        elif category in ["health", "education"]:
            return "general public" if formality < 0.5 else "practitioners"
        else:
            return "general readers"

    def _generate_style_notes(
        self,
        avg_words: float,
        avg_sent_len: float,
        bullet_usage: str,
        uses_subheadings: bool,
        avg_images: float,
    ) -> str:
        """Generate human-readable style notes"""
        notes = []
        
        if avg_words < 800:
            notes.append("Prefers concise, shorter articles")
        elif avg_words > 1500:
            notes.append("Publishes comprehensive, in-depth content")
        else:
            notes.append("Standard article length")
        
        if avg_sent_len < 15:
            notes.append("Uses short, punchy sentences")
        elif avg_sent_len > 25:
            notes.append("Employs longer, complex sentences")
        
        if bullet_usage in ["moderate", "heavy"]:
            notes.append("Frequently uses bullet points and lists")
        
        if uses_subheadings:
            notes.append("Structured with clear subheadings")
        
        if avg_images > 2:
            notes.append("Visually rich with multiple images")
        
        return ". ".join(notes) + "."

    def _generate_guidelines(
        self,
        avg_words: float,
        subheading_freq: int,
        bullet_usage: str,
        avg_internal: float,
        avg_external: float,
    ) -> List[str]:
        """Generate content guidelines"""
        guidelines = [
            f"Target word count: {int(avg_words)} words (±15%)",
            f"Add subheading every ~{subheading_freq} words",
        ]
        
        if bullet_usage == "moderate":
            guidelines.append("Include 1-2 bulleted lists")
        elif bullet_usage == "heavy":
            guidelines.append("Use bullet points liberally")
        elif bullet_usage == "none":
            guidelines.append("Avoid bullet points, use prose")
        
        if avg_internal > 2:
            guidelines.append(f"Include ~{int(avg_internal)} internal links")
        
        if avg_external > 1:
            guidelines.append(f"Cite ~{int(avg_external)} external sources")
        
        return guidelines

    def _default_profile(self, domain: str, url: str) -> PublisherAnalysis:
        """Return default profile when analysis fails"""
        return PublisherAnalysis(
            name=domain,
            url=url,
            category="general",
            audience="general readers",
            tone="professional",
            formality_score=0.5,
            avg_word_count=1200,
            avg_paragraph_length=100,
            avg_sentence_length=18,
            uses_subheadings=True,
            subheading_frequency=200,
            bullet_point_usage="moderate",
            uses_images=True,
            avg_images_per_article=2.0,
            uses_pull_quotes=False,
            avg_internal_links=3.0,
            avg_external_links=2.0,
            uses_schema_markup=False,
            style_notes="Standard professional content style.",
            content_guidelines=[
                "Target word count: 1200 words",
                "Add subheading every ~200 words",
                "Include 1-2 bulleted lists",
                "Include ~3 internal links",
            ],
            confidence=0.3,
            articles_analyzed=0,
        )

    def _competitor_recommendation(self, results: Dict[str, Any]) -> str:
        """Generate recommendation based on competitor analysis"""
        word_counts = [r["word_count"] for r in results.values()]
        avg = sum(word_counts) / len(word_counts)
        max_words = max(word_counts)
        
        if max_words > avg * 1.3:
            return f"Consider matching the longest competitor ({max_words} words) to outrank"
        else:
            return f"Target {int(avg * 1.1)} words to exceed competitor average"

    async def close(self):
        """Close HTTP client"""
        await self.http_client.aclose()
