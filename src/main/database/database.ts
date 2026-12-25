import Database from 'better-sqlite3';
import path from 'node:path';
import type { AppPaths } from '../storage/storage.service';

let db: Database.Database | null = null;

export function initializeDatabase(paths: AppPaths): Database.Database {
  const databasePath = path.join(
    paths.database,
    'printdesk.db'
  );

  db = new Database(databasePath);

  // SQLite configuration
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 5000');

  return db;
}

export function getDatabase(): Database.Database {
  if (!db) {
    throw new Error('Database has not been initialized');
  }

  return db;
}