FROM python:3.11-slim

# Set working directory
WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    build-essential \
    curl \
    git \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements
COPY requirements.txt .

# Install Python dependencies
RUN pip install --no-cache-dir -r requirements.txt

# Download spaCy language models
# Note: This will increase image size significantly (~500MB per model)
# In production, consider downloading only needed languages
RUN python -m spacy download en_core_web_lg && \
    python -m spacy download sv_core_news_lg

# Copy application code
COPY . .

# Create non-root user
RUN useradd -m -u 1000 seix && chown -R seix:seix /app
USER seix

# Expose port
EXPOSE 8002

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD curl -f http://localhost:8002/health || exit 1

# Run application
CMD ["uvicorn", "api.main:app", "--host", "0.0.0.0", "--port", "8002", "--workers", "2"]
