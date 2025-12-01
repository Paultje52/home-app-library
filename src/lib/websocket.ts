import type { ServerWebSocket } from 'bun';
import { statusService } from './statusService';
import { appDatabase } from './database';
import { AppWithStatus } from './types';

export interface WebSocketData {
  id: string;
}

export type WebSocketMessage =
  | { type: 'apps'; data: AppWithStatus[] }
  | { type: 'status_update'; data: { appId: string; status: AppWithStatus['status'] } }
  | { type: 'error'; message: string };

/**
 * Manages WebSocket connections and coordinates health check updates.
 * Health checks run continuously while at least one client is connected.
 */
class WebSocketManager {
  private clients: Set<ServerWebSocket<WebSocketData>> = new Set();
  private checkInterval: ReturnType<typeof setInterval> | null = null;
  private isChecking = false;

  /**
   * Add a new client connection
   */
  addClient(ws: ServerWebSocket<WebSocketData>): void {
    this.clients.add(ws);
    console.log(`[WebSocket] Client connected. Total clients: ${this.clients.size}`);

    // Start the health check loop if this is the first client
    if (this.clients.size === 1) {
      this.startHealthCheckLoop();
    }

    // Send initial app list to the new client
    this.sendAppsToClient(ws);
  }

  /**
   * Remove a client connection
   */
  removeClient(ws: ServerWebSocket<WebSocketData>): void {
    this.clients.delete(ws);
    console.log(`[WebSocket] Client disconnected. Total clients: ${this.clients.size}`);

    // Stop the health check loop if no clients remain
    if (this.clients.size === 0) {
      this.stopHealthCheckLoop();
    }
  }

  /**
   * Get the number of connected clients
   */
  getClientCount(): number {
    return this.clients.size;
  }

  /**
   * Send the current app list to a specific client
   */
  private async sendAppsToClient(ws: ServerWebSocket<WebSocketData>): Promise<void> {
    try {
      const apps = await statusService.getAllAppsWithStatus();
      const message: WebSocketMessage = { type: 'apps', data: apps };
      ws.send(JSON.stringify(message));
    } catch (error) {
      console.error('[WebSocket] Failed to send apps to client:', error);
      const errorMessage: WebSocketMessage = { type: 'error', message: 'Failed to fetch apps' };
      ws.send(JSON.stringify(errorMessage));
    }
  }

  /**
   * Broadcast a message to all connected clients
   */
  private broadcast(message: WebSocketMessage): void {
    const messageStr = JSON.stringify(message);
    for (const client of this.clients) {
      try {
        client.send(messageStr);
      } catch (error) {
        console.error('[WebSocket] Failed to send message to client:', error);
        this.removeClient(client);
      }
    }
  }

  /**
   * Start the health check loop
   */
  private startHealthCheckLoop(): void {
    if (this.checkInterval) return;

    console.log('[WebSocket] Starting health check loop');

    // Run checks immediately
    this.runHealthChecks();

    // Then run every 1 second to check for expired caches
    this.checkInterval = setInterval(() => {
      this.runHealthChecks();
    }, 1000);
  }

  /**
   * Stop the health check loop
   */
  private stopHealthCheckLoop(): void {
    if (this.checkInterval) {
      console.log('[WebSocket] Stopping health check loop');
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }

  /**
   * Run health checks for apps with expired caches
   */
  private async runHealthChecks(): Promise<void> {
    if (this.isChecking) return;
    this.isChecking = true;

    try {
      const apps = appDatabase.getAll();
      const expiredApps = statusService.getAppsWithExpiredCache(apps);

      if (expiredApps.length === 0) {
        return;
      }

      // Check each expired app and broadcast updates
      for (const app of expiredApps) {
        const status = await statusService.refreshAppStatus(app.id);
        const message: WebSocketMessage = {
          type: 'status_update',
          data: { appId: app.id, status },
        };
        this.broadcast(message);
      }
    } catch (error) {
      console.error('[WebSocket] Health check loop error:', error);
    } finally {
      this.isChecking = false;
    }
  }

  /**
   * Force refresh all apps and broadcast the update
   */
  async refreshAllApps(): Promise<void> {
    const apps = await statusService.getAllAppsWithStatus();
    const message: WebSocketMessage = { type: 'apps', data: apps };
    this.broadcast(message);
  }

  /**
   * Notify clients about an app change (created, updated, or deleted)
   */
  async notifyAppChange(): Promise<void> {
    await this.refreshAllApps();
  }
}

export const webSocketManager = new WebSocketManager();
