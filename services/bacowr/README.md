# BACOWR - AI-Powered Content Generation Service

**B**acklink **A**utomated **C**ontent **O**ptimization and **W**riting **R**obot

---

## 🎯 Overview

BACOWR is our **KILLER DIFFERENTIATOR** - an AI-powered content generation service that uses Claude API with our proprietary Next-A1 Framework to create SERP-optimized backlink content.

### Key Features

- 🤖 **AI-Powered Generation**: Uses Claude API for high-quality content
- 🎯 **SERP Optimization**: Intent-driven content that ranks
- 📊 **Quality Scoring**: Automated quality assessment
- 🔍 **Publisher Matching**: Auto-match content to publishers
- ✅ **Preflight Validation**: Catch issues before publication

---

## 🚀 Quick Start

### Prerequisites

- Python 3.11+
- PostgreSQL 15+
- Redis 7+
- Anthropic API key

### Installation

```bash
# Create virtual environment
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Download spaCy models
python -m spacy download en_core_web_sm

# Setup environment
cp .env.example .env
# Edit .env and add your ANTHROPIC_API_KEY
```

### Running the Service

```bash
# Development mode
uvicorn api.main:app --reload --port 8001

# Production mode
uvicorn api.main:app --host 0.0.0.0 --port 8001 --workers 4
```

### Docker

```bash
# Build image
docker build -t bacowr:latest .

# Run container
docker run -d \
  --name bacowr \
  -p 8001:8001 \
  -e ANTHROPIC_API_KEY=your_key \
  -e DATABASE_URL=postgresql://user:pass@host:5432/db \
  -e REDIS_URL=redis://redis:6379/1 \
  bacowr:latest
```

---

## 📚 API Documentation

### Generate Content

```bash
POST /generate
Content-Type: application/json

{
  "target_url": "https://example.com/page",
  "target_keyword": "seo best practices",
  "content_type": "article",
  "word_count": 800,
  "tone": "professional",
  "include_examples": true,
  "serp_optimization": true
}

Response:
{
  "job_id": "gen_1234567890",
  "status": "processing",
  "metadata": {
    "started_at": "2024-01-15T10:30:00Z"
  }
}
```

### Check Generation Status

```bash
GET /status/{job_id}

Response:
{
  "job_id": "gen_1234567890",
  "status": "completed",
  "content": "# Generated Content...",
  "quality_score": 0.87,
  "serp_alignment_score": 0.82,
  "recommendations": [
    "Great work! Content is well-optimized"
  ],
  "generated_at": "2024-01-15T10:30:15Z"
}
```

### Create Publisher Profile

```bash
POST /publishers/profile
Content-Type: application/json

{
  "domain": "example.com",
  "analyze_content": true,
  "analyze_backlinks": true,
  "depth": 5
}

Response:
{
  "profile_id": "pub_1234567890",
  "domain": "example.com",
  "writing_style": "Professional and informative",
  "average_word_count": 1200,
  "tone": "professional",
  "quality_score": 0.87
}
```

### Health Check

```bash
GET /health

Response:
{
  "status": "healthy",
  "service": "bacowr",
  "version": "2.0.0",
  "claude_api": "configured",
  "active_jobs": 3
}
```

---

## 🏗️ Architecture

```
services/bacowr/
├── api/                    # FastAPI application
│   ├── main.py             # API entry point
│   └── __init__.py
├── core/                   # Core AI engine
│   ├── __init__.py
│   ├── claude_client.py    # Claude API integration
│   ├── content_generator.py # Main generation engine
│   └── serp_analyzer.py    # SERP analysis
├── publishers/             # Publisher profiling
│   ├── __init__.py
│   ├── profiler.py         # Publisher analysis
│   └── matcher.py          # Auto-matching
├── validation/             # Quality control
│   ├── __init__.py
│   ├── quality_scorer.py   # Quality scoring
│   └── preflight.py        # Preflight validation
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

# Run specific test file
pytest tests/test_generation.py

# Run with verbose output
pytest -v
```

---

## 📊 Performance

### Benchmarks

- **Generation Time**: < 30 seconds (avg: 15s)
- **Quality Score**: > 0.80 average
- **SERP Alignment**: > 0.75 average
- **Uptime**: > 99.9%
- **Concurrent Requests**: 10+ simultaneous generations

### Optimization Tips

1. **Enable Redis Caching**: Reduce duplicate API calls
2. **Use Worker Pools**: Handle multiple requests
3. **Optimize Prompts**: Reduce token usage
4. **Monitor API Usage**: Track Claude API costs

---

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `ANTHROPIC_API_KEY` | Claude API key | Required |
| `CLAUDE_MODEL` | Claude model to use | `claude-3-opus-20240229` |
| `SERVICE_PORT` | Port to run on | `8001` |
| `DATABASE_URL` | PostgreSQL connection | Required |
| `REDIS_URL` | Redis connection | Required |
| `LOG_LEVEL` | Logging level | `info` |
| `MAX_REQUESTS_PER_MINUTE` | Rate limit | `20` |

---

## 🐛 Troubleshooting

### Service Won't Start

```bash
# Check Python version
python --version  # Should be 3.11+

# Verify dependencies
pip list

# Check environment variables
cat .env

# Test database connection
psql $DATABASE_URL
```

### Generation Fails

```bash
# Check Claude API key
echo $ANTHROPIC_API_KEY

# Check API quota
curl https://api.anthropic.com/v1/messages \
  -H "x-api-key: $ANTHROPIC_API_KEY"

# Check logs
tail -f logs/bacowr.log
```

### Low Quality Scores

- Enable SERP optimization
- Verify target keyword relevance
- Check publisher profile matching
- Review content parameters

---

## 📈 Monitoring

### Metrics

- Request count and latency
- Generation success rate
- Quality score distribution
- SERP alignment scores
- Claude API usage and costs

### Prometheus Metrics

```bash
# Scrape metrics
curl http://localhost:9001/metrics
```

---

## 🔐 Security

- API key stored in environment variables
- No credentials in code or logs
- Rate limiting enabled
- Input validation on all endpoints
- CORS configured for NestJS gateway only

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
- Slack: #bacowr-support
- Docs: `/docs/features/BACOWR_INTEGRATION.md`

---

**This is our competitive advantage. Make it shine! ✨**
