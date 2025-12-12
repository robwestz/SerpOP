
def competitor_gap_algorithm(con: duckdb.DuckDBPyConnection, **kwargs) -> pl.DataFrame:
    """Auto-generated competitor_gap algorithm."""
    # Fetch data
    query = """
    SELECT * FROM backlinks b JOIN competitors c ON b.target_domain = c.domain
    WHERE c.is_competitor = true
    """
    df = con.execute(query).fetch_df()
    
    # Process
    results = []
    for row in df.iterrows():
        score = calculate_gap_score(row)
        results.append({
            "id": row["id"],
            "score": score,
            "recommendation": suggest_gap_actions(score)
        })
    
    return pl.DataFrame(results)
