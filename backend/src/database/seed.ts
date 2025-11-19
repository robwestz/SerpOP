import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';

/**
 * Database Seeder for Local Development
 *
 * Creates test data for all major entities to enable
 * complete local testing of the platform.
 *
 * Run with: npm run seed
 */
async function seed() {
  console.log('🌱 Starting database seeding...');

  const app = await NestFactory.createApplicationContext(AppModule);
  const dataSource = app.get(DataSource);

  try {
    // Clear existing data (in development only!)
    if (process.env.NODE_ENV !== 'production') {
      console.log('🗑️  Clearing existing data...');
      await clearDatabase(dataSource);
    }

    // Create test data
    await createUsers(dataSource);
    await createTenants(dataSource);
    await createProjects(dataSource);
    await createKeywords(dataSource);
    await createIntegrations(dataSource);
    await createSubscriptions(dataSource);
    await createAnalyticsData(dataSource);

    console.log('✅ Database seeding completed successfully!');
    console.log('');
    console.log('📝 Test Accounts Created:');
    console.log('  Admin:   admin@example.com / Admin123!');
    console.log('  User:    user@example.com / User123!');
    console.log('  Demo:    demo@example.com / Demo123!');
    console.log('');
    console.log('🎯 You can now login with these accounts!');

  } catch (error) {
    console.error('❌ Seeding failed:', error);
    throw error;
  } finally {
    await app.close();
  }
}

async function clearDatabase(dataSource: DataSource) {
  const entities = dataSource.entityMetadatas;

  for (const entity of entities) {
    const repository = dataSource.getRepository(entity.name);
    await repository.clear();
    console.log(`   Cleared ${entity.tableName}`);
  }
}

async function createUsers(dataSource: DataSource) {
  console.log('👤 Creating users...');

  const userRepo = dataSource.getRepository('User');

  const users = [
    {
      email: 'admin@example.com',
      password: await bcrypt.hash('Admin123!', 10),
      firstName: 'Admin',
      lastName: 'User',
      role: 'admin',
      emailVerified: true,
      isActive: true,
    },
    {
      email: 'user@example.com',
      password: await bcrypt.hash('User123!', 10),
      firstName: 'Test',
      lastName: 'User',
      role: 'user',
      emailVerified: true,
      isActive: true,
    },
    {
      email: 'demo@example.com',
      password: await bcrypt.hash('Demo123!', 10),
      firstName: 'Demo',
      lastName: 'Account',
      role: 'user',
      emailVerified: true,
      isActive: true,
    },
  ];

  for (const userData of users) {
    await userRepo.save(userData);
    console.log(`   Created user: ${userData.email}`);
  }
}

async function createTenants(dataSource: DataSource) {
  console.log('🏢 Creating tenants...');

  const tenantRepo = dataSource.getRepository('Tenant');
  const userRepo = dataSource.getRepository('User');
  const userTenantRepo = dataSource.getRepository('UserTenant');

  const admin = await userRepo.findOne({ where: { email: 'admin@example.com' } });
  const user = await userRepo.findOne({ where: { email: 'user@example.com' } });

  const tenants = [
    {
      name: 'Acme Corporation',
      slug: 'acme-corp',
      domain: 'acme.example.com',
      isActive: true,
      owner: admin,
    },
    {
      name: 'Tech Startup Inc',
      slug: 'tech-startup',
      domain: 'techstartup.example.com',
      isActive: true,
      owner: user,
    },
  ];

  for (const tenantData of tenants) {
    const tenant = await tenantRepo.save(tenantData);

    // Associate owner with tenant
    await userTenantRepo.save({
      user: tenantData.owner,
      tenant: tenant,
      role: 'owner',
    });

    console.log(`   Created tenant: ${tenant.name}`);
  }
}

async function createProjects(dataSource: DataSource) {
  console.log('📁 Creating projects...');

  const projectRepo = dataSource.getRepository('Project');
  const tenantRepo = dataSource.getRepository('Tenant');

  const tenant = await tenantRepo.findOne({ where: { slug: 'acme-corp' } });

  const projects = [
    {
      name: 'Main Website',
      url: 'https://www.example.com',
      tenant: tenant,
      isActive: true,
      settings: {
        crawlFrequency: 'daily',
        trackRankings: true,
      },
    },
    {
      name: 'Blog',
      url: 'https://blog.example.com',
      tenant: tenant,
      isActive: true,
      settings: {
        crawlFrequency: 'weekly',
        trackRankings: true,
      },
    },
  ];

  for (const projectData of projects) {
    await projectRepo.save(projectData);
    console.log(`   Created project: ${projectData.name}`);
  }
}

