from __future__ import annotations

from dataclasses import dataclass
from typing import Protocol, runtime_checkable, Optional, List

from .models import (
    GapFillRequest,
    SerpSnapshot,
    GapTopic,
    ArticleOutlineSection,
    ArticleSpec,
    ArticleDraft,
    GapFillResponse,
)


@runtime_checkable
class SerpClient(Protocol):
    """Port interface for SERP / competitive data provider."""

    async def fetch_serp(
        self,
        keyword: str,
        language: str,
        market: str,
        max_results: int,
    ) -> SerpSnapshot:
        """
        Fetch a SERP snapshot for a given query + market.

        Implementations may call external APIs or internal search indices.
        """
        ...


@runtime_checkable
class ArticleGenerator(Protocol):
    """Port interface for article generation (BACOWR/APEX wrapper)."""

    async def generate_article(
        self,
        spec: ArticleSpec,
        context: Optional[dict] = None,
    ) -> ArticleDraft:
        """
        Generate a full article draft that satisfies the given spec.

        Implementations SHOULD:
        - Aim to meet or exceed spec.word_count_target.
        - Use spec.outline as the structural backbone.
        """
        ...


@dataclass
class GapAnalysisEngine:
    """
    Pure domain service that converts SERP data into a structured ArticleSpec.

    NOTE: This implementation uses heuristic logic only. In a production setup,
    this is a prime place to integrate SEI-X semantic clustering and topic
    relevance scoring.
    """

    default_min_word_count: int = 900

    def build_spec(
        self,
        request: GapFillRequest,
        serp_snapshot: SerpSnapshot,
    ) -> ArticleSpec:
        """
        Create an ArticleSpec from a SERP snapshot.

        High-level logic:
        - Derive candidate topics from document titles and headings.
        - Aggregate and score them by frequency (proxy for importance).
        - Build a simple yet effective H2-level outline from the top topics.
        """

        # Aggregate topic candidates by lowercased normalized label
        topic_counter: dict[str, int] = {}
        for doc in serp_snapshot.documents:
            self._accumulate_topic_labels(topic_counter, doc.title)
            if doc.headings:
                for h in doc.headings:
                    self._accumulate_topic_labels(topic_counter, h)

        # Convert counts into GapTopic objects
        topics: List[GapTopic] = []
        total_docs = len(serp_snapshot.documents)
        for idx, (label_norm, count) in enumerate(
            sorted(topic_counter.items(), key=lambda kv: kv[1], reverse=True)
        ):
            importance = min(1.0, 0.3 + 0.7 * (count / max(1, total_docs)))
            topic = GapTopic(
                id=f"t{idx+1}",
                label=label_norm,
                description=None,
                importance_score=importance,
                competitor_coverage_ratio=min(1.0, count / max(1, total_docs)),
                present_in_target=False,  # could be estimated with a content fetcher
            )
            topics.append(topic)

        if not topics:
            # Fallback topic if we couldn't derive anything semantic
            topics.append(
                GapTopic(
                    id="t1",
                    label=request.keyword.lower(),
                    description="Core intent of the query.",
                    importance_score=1.0,
                    competitor_coverage_ratio=1.0,
                    present_in_target=False,
                )
            )

        # Build a straightforward outline from top 5–8 topics
        top_topics = topics[:8]
        outline_sections: List[ArticleOutlineSection] = []

        # Intro
        intro_section = ArticleOutlineSection(
            heading=f"What is {request.keyword}?",
            slug="introduction",
            purpose="Introduce the main topic and clarify the search intent.",
            word_count_target=150,
            topics=[top_topics[0].id],
            children=[],
        )
        outline_sections.append(intro_section)

        # Main sections
        remaining_topics = top_topics[1:]
        per_section_word_target = 150
        for topic in remaining_topics:
            section = ArticleOutlineSection(
                heading=topic.label.capitalize(),
                slug=topic.label.replace(" ", "-"),
                purpose="Cover an important aspect of the query.",
                word_count_target=per_section_word_target,
                topics=[topic.id],
                children=[],
            )
            outline_sections.append(section)

        # Conclusion
        conclusion_section = ArticleOutlineSection(
            heading=f"{request.keyword} – summary and next steps",
            slug="summary-and-next-steps",
            purpose="Summarize key points and provide a clear CTA.",
            word_count_target=150,
            topics=[t.id for t in top_topics],
            children=[],
        )
        outline_sections.append(conclusion_section)

        # Ensure minimum word count
        total_outline_words = sum(s.word_count_target for s in outline_sections)
        target_words = max(request.min_word_count, total_outline_words)

        return ArticleSpec(
            keyword=request.keyword,
            target_url=request.target_url,
            language=request.language,
            market=request.market,
            word_count_target=target_words,
            primary_topics=topics,
            outline=outline_sections,
        )

    @staticmethod
    def _accumulate_topic_labels(counter: dict[str, int], raw_heading: str) -> None:
        label = raw_heading.strip().lower()
        if not label:
            return
        counter[label] = counter.get(label, 0) + 1


