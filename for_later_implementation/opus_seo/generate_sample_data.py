"""Generate sample test data for GUI testing."""
import duckdb
from pathlib import Path
from datetime import datetime, timedelta
import random

def generate_sample_data():
    """Create sample backlinks and analysis data."""
    db_path = Path(__file__).parent / "seo-analyst-app" / "seo_analyst.db"
    con = duckdb.connect(str(db_path))

    # Ensure backlinks table exists
    con.execute("""
        CREATE TABLE IF NOT EXISTS backlinks (
            id INTEGER,
            customer_id VARCHAR,
            src_url VARCHAR,
            src_domain VARCHAR,
            dst_url VARCHAR,
            target_domain VARCHAR,
            anchor_text VARCHAR,
            rel VARCHAR,
            first_seen DATE,
            last_seen DATE,
            source VARCHAR DEFAULT 'sample',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Sample data
    target_urls = [
        "https://example.com/seo-guide",
        "https://example.com/marketing-tips",
        "https://example.com/analytics"
    ]

    anchors = {
        "exact": ["seo guide", "marketing tips", "analytics"],
        "partial": ["complete seo guide", "best marketing tips", "web analytics tool"],
        "brand": ["Example.com", "Example Official", "Visit Example"],
        "generic": ["click here", "read more", "learn more"],
        "url": ["https://example.com", "example.com", "www.example.com"]
    }

    sample_data = []
    base_date = datetime.now().date()

    for target_url in target_urls:
        # Generate 50 backlinks per URL with realistic distribution
        for i in range(50):
            # Select anchor type based on realistic distribution
            anchor_type = random.choices(
                list(anchors.keys()),
                weights=[15, 30, 25, 20, 10],  # realistic distribution
                k=1
            )[0]

            anchor_text = random.choice(anchors[anchor_type])
            src_domain = f"source{i % 20}.com"
            src_url = f"https://{src_domain}/page{i}"

            sample_data.append({
                'customer_id': 'demo',
                'src_url': src_url,
                'src_domain': src_domain,
                'dst_url': target_url,
                'target_domain': 'example.com',
                'anchor_text': anchor_text,
                'rel': 'dofollow' if random.random() > 0.2 else 'nofollow',
                'first_seen': (base_date - timedelta(days=random.randint(30, 180))).isoformat(),
                'last_seen': (base_date - timedelta(days=random.randint(0, 30))).isoformat(),
                'source': 'sample'
            })

    # Insert data
    import pandas as pd
    df = pd.DataFrame(sample_data)
    con.register('temp_data', df)

    con.execute("""
        INSERT INTO backlinks (
            customer_id, src_url, src_domain, dst_url, target_domain,
            anchor_text, rel, first_seen, last_seen, source
        )
        SELECT DISTINCT
            customer_id, src_url, src_domain, dst_url, target_domain,
            anchor_text, rel, first_seen, last_seen, source
        FROM temp_data
        WHERE NOT EXISTS (
            SELECT 1 FROM backlinks b
            WHERE b.src_url = temp_data.src_url
            AND b.dst_url = temp_data.dst_url
        )
    """)

    count = con.execute("SELECT COUNT(*) FROM backlinks").fetchone()[0]
    con.close()

    print(f"Sample data generated: {count} total backlinks")
    return count

if __name__ == "__main__":
    generate_sample_data()