async function createKeywords(dataSource: DataSource) {
  console.log('🔑 Creating keywords...');

  const keywordRepo = dataSource.getRepository('Keyword');
  const projectRepo = dataSource.getRepository('Project');

  const project = await projectRepo.findOne({ where: { name: 'Main Website' } });

  const keywords = [
    {
      keyword: 'seo tools',
      searchVolume: 12000,
      difficulty: 65,
      cpc: 15.50,
      project: project,
    },
    {
      keyword: 'keyword research',
      searchVolume: 8500,
      difficulty: 58,
      cpc: 12.30,
      project: project,
    },
    {
      keyword: 'backlink analysis',
      searchVolume: 6200,
      difficulty: 62,
      cpc: 18.90,
      project: project,
    },
    {
      keyword: 'rank tracker',
      searchVolume: 4800,
      difficulty: 54,
      cpc: 14.20,
      project: project,
    },
    {
      keyword: 'content optimization',
      searchVolume: 3100,
      difficulty: 48,
      cpc: 11.50,
      project: project,
    },
  ];

  for (const keywordData of keywords) {
    await keywordRepo.save(keywordData);
    console.log(`   Created keyword: ${keywordData.keyword}`);
  }
}

async function createIntegrations(dataSource: DataSource) {
  console.log('🔌 Creating integrations...');

  const oauthRepo = dataSource.getRepository('OAuthConnection');
  const tenantRepo = dataSource.getRepository('Tenant');
  const userRepo = dataSource.getRepository('User');

  const tenant = await tenantRepo.findOne({ where: { slug: 'acme-corp' } });
  const user = await userRepo.findOne({ where: { email: 'admin@example.com' } });

  const integrations = [
    {
      provider: 'google-analytics',
      accessToken: 'demo_access_token_ga',
      refreshToken: 'demo_refresh_token_ga',
      expiresAt: new Date(Date.now() + 3600000), // 1 hour from now
      scope: 'analytics.readonly',
      tenant: tenant,
      user: user,
      isActive: true,
    },
    {
      provider: 'google-search-console',
      accessToken: 'demo_access_token_gsc',
      refreshToken: 'demo_refresh_token_gsc',
      expiresAt: new Date(Date.now() + 3600000),
      scope: 'webmasters.readonly',
      tenant: tenant,
      user: user,
      isActive: true,
    },
  ];

  for (const integrationData of integrations) {
    await oauthRepo.save(integrationData);
    console.log(`   Created integration: ${integrationData.provider}`);
  }
}

async function createSubscriptions(dataSource: DataSource) {
  console.log('💳 Creating subscriptions...');

  const subscriptionRepo = dataSource.getRepository('Subscription');
  const tenantRepo = dataSource.getRepository('Tenant');

  const tenant = await tenantRepo.findOne({ where: { slug: 'acme-corp' } });

  const subscription = {
    tenant: tenant,
    plan: 'professional',
    status: 'active',
    stripeSubscriptionId: 'sub_demo_12345',
    stripeCustomerId: 'cus_demo_12345',
    currentPeriodStart: new Date(),
    currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
    cancelAtPeriodEnd: false,
  };

  await subscriptionRepo.save(subscription);
  console.log(`   Created subscription: ${subscription.plan}`);
}

async function createAnalyticsData(dataSource: DataSource) {
  console.log('📊 Creating analytics data...');

  const rankingRepo = dataSource.getRepository('Ranking');
  const keywordRepo = dataSource.getRepository('Keyword');

  const keywords = await keywordRepo.find({ take: 5 });

  for (const keyword of keywords) {
    // Create 30 days of ranking history
    for (let i = 30; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);

      const ranking = {
        keyword: keyword,
        position: Math.floor(Math.random() * 20) + 1,
        url: `https://www.example.com/page-${keyword.id}`,
        searchEngine: 'google',
        country: 'us',
        device: 'desktop',
        date: date,
      };

      await rankingRepo.save(ranking);
    }
    console.log(`   Created ranking history for: ${keyword.keyword}`);
  }
}

// Run seeder
seed()
  .then(() => {
    console.log('');
    console.log('🎉 All done! Your local database is ready for testing.');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Failed to seed database:', error);
    process.exit(1);
  });
