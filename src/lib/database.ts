import { Database } from 'bun:sqlite';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import fs from 'fs';
import { App, CreateAppRequest, UpdateAppRequest, IconConfig, HealthCheckConfig } from './types';

interface AppRow {
  id: string;
  name: string;
  url: string;
  icon_type: string;
  icon_value: string;
  icon_color: string | null;
  health_check_type: string;
  health_check_target: string;
  health_check_cache_ttl: number;
  created_at: string;
  updated_at: string;
}

/**
 * Database service for managing apps
 */
export class AppDatabase {
  private db: Database;

  constructor() {
    const dataDir = path.join(process.cwd(), 'data');
    const dbPath = path.join(dataDir, 'apps.db');

    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    this.db = new Database(dbPath);
    this.initialize();
  }

  private initialize(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS apps (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        url TEXT NOT NULL,
        icon_type TEXT NOT NULL,
        icon_value TEXT NOT NULL,
        icon_color TEXT,
        health_check_type TEXT NOT NULL DEFAULT 'none',
        health_check_target TEXT NOT NULL DEFAULT '',
        health_check_cache_ttl INTEGER NOT NULL DEFAULT 30000,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )
    `);
  }

  private rowToApp(row: AppRow): App {
    return {
      id: row.id,
      name: row.name,
      url: row.url,
      icon: {
        type: row.icon_type as IconConfig['type'],
        value: row.icon_value,
        color: row.icon_color || undefined,
      },
      healthCheck: {
        type: row.health_check_type as HealthCheckConfig['type'],
        target: row.health_check_target,
        cacheTtl: row.health_check_cache_ttl,
      },
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  /**
   * Get all apps ordered by name
   */
  getAll(): App[] {
    const stmt = this.db.prepare('SELECT * FROM apps ORDER BY name');
    const rows = stmt.all() as AppRow[];
    return rows.map((row) => this.rowToApp(row));
  }

  /**
   * Get an app by its ID
   */
  getById(id: string): App | null {
    const stmt = this.db.prepare('SELECT * FROM apps WHERE id = ?');
    const row = stmt.get(id) as AppRow | null;
    return row ? this.rowToApp(row) : null;
  }

  /**
   * Create a new app
   */
  create(request: CreateAppRequest): App {
    const id = uuidv4();
    const now = new Date().toISOString();

    const stmt = this.db.prepare(`
      INSERT INTO apps (id, name, url, icon_type, icon_value, icon_color, health_check_type, health_check_target, health_check_cache_ttl, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      id,
      request.name,
      request.url,
      request.icon.type,
      request.icon.value,
      request.icon.color || null,
      request.healthCheck.type,
      request.healthCheck.target,
      request.healthCheck.cacheTtl,
      now,
      now
    );

    return this.getById(id)!;
  }

  /**
   * Update an existing app
   */
  update(id: string, request: UpdateAppRequest): App | null {
    const existing = this.getById(id);
    if (!existing) {
      return null;
    }

    const now = new Date().toISOString();
    const updates: string[] = ['updated_at = ?'];
    const values: (string | number | null)[] = [now];

    if (request.name !== undefined) {
      updates.push('name = ?');
      values.push(request.name);
    }

    if (request.url !== undefined) {
      updates.push('url = ?');
      values.push(request.url);
    }

    if (request.icon !== undefined) {
      updates.push('icon_type = ?', 'icon_value = ?', 'icon_color = ?');
      values.push(request.icon.type, request.icon.value, request.icon.color || null);
    }

    if (request.healthCheck !== undefined) {
      updates.push('health_check_type = ?', 'health_check_target = ?', 'health_check_cache_ttl = ?');
      values.push(request.healthCheck.type, request.healthCheck.target, request.healthCheck.cacheTtl);
    }

    values.push(id);

    const stmt = this.db.prepare(`UPDATE apps SET ${updates.join(', ')} WHERE id = ?`);
    stmt.run(...values);

    return this.getById(id);
  }

  /**
   * Delete an app by its ID
   */
  delete(id: string): boolean {
    const stmt = this.db.prepare('DELETE FROM apps WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }
}

export const appDatabase = new AppDatabase();
