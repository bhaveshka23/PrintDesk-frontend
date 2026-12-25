import fs from 'node:fs';
import path from 'node:path';
import type { AppPaths } from '../storage/storage.service';

export interface AppConfig {
  appName: string;
  version: string;
  firstLaunch: boolean;
  theme: 'light' | 'dark';
}

const defaultConfig: AppConfig = {
  appName: 'PrintDesk',
  version: '1.0.0',
  firstLaunch: true,
  theme: 'light',
};

export function initializeConfig(paths: AppPaths): AppConfig {
  const configPath = path.join(paths.root, 'config.json');

  if (!fs.existsSync(configPath)) {
    fs.writeFileSync(
      configPath,
      JSON.stringify(defaultConfig, null, 2),
      'utf-8'
    );

    return defaultConfig;
  }

  const configData = fs.readFileSync(configPath, 'utf-8');

  return {
    ...defaultConfig,
    ...JSON.parse(configData),
  };
}