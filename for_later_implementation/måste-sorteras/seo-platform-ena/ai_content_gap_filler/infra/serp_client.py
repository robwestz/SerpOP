from __future__ import annotations

from datetime import datetime
from typing import List

from ..domain.models import SerpSnapshot, SerpDocument, LanguageCode
from ..domain.logic import SerpClient


class DummySerpClient(SerpClient):
    """
    Development-only SERP client.

    Generates a synthetic SERP snapshot from the keyword itself. This allows
    the feature to be exercised end-to-end without connecting to a real SERP
    provider.
    """

    async def fetch_serp(
        self,
        keyword: str,
        language: str,
        market: str,
        max_results: int,
    ) -> SerpSnapshot:
        docs: List[SerpDocument] = []
        for rank in range(1, max_results + 1):
            docs.append(
                SerpDocument(
                    url=f"https://example.com/{keyword.replace(' ', '-')}/{rank}",
                    title=f"{keyword.title()} – Example insight {rank}",
                    snippet=f"This is a synthetic SERP snippet for '{keyword}' (result {rank}).",
                    rank=rank,
                    word_count_estimate=800 + rank * 50,
                    headings=[
                        f"What is {keyword}?",
                        f"{keyword.title()} benefits and use cases",
                        f"How to get started with {keyword}",
                    ],
                    last_crawled_at=datetime.utcnow(),
                )
            )

        # Map language string to enum if possible, default to EN
        try:
            lang_enum = LanguageCode(language)
        except ValueError:
            lang_enum = LanguageCode.EN

        snapshot = SerpSnapshot(
            keyword=keyword,
            language=lang_enum,
            market=market,
            captured_at=datetime.utcnow(),
            documents=docs,
        )
        return snapshot
