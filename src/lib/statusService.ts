import { App, AppStatus, AppWithStatus } from './types';
import { appDatabase } from './database';
import { healthCheckerRegistry } from './health';

interface CacheEntry {
  status: AppStatus;
  timestamp: number;
}

/**
 * Service for managing app status with caching
 */
export class StatusService {
  private cache: Map<string, CacheEntry> = new Map();

  /**
   * Get the status for an app, using cache if valid
   */
  async getAppStatus(app: App): Promise<AppStatus> {
    const cached = this.cache.get(app.id);
    const now = Date.now();

    if (cached && now - cached.timestamp < app.healthCheck.cacheTtl) {
      return cached.status;
    }

    const status = await healthCheckerRegistry.check(
      app.healthCheck.type,
      app.healthCheck.target
    );

    this.cache.set(app.id, { status, timestamp: now });
    return status;
  }

  /**
   * Get all apps with their current status
   */
  async getAllAppsWithStatus(): Promise<AppWithStatus[]> {
    const apps = appDatabase.getAll();
    const results: AppWithStatus[] = [];

    for (const app of apps) {
      const status = await this.getAppStatus(app);
      results.push({ ...app, status });
    }

    return results;
  }

  /**
   * Force refresh the status for an app
   */
  async refreshAppStatus(appId: string): Promise<AppStatus> {
    const app = appDatabase.getById(appId);
    if (!app) {
      return 'stopped';
    }

    this.cache.delete(appId);
    return this.getAppStatus(app);
  }

  /**
   * Clear the cache for an app
   */
  clearCache(appId: string): void {
    this.cache.delete(appId);
  }

  /**
   * Get apps that have expired cache entries
   */
  getAppsWithExpiredCache(apps: App[]): App[] {
    const now = Date.now();
    return apps.filter((app) => {
      if (app.healthCheck.type === 'none') {
        return false;
      }
      const cached = this.cache.get(app.id);
      if (!cached) {
        return true; // No cache entry, needs checking
      }
      return now - cached.timestamp >= app.healthCheck.cacheTtl;
    });
  }

  /**
   * Check if an app's cache is expired
   */
  isCacheExpired(app: App): boolean {
    if (app.healthCheck.type === 'none') {
      return false;
    }
    const cached = this.cache.get(app.id);
    if (!cached) {
      return true;
    }
    return Date.now() - cached.timestamp >= app.healthCheck.cacheTtl;
  }
}

export const statusService = new StatusService();
