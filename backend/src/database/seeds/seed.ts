#!/usr/bin/env node
import { DataSource } from 'typeorm';
import { config } from 'dotenv';
import { dataSourceOptions } from '../data-source';
import { seedDemoData, clearDemoData } from './demo-data.seed';

// Load environment variables
config();

/**
 * Database Seeder CLI
 *
 * Usage:
 *   npm run seed           # Seed demo data
 *   npm run seed:clear     # Clear demo data
 */
async function main() {
  const command = process.argv[2] || 'seed';

  // Create data source
  const dataSource = new DataSource(dataSourceOptions);

  try {
    console.log('📡 Connecting to database...');
    await dataSource.initialize();
    console.log('✅ Connected to database');

    switch (command) {
      case 'seed':
        await seedDemoData(dataSource);
        break;

      case 'clear':
        await clearDemoData(dataSource);
        break;

      default:
        console.error(`Unknown command: ${command}`);
        console.log('Available commands: seed, clear');
        process.exit(1);
    }

    await dataSource.destroy();
    console.log('👋 Disconnected from database');
    process.exit(0);

  } catch (error) {
    console.error('💥 Fatal error:', error);
    process.exit(1);
  }
}

main();
