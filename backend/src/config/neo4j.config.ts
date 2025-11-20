import { registerAs } from '@nestjs/config';

export const neo4jConfig = registerAs('neo4j', () => ({
  uri: process.env.NEO4J_URI || 'bolt://localhost:7687',
  user: process.env.NEO4J_USER || 'neo4j',
  password: process.env.NEO4J_PASSWORD || 'semantic_intelligence_2024',
  database: process.env.NEO4J_DATABASE || 'neo4j',
  maxConnectionPoolSize: parseInt(process.env.NEO4J_MAX_CONNECTION_POOL_SIZE || '50', 10),
}));
