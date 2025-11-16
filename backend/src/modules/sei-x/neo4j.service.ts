import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as neo4j from 'neo4j-driver';
import { Driver, Session } from 'neo4j-driver';

/**
 * Neo4j Database Service
 * Manages connections to Neo4j graph database for semantic relationships
 */
@Injectable()
export class Neo4jService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(Neo4jService.name);
  private driver: Driver;
  private readonly uri: string;
  private readonly user: string;
  private readonly password: string;
  private readonly database: string;

  constructor(private readonly configService: ConfigService) {
    this.uri = this.configService.get<string>('neo4j.uri');
    this.user = this.configService.get<string>('neo4j.user');
    this.password = this.configService.get<string>('neo4j.password');
    this.database = this.configService.get<string>('neo4j.database', 'neo4j');
  }

  async onModuleInit() {
    try {
      this.driver = neo4j.driver(this.uri, neo4j.auth.basic(this.user, this.password), {
        maxConnectionPoolSize: this.configService.get<number>('neo4j.maxConnectionPoolSize', 50),
        connectionTimeout: 30000,
      });

      // Verify connectivity
      await this.driver.verifyConnectivity();
      this.logger.log(`Connected to Neo4j at ${this.uri}`);

      // Create constraints and indexes
      await this.initializeSchema();
    } catch (error) {
      this.logger.error(`Failed to connect to Neo4j: ${error.message}`, error.stack);
      throw error;
    }
  }

  async onModuleDestroy() {
    if (this.driver) {
      await this.driver.close();
      this.logger.log('Neo4j connection closed');
    }
  }

  /**
   * Get a new session
   */
  getSession(database?: string): Session {
    return this.driver.session({
      database: database || this.database,
      defaultAccessMode: neo4j.session.WRITE,
    });
  }

  /**
   * Initialize database schema with constraints and indexes
   */
  private async initializeSchema() {
    const session = this.getSession();
    try {
      // Create constraints for unique keywords
      await session.run(`
        CREATE CONSTRAINT keyword_text IF NOT EXISTS
        FOR (k:Keyword) REQUIRE k.text IS UNIQUE
      `);

      // Create indexes for performance
      await session.run(`
        CREATE INDEX keyword_category IF NOT EXISTS
        FOR (k:Keyword) ON (k.category)
      `);

      await session.run(`
        CREATE INDEX keyword_confidence IF NOT EXISTS
        FOR (k:Keyword) ON (k.confidence)
      `);

      // Create constraint for projects
      await session.run(`
        CREATE CONSTRAINT project_id IF NOT EXISTS
        FOR (p:Project) REQUIRE p.projectId IS UNIQUE
      `);

      this.logger.log('Neo4j schema initialized');
    } catch (error) {
      this.logger.warn(`Schema initialization warning: ${error.message}`);
    } finally {
      await session.close();
    }
  }

  /**
   * Store keyword with semantic relationships
   */
  async storeKeywordWithRelationships(
    projectId: string,
    keyword: string,
    metadata: {
      confidence: number;
      category?: string;
      language?: string;
    },
    relatedKeywords?: Array<{ keyword: string; type: string; weight: number }>,
  ): Promise<void> {
    const session = this.getSession();
    try {
      // Create or update keyword node
      await session.run(
        `
        MERGE (p:Project {projectId: $projectId})
        MERGE (k:Keyword {text: $keyword})
        SET k.confidence = $confidence,
            k.category = $category,
            k.language = $language,
            k.updatedAt = datetime()
        MERGE (p)-[r:HAS_KEYWORD]->(k)
        SET r.addedAt = datetime()
      `,
        {
          projectId,
          keyword,
          confidence: metadata.confidence,
          category: metadata.category || 'general',
          language: metadata.language || 'en',
        },
      );

      // Create relationships to related keywords
      if (relatedKeywords && relatedKeywords.length > 0) {
        for (const related of relatedKeywords) {
          await session.run(
            `
            MATCH (k1:Keyword {text: $keyword})
            MERGE (k2:Keyword {text: $relatedKeyword})
            MERGE (k1)-[r:RELATED_TO {type: $type}]->(k2)
            SET r.weight = $weight,
                r.updatedAt = datetime()
          `,
            {
              keyword,
              relatedKeyword: related.keyword,
              type: related.type,
              weight: related.weight,
            },
          );
        }
      }
    } finally {
      await session.close();
    }
  }

  /**
   * Get semantic keyword clusters for a project
   */
  async getKeywordClusters(
    projectId: string,
    minWeight: number = 0.5,
  ): Promise<
    Array<{
      cluster: string[];
      centrality: number;
    }>
  > {
    const session = this.getSession();
    try {
      const result = await session.run(
        `
        MATCH (p:Project {projectId: $projectId})-[:HAS_KEYWORD]->(k:Keyword)
        MATCH path = (k)-[r:RELATED_TO*1..2]-(related:Keyword)
        WHERE all(rel in relationships(path) WHERE rel.weight >= $minWeight)
        WITH k, collect(DISTINCT related.text) as cluster,
             avg(r.weight) as centrality
        WHERE size(cluster) > 1
        RETURN cluster, centrality
        ORDER BY centrality DESC
        LIMIT 20
      `,
        { projectId, minWeight },
      );

      return result.records.map((record) => ({
        cluster: record.get('cluster'),
        centrality: record.get('centrality'),
      }));
    } finally {
      await session.close();
    }
  }

  /**
   * Find similar keywords using graph relationships
   */
  async findSimilarKeywords(
    keyword: string,
    limit: number = 10,
    minWeight: number = 0.5,
  ): Promise<
    Array<{
      keyword: string;
      similarity: number;
      category?: string;
    }>
  > {
    const session = this.getSession();
    try {
      const result = await session.run(
        `
        MATCH (k:Keyword {text: $keyword})-[r:RELATED_TO]-(similar:Keyword)
        WHERE r.weight >= $minWeight
        RETURN similar.text as keyword,
               r.weight as similarity,
               similar.category as category
        ORDER BY similarity DESC
        LIMIT $limit
      `,
        { keyword, limit, minWeight },
      );

      return result.records.map((record) => ({
        keyword: record.get('keyword'),
        similarity: record.get('similarity'),
        category: record.get('category'),
      }));
    } finally {
      await session.close();
    }
  }

  /**
   * Get keyword relationship graph for visualization
   */
  async getKeywordGraph(
    projectId: string,
    maxNodes: number = 50,
  ): Promise<{
    nodes: Array<{ id: string; label: string; confidence: number; category?: string }>;
    edges: Array<{ source: string; target: string; weight: number; type: string }>;
  }> {
    const session = this.getSession();
    try {
      const result = await session.run(
        `
        MATCH (p:Project {projectId: $projectId})-[:HAS_KEYWORD]->(k:Keyword)
        WITH k
        ORDER BY k.confidence DESC
        LIMIT $maxNodes
        OPTIONAL MATCH (k)-[r:RELATED_TO]-(related:Keyword)
        RETURN collect(DISTINCT {
          id: k.text,
          label: k.text,
          confidence: k.confidence,
          category: k.category
        }) as nodes,
        collect(DISTINCT {
          source: k.text,
          target: related.text,
          weight: r.weight,
          type: r.type
        }) as edges
      `,
        { projectId, maxNodes },
      );

      if (result.records.length === 0) {
        return { nodes: [], edges: [] };
      }

      return {
        nodes: result.records[0].get('nodes').filter((n: any) => n.id),
        edges: result.records[0].get('edges').filter((e: any) => e.source && e.target),
      };
    } finally {
      await session.close();
    }
  }

  /**
   * Clear all data for a project
   */
  async clearProjectData(projectId: string): Promise<void> {
    const session = this.getSession();
    try {
      await session.run(
        `
        MATCH (p:Project {projectId: $projectId})-[r:HAS_KEYWORD]->(k:Keyword)
        DETACH DELETE k, r
      `,
        { projectId },
      );
      this.logger.log(`Cleared Neo4j data for project ${projectId}`);
    } finally {
      await session.close();
    }
  }

  /**
   * Execute custom Cypher query
   */
  async executeQuery<T = any>(query: string, params: any = {}): Promise<T[]> {
    const session = this.getSession();
    try {
      const result = await session.run(query, params);
      return result.records.map((record) => record.toObject() as T);
    } finally {
      await session.close();
    }
  }
}
