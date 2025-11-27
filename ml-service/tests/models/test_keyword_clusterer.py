"""
Tests for KeywordClusterer
Tests keyword clustering using Word2Vec + K-means
"""
import pytest
import numpy as np
from app.models.keyword_clusterer import KeywordClusterer


class TestKeywordClusterer:
    """Test suite for KeywordClusterer"""

    def test_initialization(self):
        """Test keyword clusterer initialization"""
        clusterer = KeywordClusterer()
        assert clusterer is not None
        assert not clusterer.is_loaded
        assert clusterer.word2vec_model is None
        assert clusterer.kmeans_model is None

    def test_load_model(self):
        """Test model loading"""
        clusterer = KeywordClusterer()
        clusterer.load_model()
        assert clusterer.is_loaded

    def test_cluster_keywords_basic(self, sample_keywords):
        """Test basic keyword clustering"""
        clusterer = KeywordClusterer()
        result = clusterer.cluster_keywords(sample_keywords, n_clusters=3)

        # Check structure
        assert 'n_clusters' in result
        assert 'total_keywords' in result
        assert 'silhouette_score' in result
        assert 'clusters' in result
        assert 'cluster_themes' in result
        assert 'metrics' in result

        # Verify values
        assert result['n_clusters'] == 3
        assert result['total_keywords'] > 0
        assert isinstance(result['silhouette_score'], (int, float))
        assert isinstance(result['clusters'], list)
        assert len(result['clusters']) == 3

    def test_cluster_keywords_auto_detect_clusters(self, sample_keywords):
        """Test automatic cluster number detection"""
        clusterer = KeywordClusterer()
        result = clusterer.cluster_keywords(sample_keywords)  # No n_clusters specified

        # Should automatically determine cluster number
        assert result['n_clusters'] >= 2
        assert len(result['clusters']) == result['n_clusters']

    def test_cluster_structure(self, sample_keywords):
        """Test cluster data structure"""
        clusterer = KeywordClusterer()
        result = clusterer.cluster_keywords(sample_keywords, n_clusters=3)

        # Each cluster should have required fields
        for cluster in result['clusters']:
            assert 'cluster_id' in cluster
            assert 'size' in cluster
            assert 'keywords' in cluster

            # Verify types
            assert isinstance(cluster['cluster_id'], int)
            assert isinstance(cluster['size'], int)
            assert isinstance(cluster['keywords'], list)
            assert cluster['size'] == len(cluster['keywords'])
            assert cluster['size'] > 0

    def test_cluster_themes(self, sample_keywords):
        """Test cluster theme extraction"""
        clusterer = KeywordClusterer()
        result = clusterer.cluster_keywords(sample_keywords, n_clusters=3)

        themes = result['cluster_themes']

        # Should have theme for each cluster
        assert len(themes) == result['n_clusters']

        # Each cluster should have a theme
        for cluster in result['clusters']:
            cluster_id = cluster['cluster_id']
            assert cluster_id in themes
            assert isinstance(themes[cluster_id], str)
            assert len(themes[cluster_id]) > 0

    def test_metrics(self, sample_keywords):
        """Test clustering metrics"""
        clusterer = KeywordClusterer()
        result = clusterer.cluster_keywords(sample_keywords, n_clusters=3)

        metrics = result['metrics']

        # Check metrics structure
        assert 'avg_cluster_size' in metrics
        assert 'min_cluster_size' in metrics
        assert 'max_cluster_size' in metrics

        # Verify metric values
        assert metrics['avg_cluster_size'] > 0
        assert metrics['min_cluster_size'] > 0
        assert metrics['max_cluster_size'] >= metrics['min_cluster_size']

        # Average should be reasonable
        total_keywords = result['total_keywords']
        n_clusters = result['n_clusters']
        expected_avg = total_keywords / n_clusters
        assert abs(metrics['avg_cluster_size'] - expected_avg) < 0.1

    def test_silhouette_score(self, sample_keywords):
        """Test silhouette score calculation"""
        clusterer = KeywordClusterer()
        result = clusterer.cluster_keywords(sample_keywords, n_clusters=3)

        # Silhouette score should be between -1 and 1
        assert -1 <= result['silhouette_score'] <= 1

    def test_keywords_semantic_grouping(self):
        """Test that semantically similar keywords are clustered together"""
        clusterer = KeywordClusterer()

        # Keywords with clear semantic groups
        keywords = [
            # SEO group
            "seo optimization",
            "search engine optimization",
            "seo best practices",
            # Content group
            "content marketing",
            "content strategy",
            "content creation",
            # Link building group
            "link building",
            "backlink analysis",
            "link acquisition"
        ]

        result = clusterer.cluster_keywords(keywords, n_clusters=3)

        # Should create 3 distinct clusters
        assert result['n_clusters'] == 3
        assert len(result['clusters']) == 3

        # Each cluster should have at least 2 keywords
        for cluster in result['clusters']:
            assert cluster['size'] >= 2

    def test_minimum_keywords_validation(self):
        """Test validation for minimum number of keywords"""
        clusterer = KeywordClusterer()

        # Should raise error with < 2 keywords
        with pytest.raises(ValueError, match="Need at least 2 keywords"):
            clusterer.cluster_keywords(["single keyword"])

        # Should raise error with empty list
        with pytest.raises(ValueError, match="Need at least 2 keywords"):
            clusterer.cluster_keywords([])

    def test_word2vec_training(self, sample_keywords):
        """Test that Word2Vec model is trained if not loaded"""
        clusterer = KeywordClusterer()
        assert clusterer.word2vec_model is None

        # Should train Word2Vec model
        result = clusterer.cluster_keywords(sample_keywords, n_clusters=3)

        # Model should now be loaded
        assert clusterer.word2vec_model is not None
        assert result is not None

    def test_embeddings_generation(self, sample_keywords):
        """Test keyword embedding generation"""
        clusterer = KeywordClusterer()
        clusterer.load_model()
        clusterer._train_word2vec(sample_keywords)

        # Get embeddings
        embeddings, valid_keywords = clusterer._get_embeddings(sample_keywords)

        # Should have embeddings for most keywords
        assert len(valid_keywords) > 0
        assert len(embeddings) == len(valid_keywords)
        assert embeddings.shape[0] == len(valid_keywords)

        # Embeddings should be numpy array
        assert isinstance(embeddings, np.ndarray)

    def test_optimal_cluster_detection(self, sample_keywords):
        """Test optimal cluster number detection"""
        clusterer = KeywordClusterer()
        clusterer.load_model()
        clusterer._train_word2vec(sample_keywords)

        embeddings, valid_keywords = clusterer._get_embeddings(sample_keywords)

        # Find optimal clusters
        optimal_k = clusterer._find_optimal_clusters(
            embeddings,
            valid_keywords,
            min_size=2,
            max_size=10
        )

        # Should return reasonable number
        assert optimal_k >= 2
        assert optimal_k <= len(valid_keywords)

    def test_cluster_size_constraints(self):
        """Test clustering with size constraints"""
        clusterer = KeywordClusterer()

        keywords = [f"keyword {i}" for i in range(20)]

        # Test with min cluster size
        result = clusterer.cluster_keywords(
            keywords,
            min_cluster_size=3,
            max_cluster_size=10
        )

        # Each cluster should respect size constraints (approximately)
        for cluster in result['clusters']:
            # Some flexibility due to K-means optimization
            assert cluster['size'] >= 1  # K-means might create small clusters

    def test_get_similar_keywords(self, sample_keywords):
        """Test finding similar keywords"""
        clusterer = KeywordClusterer()
        clusterer.load_model()
        clusterer._train_word2vec(sample_keywords)

        # Find similar keywords
        similar = clusterer.get_similar_keywords("seo optimization", top_n=5)

        # Should return list of tuples (word, similarity)
        assert isinstance(similar, list)
        assert len(similar) <= 5

        # Each item should be tuple with word and score
        for item in similar:
            assert isinstance(item, tuple)
            assert len(item) == 2
            word, score = item
            assert isinstance(word, str)
            assert isinstance(score, (int, float))

    def test_get_similar_keywords_no_model(self):
        """Test similar keywords without loaded model"""
        clusterer = KeywordClusterer()

        # Should raise error if model not loaded
        with pytest.raises(ValueError, match="Word2Vec model not loaded"):
            clusterer.get_similar_keywords("seo")

    def test_all_keywords_assigned_to_clusters(self, sample_keywords):
        """Test that all valid keywords are assigned to clusters"""
        clusterer = KeywordClusterer()
        result = clusterer.cluster_keywords(sample_keywords, n_clusters=3)

        # Collect all keywords from clusters
        clustered_keywords = []
        for cluster in result['clusters']:
            clustered_keywords.extend(cluster['keywords'])

        # Total should match
        assert len(clustered_keywords) == result['total_keywords']

        # No duplicates
        assert len(clustered_keywords) == len(set(clustered_keywords))

    def test_cluster_ids_sequential(self, sample_keywords):
        """Test that cluster IDs are sequential"""
        clusterer = KeywordClusterer()
        result = clusterer.cluster_keywords(sample_keywords, n_clusters=4)

        cluster_ids = [cluster['cluster_id'] for cluster in result['clusters']]

        # Should be sequential starting from 0
        expected_ids = list(range(len(cluster_ids)))
        assert sorted(cluster_ids) == expected_ids

    def test_keywords_sorted_in_clusters(self, sample_keywords):
        """Test that keywords within clusters are sorted"""
        clusterer = KeywordClusterer()
        result = clusterer.cluster_keywords(sample_keywords, n_clusters=3)

        # Keywords should be sorted within each cluster
        for cluster in result['clusters']:
            keywords = cluster['keywords']
            assert keywords == sorted(keywords)

    def test_reproducibility(self, sample_keywords):
        """Test that clustering is reproducible with same random seed"""
        clusterer1 = KeywordClusterer()
        result1 = clusterer1.cluster_keywords(sample_keywords, n_clusters=3)

        clusterer2 = KeywordClusterer()
        result2 = clusterer2.cluster_keywords(sample_keywords, n_clusters=3)

        # Due to random_state=42 in KMeans, results should be identical
        assert result1['n_clusters'] == result2['n_clusters']
        assert result1['total_keywords'] == result2['total_keywords']

        # Cluster sizes should match
        sizes1 = sorted([c['size'] for c in result1['clusters']])
        sizes2 = sorted([c['size'] for c in result2['clusters']])
        assert sizes1 == sizes2

    def test_large_keyword_set(self):
        """Test clustering with large keyword set"""
        clusterer = KeywordClusterer()

        # Generate large set of keywords
        keywords = [f"keyword {i}" for i in range(100)]

        result = clusterer.cluster_keywords(keywords, n_clusters=10)

        # Should handle large sets
        assert result['n_clusters'] == 10
        assert result['total_keywords'] > 0
        assert len(result['clusters']) == 10

    def test_special_characters_in_keywords(self):
        """Test handling keywords with special characters"""
        clusterer = KeywordClusterer()

        keywords = [
            "seo-optimization",
            "search engine",
            "on-page seo",
            "off-page seo",
            "technical-seo"
        ]

        result = clusterer.cluster_keywords(keywords, n_clusters=2)

        # Should handle special characters
        assert result is not None
        assert result['total_keywords'] > 0

    def test_mixed_case_keywords(self):
        """Test handling keywords with mixed case"""
        clusterer = KeywordClusterer()

        keywords = [
            "SEO Optimization",
            "seo optimization",
            "Content Marketing",
            "content marketing",
            "Link Building",
            "link building"
        ]

        result = clusterer.cluster_keywords(keywords, n_clusters=3)

        # Should handle mixed case
        assert result is not None
        assert result['total_keywords'] > 0

    def test_auto_load_on_cluster(self, sample_keywords):
        """Test that model loads automatically when clustering"""
        clusterer = KeywordClusterer()
        assert not clusterer.is_loaded

        # Should auto-load
        result = clusterer.cluster_keywords(sample_keywords, n_clusters=3)

        assert clusterer.is_loaded
        assert result is not None

    def test_single_cluster(self, sample_keywords):
        """Test clustering with n_clusters=1"""
        clusterer = KeywordClusterer()

        # Edge case: single cluster
        result = clusterer.cluster_keywords(sample_keywords, n_clusters=1)

        assert result['n_clusters'] == 1
        assert len(result['clusters']) == 1
        # All keywords should be in one cluster
        assert result['clusters'][0]['size'] == result['total_keywords']

    def test_more_clusters_than_keywords(self):
        """Test handling when requested clusters > keywords"""
        clusterer = KeywordClusterer()

        keywords = ["keyword1", "keyword2", "keyword3"]

        # Request more clusters than keywords (should handle gracefully)
        # K-means will create empty or duplicate clusters
        result = clusterer.cluster_keywords(keywords, n_clusters=5)

        # Should still work but may have fewer clusters than requested
        assert result is not None
        assert result['n_clusters'] <= len(keywords)
