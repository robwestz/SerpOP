
def link_velocity_algorithm(con: duckdb.DuckDBPyConnection, **kwargs) -> pl.DataFrame:
    """Auto-generated link_velocity algorithm."""
    # Fetch data
    query = """
    SELECT * FROM backlinks
    WHERE first_seen > CURRENT_DATE - INTERVAL 30 DAY
    """
    df = con.execute(query).fetch_df()
    
    # Process
    results = []
    for row in df.iterrows():
        score = calculate_velocity(row)
        results.append({
            "id": row["id"],
            "score": score,
            "recommendation": generate_velocity_rec(score)
        })
    
    return pl.DataFrame(results)
