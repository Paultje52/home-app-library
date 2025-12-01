/**
 * Status of an application
 */
export type AppStatus = 'stopped' | 'starting' | 'running';

/**
 * Available health check types
 */
export type HealthCheckType = 'systemctl' | 'pm2' | 'docker' | 'fetch' | 'none';

/**
 * Health check configuration for an app
 */
export interface HealthCheckConfig {
  type: HealthCheckType;
  target: string;
  cacheTtl: number;
}

/**
 * Icon configuration for an app
 */
export interface IconConfig {
  type: 'upload' | 'icon';
  value: string;
  color?: string;
}

/**
 * Application entity
 */
export interface App {
  id: string;
  name: string;
  url: string;
  icon: IconConfig;
  healthCheck: HealthCheckConfig;
  createdAt: string;
  updatedAt: string;
}

/**
 * Application with its current status
 */
export interface AppWithStatus extends App {
  status: AppStatus;
}

/**
 * Request to create a new app
 */
export interface CreateAppRequest {
  name: string;
  url: string;
  icon: IconConfig;
  healthCheck: HealthCheckConfig;
}

/**
 * Request to update an existing app
 */
export interface UpdateAppRequest {
  name?: string;
  url?: string;
  icon?: IconConfig;
  healthCheck?: HealthCheckConfig;
}
