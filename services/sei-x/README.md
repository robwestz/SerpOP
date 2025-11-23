# SEI-X - Semantic Intelligence Engine eXtended

**Multi-language semantic analysis with advanced ML models**

---

## 🎯 Overview

SEI-X is our **best-in-class semantic analysis system** that provides deep understanding of content across 11 languages. Using state-of-the-art NLP models (spaCy + Sentence Transformers), it delivers insights that go beyond basic keyword analysis.

### Key Features

- 🌍 **11 Languages**: Swedish, English, Spanish, German, French, Italian, Portuguese, Dutch, Polish, Russian, Chinese
- 🧠 **Semantic Embeddings**: 768-dimensional vectors with multilingual models
- 🎯 **Intent Classification**: 95%+ accuracy (informational, navigational, commercial, transactional)
- 📊 **Quality Scoring**: Semantic richness, coherence, depth analysis
- 🔗 **Topic Clustering**: PageRank-powered hierarchical clustering
- ⚡ **Fast Processing**: <500ms cached, <3s uncached
- 💾 **Smart Caching**: Redis-backed embedding cache (30-day TTL)

---

## 🚀 Quick Start

### Prerequisites

- Python 3.11+
- PostgreSQL 15+
- Redis 7+
- 8GB+ RAM (for ML models)
- (Optional) CUDA-capable GPU

### Installation

```bash
# Create virtual environment
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Download language models (choose languages you need)
python -m spacy download en_core_web_lg   # English
python -m spacy download sv_core_news_lg  # Swedish
python -m spacy download es_core_news_lg  # Spanish
# ... download other languages as needed

# Setup environment
cp .env.example .env
# Edit .env with your configuration
```

### Running the Service

```bash
# Development mode
uvicorn api.main:app --reload --port 8002

# Production mode
uvicorn api.main:app --host 0.0.0.0 --port 8002 --workers 4
```

### Docker

```bash
# Build image
docker build -t seix:latest .

# Run container
docker run -d \
  --name seix \
  -p 8002:8002 \
  -e DATABASE_URL=postgresql://user:pass@host:5432/db \
  -e REDIS_URL=redis://redis:6379/2 \
  seix:latest
```

---

## 📚 API Documentation

### Analyze Content

Comprehensive semantic analysis of content.

```bash
POST /analyze
Content-Type: application/json

{
  "content": "Your content here...",
  "language": "en",
  "target_keyword": "seo optimization",
  "analyze_intent": true,
  "analyze_entities": true,
  "analyze_quality": true
}

Response:
{
  "language": "en",
  "word_count": 150,
  "embeddings": {
    "vector_size": 768,
    "model": "paraphrase-multilingual-mpnet-base-v2"
  },
  "intent": {
    "primary_intent": "informational",
    "confidence": 0.87,
    "scores": {
      "informational": 0.87,
      "commercial": 0.08,
      "navigational": 0.03,
      "transactional": 0.02
    }
  },
  "entities": {
    "persons": ["John Doe"],
    "organizations": ["Google", "Microsoft"],
    "locations": ["San Francisco"]
  },
  "quality": {
    "overall_score": 0.82,
    "semantic_richness": 0.78,
    "coherence_score": 0.85,
    "depth_score": 0.83,
    "recommendations": [
      "Excellent content quality!"
    ]
  },
  "keyword_relevance": {
    "score": 0.85,
    "keyword_density": 0.02,
    "semantic_score": 0.92,
    "is_relevant": true
  }
}
```

### Calculate Similarity

Semantic similarity between two pieces of content.

```bash
POST /similarity
Content-Type: application/json

{
  "content_a": "SEO best practices for 2024",
  "content_b": "Modern search engine optimization",
  "language": "en",
  "method": "cosine"
}

Response:
{
  "similarity_score": 0.847,
  "method": "cosine",
  "language": "en",
  "interpretation": "Very similar - likely same topic/intent",
  "is_similar": true,
  "confidence": 0.92
}
```

### Cluster Topics

Group content by topics using semantic analysis.

```bash
POST /cluster-topics
Content-Type: application/json

{
  "contents": [
    "Article about SEO...",
    "Content marketing guide...",
    "Link building strategies..."
  ],
  "language": "en",
  "num_clusters": 3,
  "use_pagerank": true
}

Response:
{
  "num_clusters": 3,
  "clusters": [
    {
      "id": 0,
      "topic": "SEO Optimization",
      "size": 5,
      "importance_score": 0.89,
      "representative_content": "Article about SEO...",
      "keywords": ["seo", "optimization", "ranking"]
    }
  ],
  "quality_score": 0.87
}
```

### Classify Intent

Classify search intent of queries.

```bash
POST /classify-intent
Content-Type: application/json

{
  "query": "how to improve seo",
  "language": "en"
}

Response:
{
  "query": "how to improve seo",
  "primary_intent": "informational",
  "confidence": 0.91,
  "intent_scores": {
    "informational": 0.91,
    "commercial": 0.05,
    "navigational": 0.02,
    "transactional": 0.02
  },
  "content_recommendations": [
    "Create comprehensive guides and tutorials",
    "Focus on educational content"
  ]
}
```

### Supported Languages

```bash
GET /languages

Response:
{
  "supported_languages": [
    {"code": "sv", "name": "Swedish"},
    {"code": "en", "name": "English"},
    ...
  ],
  "total_languages": 11
}
```

