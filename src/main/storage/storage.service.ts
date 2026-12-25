import fs from 'node:fs';
import path from 'node:path';
import { app } from 'electron';

export interface AppPaths {
  root: string;
  database: string;
  documents: string;
  whatsapp: string;
  thumbnails: string;
  logs: string;
}

export function initializeStorage(): AppPaths {
  // Electron's recommended location for application data
  const root = app.getPath('userData');

  const paths: AppPaths = {
    root,
    database: path.join(root, 'database'),
    documents: path.join(root, 'documents'),
    whatsapp: path.join(root, 'whatsapp'),
    thumbnails: path.join(root, 'thumbnails'),
    logs: path.join(root, 'logs'),
  };

  // Create each directory if it doesn't already exist
  Object.values(paths).forEach((directory) => {
    fs.mkdirSync(directory, { recursive: true });
  });

  return paths;
}