import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';

/**
 * Demo Data Seeder
 * Creates sample data for demonstrations and testing
 *
 * Run with: npm run seed
 */
export async function seedDemoData(dataSource: DataSource): Promise<void> {
  console.log('🌱 Starting demo data seeding...');

  const queryRunner = dataSource.createQueryRunner();
  await queryRunner.connect();
  await queryRunner.startTransaction();

  try {
    // 1. Create Demo Tenant
    console.log('Creating demo tenant...');
    const tenantResult = await queryRunner.query(`
      INSERT INTO tenants (id, name, slug, plan, status, domain, settings)
      VALUES (
        'demo-tenant-uuid',
        'Demo SEO Agency',
        'demo-agency',
        'enterprise',
        'active',
        'demo.seoplatform.com',
        '{"features": ["all"], "limits": {"projects": 100, "keywords": 10000}}'::jsonb
      )
      ON CONFLICT (id) DO NOTHING
      RETURNING id;
    `);

    // 2. Create Demo Admin User
    console.log('Creating demo admin user...');
    const hashedPassword = await bcrypt.hash('Demo123!@#', 10);

    await queryRunner.query(`
      INSERT INTO users (id, email, password, first_name, last_name, role, status, email_verified)
      VALUES (
        'demo-admin-uuid',
        'admin@demo.seoplatform.com',
        $1,
        'Demo',
        'Administrator',
        'admin',
        'active',
        true
      )
      ON CONFLICT (email) DO NOTHING;
    `, [hashedPassword]);

    // 3. Link User to Tenant
    console.log('Linking user to tenant...');
    await queryRunner.query(`
      INSERT INTO user_tenants (user_id, tenant_id, role, permissions)
      VALUES (
        'demo-admin-uuid',
        'demo-tenant-uuid',
        'owner',
        '{"all": true}'::jsonb
      )
      ON CONFLICT (user_id, tenant_id) DO NOTHING;
    `);

    // 4. Create Demo Projects
    console.log('Creating demo projects...');
    await queryRunner.query(`
      INSERT INTO projects (id, tenant_id, name, domain, description, settings, status)
      VALUES
        (
          'demo-project-1-uuid',
          'demo-tenant-uuid',
          'E-commerce Website',
          'https://demo-ecommerce.com',
          'Main e-commerce platform for product sales',
          '{"tracking": {"analytics": true, "gsc": true}}'::jsonb,
          'active'
        ),
        (
          'demo-project-2-uuid',
          'demo-tenant-uuid',
          'Company Blog',
          'https://blog.demo-company.com',
          'Content marketing and SEO blog',
          '{"tracking": {"analytics": true}}'::jsonb,
          'active'
        )
      ON CONFLICT (id) DO NOTHING;
    `);

    // 5. Create Sample Keywords
    console.log('Creating sample keywords...');
    await queryRunner.query(`
      INSERT INTO keywords (id, project_id, keyword, search_volume, difficulty, cpc, search_intent, status)
      VALUES
        (gen_random_uuid(), 'demo-project-1-uuid', 'best running shoes', 50000, 75, 2.50, 'commercial', 'active'),
        (gen_random_uuid(), 'demo-project-1-uuid', 'buy nike shoes online', 35000, 65, 3.20, 'transactional', 'active'),
        (gen_random_uuid(), 'demo-project-1-uuid', 'running shoes reviews', 28000, 55, 1.80, 'informational', 'active'),
        (gen_random_uuid(), 'demo-project-1-uuid', 'cheap athletic shoes', 22000, 60, 2.10, 'commercial', 'active'),
        (gen_random_uuid(), 'demo-project-1-uuid', 'how to choose running shoes', 18000, 40, 0.90, 'informational', 'active'),
        (gen_random_uuid(), 'demo-project-2-uuid', 'content marketing tips', 15000, 50, 4.50, 'informational', 'active'),
        (gen_random_uuid(), 'demo-project-2-uuid', 'seo best practices', 25000, 70, 6.80, 'informational', 'active'),
        (gen_random_uuid(), 'demo-project-2-uuid', 'digital marketing strategy', 30000, 65, 8.20, 'informational', 'active')
      ON CONFLICT DO NOTHING;
    `);

    // 6. Create Sample Rankings
    console.log('Creating sample rankings...');
    const keywords = await queryRunner.query(`SELECT id, keyword FROM keywords LIMIT 5`);

    for (const kw of keywords) {
      // Generate historical ranking data (last 30 days)
      for (let i = 30; i >= 0; i--) {
        const position = Math.max(1, Math.floor(15 + Math.random() * 20 - i * 0.3)); // Improving trend
        const date = new Date();
        date.setDate(date.getDate() - i);

        await queryRunner.query(`
          INSERT INTO rankings (id, keyword_id, position, url, date, search_engine, location)
          VALUES (
            gen_random_uuid(),
            $1,
            $2,
            'https://demo-ecommerce.com/products/running-shoes',
            $3,
            'google',
            'United States'
          );
        `, [kw.id, position, date]);
      }
    }

    // 7. Create Sample Backlinks
    console.log('Creating sample backlinks...');
    await queryRunner.query(`
      INSERT INTO backlinks (id, project_id, source_url, target_url, anchor_text, domain_authority, page_authority, follow, status)
      VALUES
        (gen_random_uuid(), 'demo-project-1-uuid', 'https://techcrunch.com/article', 'https://demo-ecommerce.com', 'innovative shoe technology', 92, 88, true, 'active'),
        (gen_random_uuid(), 'demo-project-1-uuid', 'https://runnersworld.com/reviews', 'https://demo-ecommerce.com/products', 'best running shoes 2024', 85, 82, true, 'active'),
        (gen_random_uuid(), 'demo-project-1-uuid', 'https://fitness-blog.com/recommendations', 'https://demo-ecommerce.com', 'quality athletic footwear', 68, 65, true, 'active'),
        (gen_random_uuid(), 'demo-project-2-uuid', 'https://marketingland.com/insights', 'https://blog.demo-company.com', 'marketing strategies', 78, 75, true, 'active')
      ON CONFLICT DO NOTHING;
    `);

    // 8. Create Sample Competitors
    console.log('Creating sample competitors...');
    await queryRunner.query(`
      INSERT INTO competitors (id, project_id, domain, name, tracked_keywords)
      VALUES
        (gen_random_uuid(), 'demo-project-1-uuid', 'nike.com', 'Nike', 150),
        (gen_random_uuid(), 'demo-project-1-uuid', 'adidas.com', 'Adidas', 145),
        (gen_random_uuid(), 'demo-project-1-uuid', 'zappos.com', 'Zappos', 200)
      ON CONFLICT DO NOTHING;
    `);

    // 9. Create Sample Audit
    console.log('Creating sample audit...');
    const auditResult = await queryRunner.query(`
      INSERT INTO audits (id, project_id, url, status, score, pages_crawled, issues_found)
      VALUES (
        'demo-audit-uuid',
        'demo-project-1-uuid',
        'https://demo-ecommerce.com',
        'completed',
        78,
        250,
        45
      )
      RETURNING id;
    `);

    // 10. Create Sample Audit Issues
    await queryRunner.query(`
      INSERT INTO audit_issues (id, audit_id, type, severity, category, title, description, affected_urls, recommendations)
      VALUES
        (gen_random_uuid(), 'demo-audit-uuid', 'missing_meta_description', 'medium', 'on_page', 'Missing Meta Descriptions', '15 pages missing meta descriptions', ARRAY['https://demo-ecommerce.com/products/1', 'https://demo-ecommerce.com/products/2'], ARRAY['Add unique meta descriptions to all pages']),
        (gen_random_uuid(), 'demo-audit-uuid', 'broken_links', 'high', 'technical', 'Broken Internal Links', '8 broken internal links found', ARRAY['https://demo-ecommerce.com/old-page'], ARRAY['Fix or redirect broken links']),
        (gen_random_uuid(), 'demo-audit-uuid', 'slow_page_speed', 'high', 'performance', 'Slow Page Load Time', 'Homepage loads in 4.2s', ARRAY['https://demo-ecommerce.com'], ARRAY['Optimize images', 'Enable caching', 'Minify CSS/JS'])
      ON CONFLICT DO NOTHING;
    `);

    // 11. Create Sample Subscription
    console.log('Creating sample subscription...');
    await queryRunner.query(`
      INSERT INTO subscriptions (id, tenant_id, plan, status, current_period_start, current_period_end, trial_ends_at)
      VALUES (
        'demo-subscription-uuid',
        'demo-tenant-uuid',
        'enterprise',
        'active',
        NOW(),
        NOW() + INTERVAL '30 days',
        NOW() + INTERVAL '14 days'
      )
      ON CONFLICT DO NOTHING;
    `);

    // 12. Create Sample Usage Data
    console.log('Creating sample usage data...');
    await queryRunner.query(`
      INSERT INTO usage_events (id, tenant_id, event_type, quantity, metadata)
      VALUES
        (gen_random_uuid(), 'demo-tenant-uuid', 'keyword_check', 1250, '{"project_id": "demo-project-1-uuid"}'::jsonb),
        (gen_random_uuid(), 'demo-tenant-uuid', 'audit_run', 3, '{"project_id": "demo-project-1-uuid"}'::jsonb),
        (gen_random_uuid(), 'demo-tenant-uuid', 'backlink_check', 500, '{"project_id": "demo-project-1-uuid"}'::jsonb)
      ON CONFLICT DO NOTHING;
    `);

    await queryRunner.commitTransaction();
    console.log('✅ Demo data seeded successfully!');
    console.log('');
    console.log('📧 Demo Admin Login:');
    console.log('   Email: admin@demo.seoplatform.com');
    console.log('   Password: Demo123!@#');
    console.log('');
    console.log('🏢 Demo Tenant: Demo SEO Agency');
    console.log('📊 Projects: 2');
    console.log('🔑 Keywords: 8');
    console.log('📈 Rankings: Historical data for 5 keywords');
    console.log('🔗 Backlinks: 4');
    console.log('🏆 Competitors: 3');
    console.log('🔍 Audits: 1 with 3 issues');

  } catch (error) {
    await queryRunner.rollbackTransaction();
    console.error('❌ Error seeding demo data:', error);
    throw error;
  } finally {
    await queryRunner.release();
  }
}

/**
 * Clear all demo data
 */
export async function clearDemoData(dataSource: DataSource): Promise<void> {
  console.log('🧹 Clearing demo data...');

  const queryRunner = dataSource.createQueryRunner();
  await queryRunner.connect();

  try {
    await queryRunner.query(`DELETE FROM user_tenants WHERE tenant_id = 'demo-tenant-uuid'`);
    await queryRunner.query(`DELETE FROM users WHERE id = 'demo-admin-uuid'`);
    await queryRunner.query(`DELETE FROM tenants WHERE id = 'demo-tenant-uuid'`);

    console.log('✅ Demo data cleared successfully!');
  } catch (error) {
    console.error('❌ Error clearing demo data:', error);
    throw error;
  } finally {
    await queryRunner.release();
  }
}
