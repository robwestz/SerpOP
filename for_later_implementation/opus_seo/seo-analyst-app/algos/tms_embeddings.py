"""Topic Model Scoring (TMS) with Embeddings for SEO Analyst App.
Uses sentence-transformers if available, falls back to heuristic methods.
"""
from typing import List, Dict
import numpy as np
import polars as pl
import duckdb

# Try to import sentence-transformers
try:
    from sentence_transformers import SentenceTransformer
    EMBEDDINGS_AVAILABLE = True
except ImportError:
    SentenceTransformer = None
    EMBEDDINGS_AVAILABLE = False
    

class TMSScorer:
    """Topic Model Scoring for backlink relevance."""
    
    def __init__(self, con: duckdb.DuckDBPyConnection, use_embeddings: bool = True):
        """
        Initialize TMS scorer.
        
        Args:
            con: Database connection
            use_embeddings: Whether to try using embeddings (will fallback if unavailable)
        """
        self.con = con
        self.use_embeddings = use_embeddings and EMBEDDINGS_AVAILABLE
        self.model = None
        
        if self.use_embeddings:
            try:
                # Use a small, fast model
                self.model = SentenceTransformer('all-MiniLM-L6-v2')
            except Exception:
                self.use_embeddings = False
                
    def score_links(self, batch_size: int = 1000) -> pl.DataFrame:
        """
        Score all backlinks for topical relevance.
        
        Returns:
            DataFrame with columns: target_url, src_url, anchor_text, tms_score, method
        """
        # Get links with anchor text
        links_df = self._get_links_data()
        
        if links_df.is_empty():
            return links_df
            
        # Get target page data (titles, entities if available)
        target_data = self._get_target_data()
        
        # Score links
        if self.use_embeddings and self.model:
            scores_df = self._score_with_embeddings(links_df, target_data, batch_size)
        else:
            scores_df = self._score_with_heuristics(links_df, target_data)
            
        return scores_df
        
    def _get_links_data(self) -> pl.DataFrame:
        """Fetch backlinks data from database."""
        query = """
        SELECT DISTINCT
            dst_url as target_url,
            src_url,
            anchor_text,
            target_domain
        FROM backlinks
        WHERE anchor_text IS NOT NULL 
        AND anchor_text != ''
        AND LENGTH(anchor_text) > 2
        """
        
        result = self.con.execute(query).fetchdf()
        return pl.from_pandas(result)
        
    def _get_target_data(self) -> Dict[str, Dict[str, str]]:
        """
        Get target page metadata (simulated for now).
        In production, this would fetch from a pages/content table.
        """
        # For now, extract from URL structure
        target_data = {}
        
        urls = self.con.execute(
            "SELECT DISTINCT dst_url FROM backlinks WHERE dst_url IS NOT NULL"
        ).fetchall()
        
        for (url,) in urls:
            # Extract keywords from URL
            keywords = self._extract_url_keywords(url)
            target_data[url] = {
                'title': ' '.join(keywords),  # Simulated title
                'keywords': keywords,
                'entities': []  # Would be extracted from content
            }
            
        return target_data
        
    def _extract_url_keywords(self, url: str) -> List[str]:
        """Extract keywords from URL structure."""
        from urllib.parse import urlparse
        import re
        
        try:
            parsed = urlparse(url)
            path = parsed.path.strip('/')
            
            if not path:
                # Use domain as keyword
                domain = parsed.netloc.replace('www.', '')
                return [domain.split('.')[0]]
                
            # Split by separators
            parts = re.split(r'[-_/]', path)
            
            # Clean and filter
            keywords = [
                part.lower() 
                for part in parts
                if len(part) > 2 and not part.isdigit() and part.isalpha()
            ]
            
            return keywords[:5]
        except:
            return []
            
    def _score_with_embeddings(self, links_df: pl.DataFrame, target_data: Dict, 
                             batch_size: int) -> pl.DataFrame:
        """Score using sentence embeddings."""
        scores = []
        
        # Process in batches
        for i in range(0, len(links_df), batch_size):
            batch = links_df[i:i+batch_size]
            
            # Prepare texts
            anchor_texts = batch['anchor_text'].to_list()
            target_texts = []
            
            for row in batch.iter_rows(named=True):
                target_url = row['target_url']
                target_info = target_data.get(target_url, {})
                target_text = target_info.get('title', '') + ' ' + ' '.join(target_info.get('keywords', []))
                target_texts.append(target_text)
                
            # Encode
            try:
                anchor_embeddings = self.model.encode(anchor_texts, convert_to_numpy=True)
                target_embeddings = self.model.encode(target_texts, convert_to_numpy=True)
                
                # Calculate cosine similarity
                for j, (anchor_emb, target_emb) in enumerate(zip(anchor_embeddings, target_embeddings)):
                    similarity = self._cosine_similarity(anchor_emb, target_emb)
                    
                    row = batch.row(j, named=True)
                    scores.append({
                        'target_url': row['target_url'],
                        'src_url': row['src_url'],
                        'anchor_text': row['anchor_text'],
                        'tms_score': float(similarity),
                        'method': 'embeddings'
                    })
                    
            except Exception as e:
                # Fallback to heuristics for this batch
                print(f"Embedding error: {e}, falling back to heuristics for batch")
                heuristic_scores = self._score_batch_heuristic(batch, target_data)
                scores.extend(heuristic_scores)
                
        return pl.DataFrame(scores)
        
    def _score_with_heuristics(self, links_df: pl.DataFrame, target_data: Dict) -> pl.DataFrame:
        """Score using rule-based heuristics."""
        scores = []
        
        for row in links_df.iter_rows(named=True):
            score_data = self._score_single_heuristic(row, target_data)
            scores.append(score_data)
            
        return pl.DataFrame(scores)
        
    def _score_batch_heuristic(self, batch: pl.DataFrame, target_data: Dict) -> List[Dict]:
        """Score a batch using heuristics."""
        scores = []
        
        for row in batch.iter_rows(named=True):
            score_data = self._score_single_heuristic(row, target_data)
            scores.append(score_data)
            
        return scores
        
    def _score_single_heuristic(self, row: Dict, target_data: Dict) -> Dict:
        """Score a single link using heuristics."""
        anchor = row['anchor_text'].lower()
        target_url = row['target_url']
        target_info = target_data.get(target_url, {})
        
        # Get target keywords
        keywords = target_info.get('keywords', [])
        
        # Calculate score components
        category = self._categorize_anchor(anchor, keywords, target_info.get('entities', []))
        
        # Base scores by category
        category_scores = {
            'exact': 1.0,
            'partial': 0.8,
            'brand': 0.7,
            'entity': 0.75,
            'semantic': 0.6,
            'generic': 0.3,
            'url': 0.2
        }
        
        base_score = category_scores.get(category, 0.4)
        
        # Adjust for additional factors
        # Length factor (prefer meaningful anchors)
        length_factor = min(len(anchor.split()) / 4.0, 1.0)
        
        # Keyword overlap (Jaccard similarity)
        anchor_words = set(anchor.split())
        keyword_set = set(keywords)
        
        if anchor_words and keyword_set:
            jaccard = len(anchor_words & keyword_set) / len(anchor_words | keyword_set)
        else:
            jaccard = 0
            
        # Combine scores
        final_score = (base_score * 0.6) + (jaccard * 0.3) + (length_factor * 0.1)
        
        return {
            'target_url': target_url,
            'src_url': row['src_url'],
            'anchor_text': row['anchor_text'],
            'tms_score': float(min(final_score, 1.0)),
            'method': 'heuristic'
        }
        
    def _categorize_anchor(self, anchor: str, keywords: List[str], entities: List[str]) -> str:
        """Categorize anchor text."""
        anchor_lower = anchor.lower()
        
        # Check URL
        if any(x in anchor_lower for x in ['http://', 'https://', 'www.', '.com', '.org']):
            return 'url'
            
        # Check exact match
        if any(keyword == anchor_lower for keyword in keywords):
            return 'exact'
            
        # Check partial match
        if any(keyword in anchor_lower or anchor_lower in keyword for keyword in keywords):
            return 'partial'
            
        # Check entity match
        if any(entity.lower() in anchor_lower for entity in entities):
            return 'entity'
            
        # Check brand (simplified - look for domain-like patterns)
        if len(anchor_lower.split()) == 1 and anchor_lower.isalpha():
            return 'brand'
            
        # Check generic
        generic_terms = {'click here', 'here', 'read more', 'learn more', 'this', 'link', 'website'}
        if anchor_lower in generic_terms:
            return 'generic'
            
        # Check semantic (has some meaningful words)
        if len(anchor.split()) >= 2:
            return 'semantic'
            
        return 'generic'
        
    def _cosine_similarity(self, vec1: np.ndarray, vec2: np.ndarray) -> float:
        """Calculate cosine similarity between two vectors."""
        dot_product = np.dot(vec1, vec2)
        norm_product = np.linalg.norm(vec1) * np.linalg.norm(vec2)
        
        if norm_product == 0:
            return 0.0
            
        return dot_product / norm_product
        

def score_links(con: duckdb.DuckDBPyConnection, use_embeddings: bool = True) -> pl.DataFrame:
    """
    Main entry point for TMS scoring.
    
    Args:
        con: Database connection
        use_embeddings: Whether to try using embeddings
        
    Returns:
        DataFrame with TMS scores
    """
    scorer = TMSScorer(con, use_embeddings)
    return scorer.score_links()


if __name__ == "__main__":
    # Test execution
    con = duckdb.connect('seo_analyst.db')
    scores_df = score_links(con, use_embeddings=True)
    
    # Show sample results
    print("TMS Scoring Results:")
    print(scores_df.head(10))
    
    # Show method used
    method = scores_df['method'][0] if len(scores_df) > 0 else 'none'
    print(f"\nScoring method used: {method}")
    print(f"Embeddings available: {EMBEDDINGS_AVAILABLE}")