def evaluate_article_quality(article: ArticleDraft, context: Optional[dict] = None) -> float:
    """
    Simple structural quality function for ArticleDraft.

    Designed to be usable as an APEX QualityFunction[ArticleDraft] later on.
    This is intentionally deterministic and cheap to compute.
    """
    spec = article.spec
    score = 0.0
    max_score = 3.0

    # 1) Word count coverage
    if spec.word_count_target > 0:
        coverage = min(1.5, article.word_count / spec.word_count_target)
        score += coverage  # up to 1.5

    # 2) Heading coverage: article should contain all top-level section headings
    heading_hits = 0
    for section in spec.outline:
        if section.heading.lower() in article.body_markdown.lower():
            heading_hits += 1
    if spec.outline:
        score += heading_hits / len(spec.outline)  # up to 1.0

    # 3) Topic keyword presence (very rough proxy)
    topic_hits = 0
    body_lower = article.body_markdown.lower()
    for topic in spec.primary_topics[:10]:
        if topic.label.lower() in body_lower:
            topic_hits += 1
    if spec.primary_topics:
        score += topic_hits / min(len(spec.primary_topics), 10)  # up to 1.0

    # Normalize to [0, 1]
    normalized = max(0.0, min(1.0, score / max_score))
    return normalized


@dataclass
class ContentGapFillerService:
    """
    Main orchestration service for the AI Content Gap Filler feature.

    This service is deliberately light on infrastructure details so it can be
    used both from HTTP handlers and from internal jobs.
    """

    serp_client: SerpClient
    article_generator: ArticleGenerator
    default_min_word_count: int = 900

    async def analyze_and_generate(
        self, request: GapFillRequest
    ) -> GapFillResponse:
        # 1) Ensure minimum word count
        if request.min_word_count < self.default_min_word_count:
            request = request.model_copy(
                update={"min_word_count": self.default_min_word_count}
            )

        # 2) Fetch SERP snapshot
        serp_snapshot = await self.serp_client.fetch_serp(
            keyword=request.keyword,
            language=request.language.value,
            market=request.market,
            max_results=request.max_competitors,
        )

        # 3) Build ArticleSpec
        analysis_engine = GapAnalysisEngine(default_min_word_count=self.default_min_word_count)
        spec = analysis_engine.build_spec(request, serp_snapshot)

        warnings: List[str] = []

        # 4) Optionally generate article
        article: Optional[ArticleDraft] = None
        analysis_only = not request.generate_article

        if request.generate_article:
            article = await self.article_generator.generate_article(
                spec=spec,
                context={"serp_snapshot": serp_snapshot},
            )
            # Compute structural quality score
            quality = evaluate_article_quality(article, context=None)
            article = article.model_copy(update={"quality_score": quality})

            if quality < 0.7:
                warnings.append(
                    "Generated article quality_score < 0.7; consider manual review or refinement."
                )

            # Enforce minimum word count contract
            if article.word_count < spec.word_count_target:
                warnings.append(
                    f"Article word_count ({article.word_count}) is below spec.word_count_target "
                    f"({spec.word_count_target})."
                )

        return GapFillResponse(
            request=request,
            spec=spec,
            article=article,
            analysis_only=analysis_only,
            warnings=warnings,
        )
