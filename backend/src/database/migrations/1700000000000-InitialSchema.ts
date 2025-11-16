import { MigrationInterface, QueryRunner } from 'typeorm';
import { readFileSync } from 'fs';
import { join } from 'path';

/**
 * Initial database schema migration
 * Loads and executes the complete SQL schema from seo-platform-database-complete.sql
 */
export class InitialSchema1700000000000 implements MigrationInterface {
  name = 'InitialSchema1700000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Read the complete SQL schema file
    const schemaPath = join(__dirname, '../../../../seo-platform-database-complete.sql');

    try {
      const schemaSql = readFileSync(schemaPath, 'utf8');

      // Execute the complete schema
      await queryRunner.query(schemaSql);

      console.log('✅ Initial database schema created successfully');
    } catch (error) {
      console.error('❌ Error executing initial schema:', error);
      throw error;
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop all tables in reverse order (respecting foreign key constraints)

    // Integration tables
    await queryRunner.query(`DROP TABLE IF EXISTS integration_cache CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS integration_usage CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS sync_jobs CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS sync_schedules CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS webhook_deliveries CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS webhooks CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS oauth_health_checks CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS oauth_connections CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS google_ads_data CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS ga_data CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS gsc_sync_configs CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS gsc_data CASCADE`);

    // Business logic tables
    await queryRunner.query(`DROP TABLE IF EXISTS email_templates CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS white_label_configs CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS usage_aggregates CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS usage_quotas CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS usage_events CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS payment_methods CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS invoices CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS subscription_history CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS subscriptions CASCADE`);

    // SEO tables
    await queryRunner.query(`DROP TABLE IF EXISTS serp_feature_analysis CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS intent_classifications CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS content_gaps CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS content_analysis CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS content_scores CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS competitors CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS backlink_analysis CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS backlinks CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS audit_issues CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS audits CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS rank_alerts CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS rankings CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS keywords CASCADE`);

    // API infrastructure tables
    await queryRunner.query(`DROP TABLE IF EXISTS rate_limit_violations CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS rate_limit_rules CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS api_versions CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS api_routes CASCADE`);

    // Core tables
    await queryRunner.query(`DROP TABLE IF EXISTS projects CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS user_tenants CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS users CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS tenants CASCADE`);

    // Drop extensions
    await queryRunner.query(`DROP EXTENSION IF EXISTS timescaledb CASCADE`);
    await queryRunner.query(`DROP EXTENSION IF EXISTS btree_gin CASCADE`);
    await queryRunner.query(`DROP EXTENSION IF EXISTS pg_trgm CASCADE`);
    await queryRunner.query(`DROP EXTENSION IF EXISTS pgcrypto CASCADE`);
    await queryRunner.query(`DROP EXTENSION IF EXISTS "uuid-ossp" CASCADE`);

    console.log('✅ Initial database schema dropped successfully');
  }
}
