import { initializeStorage } from '../storage/storage.service';
import { initializeDatabase } from '../database/database';
import { initializeSchema } from '../database/schema';
import { initializeConfig } from '../config/config.service';

export function initializeLocalApp() {
  console.log('PrintDesk initialization started...');

  // 1. Create local folders
  const paths = initializeStorage();

  console.log('Storage initialized');

  // 2. Open SQLite database
  const db = initializeDatabase(paths);

  console.log('Database connected');

  // 3. Create initial tables
  initializeSchema(db);

  console.log('Database schema initialized');

  // 4. Load application configuration
  const config = initializeConfig(paths);

  console.log('Application configuration loaded');

  return {
    success: true,
    appName: config.appName,
    version: config.version,
    firstLaunch: config.firstLaunch,
    storageReady: true,
    databaseReady: true,
    configReady: true,
  };
}