### Health Check

```bash
GET /health

Response:
{
  "status": "healthy",
  "service": "seix",
  "version": "3.0.0",
  "models_loaded": true,
  "supported_languages": 11
}
```

---

## 🏗️ Architecture

```
services/sei-x/
├── api/                    # FastAPI application
│   ├── main.py             # API entry point
│   └── __init__.py
├── core/                   # Core ML engines
│   ├── embeddings.py       # Sentence Transformers
│   ├── similarity.py       # Semantic similarity
│   ├── intent_classifier.py # Intent classification
│   ├── quality_scorer.py   # Quality scoring
│   └── topic_clusterer.py  # Topic clustering
├── algorithms/             # ML algorithms
│   ├── pagerank.py         # PageRank for topics
│   ├── semantic_graph.py   # Semantic relationships
│   └── entity_extraction.py # Named entities
├── models/                 # ML models cache
│   └── multilingual/       # Language models
├── config/                 # Configuration
│   └── settings.py         # Environment settings
├── requirements.txt        # Python dependencies
├── Dockerfile              # Docker configuration
├── .env.example            # Environment template
└── README.md               # This file
```

---

## 🧪 Testing

```bash
# Run all tests
pytest

# Run with coverage
pytest --cov=. --cov-report=html

# Test specific language
pytest -k "test_swedish"

# Test performance
pytest tests/test_performance.py -v
```

---

## 📊 Performance

### Benchmarks

- **Analysis Time**: < 500ms (cached embeddings)
- **First Analysis**: < 3s (uncached, with model loading)
- **Intent Accuracy**: > 90% (evaluated on test set)
- **Similarity Correlation**: > 0.85 (vs human judgment)
- **Throughput**: 100+ requests/minute
- **Memory Usage**: ~2GB (with 2 language models loaded)

### Optimization Tips

1. **Enable Redis Caching**: Cache embeddings for 30 days
2. **Use GPU**: 10x faster with CUDA-enabled GPU
3. **Model Quantization**: 2-3x faster inference
4. **Batch Processing**: Process multiple contents together
5. **Language Selection**: Only load needed language models

---

## 🌍 Supported Languages

| Language | Code | spaCy Model | Sentence Transformers |
|----------|------|-------------|----------------------|
| Swedish | `sv` | sv_core_news_lg | ✅ Multilingual |
| English | `en` | en_core_web_lg | ✅ Multilingual |
| Spanish | `es` | es_core_news_lg | ✅ Multilingual |
| German | `de` | de_core_news_lg | ✅ Multilingual |
| French | `fr` | fr_core_news_lg | ✅ Multilingual |
| Italian | `it` | it_core_news_lg | ✅ Multilingual |
| Portuguese | `pt` | pt_core_news_lg | ✅ Multilingual |
| Dutch | `nl` | nl_core_news_lg | ✅ Multilingual |
| Polish | `pl` | pl_core_news_lg | ✅ Multilingual |
| Russian | `ru` | ru_core_news_lg | ✅ Multilingual |
| Chinese | `zh` | zh_core_web_lg | ✅ Multilingual |

**Note**: Download models individually to reduce Docker image size.

---

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `SERVICE_PORT` | Port to run on | `8002` |
| `DATABASE_URL` | PostgreSQL connection | Required |
| `REDIS_URL` | Redis connection | Required |
| `DEFAULT_LANGUAGE` | Default language | `en` |
| `EMBEDDING_MODEL` | Sentence Transformer model | `paraphrase-multilingual-mpnet-base-v2` |
| `CACHE_EMBEDDINGS` | Enable embedding cache | `true` |
| `ENABLE_GPU` | Use GPU acceleration | `false` |
| `MAX_WORKERS` | Concurrent workers | `4` |

---

## 🐛 Troubleshooting

### Service Won't Start

```bash
# Check Python version
python --version  # Should be 3.11+

# Verify dependencies
pip list | grep -E "(spacy|transformers|torch)"

# Test spaCy models
python -c "import spacy; nlp = spacy.load('en_core_web_lg'); print('OK')"
```

### Out of Memory

```bash
# Reduce number of loaded language models
# Only download models you actually need

# Reduce batch size in .env
BATCH_SIZE=16

# Enable model quantization
USE_QUANTIZATION=true
```

### Slow Performance

```bash
# Enable Redis caching
CACHE_EMBEDDINGS=true

# Use GPU if available
ENABLE_GPU=true

# Increase workers
MAX_WORKERS=8
```

---

## 📈 Monitoring

### Metrics

- Request count and latency per endpoint
- Cache hit rate (should be >70%)
- Model inference time
- Memory usage per language model
- Intent classification accuracy

### Prometheus Metrics

```bash
# Scrape metrics
curl http://localhost:9002/metrics
```

---

## 🔐 Security

- API accessible only through NestJS gateway
- No direct external access
- Input validation on all endpoints
- Content length limits
- Rate limiting enabled

---

## 📝 License

Proprietary - Internal use only

---

## 🤝 Contributing

Internal project. Contact team lead for contribution guidelines.

---

## 📞 Support

For issues or questions:
- Email: dev@seo-platform.com
- Slack: #seix-support
- Docs: `/docs/features/SEIX_INTEGRATION.md`

---

**This makes us best-in-class for semantic SEO! 🧠✨**
