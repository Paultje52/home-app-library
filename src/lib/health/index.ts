import { AppStatus, HealthCheckType } from '../types';
import { HealthChecker } from './HealthChecker';
import { SystemctlHealthChecker } from './SystemctlHealthChecker';
import { Pm2HealthChecker } from './Pm2HealthChecker';
import { DockerHealthChecker } from './DockerHealthChecker';
import { FetchHealthChecker } from './FetchHealthChecker';

/**
 * Registry for health checkers.
 * Manages all available health checker implementations.
 */
export class HealthCheckerRegistry {
  private checkers: Map<string, HealthChecker> = new Map();

  constructor() {
    this.register(new SystemctlHealthChecker());
    this.register(new Pm2HealthChecker());
    this.register(new DockerHealthChecker());
    this.register(new FetchHealthChecker());
  }

  /**
   * Register a health checker implementation
   */
  register(checker: HealthChecker): void {
    this.checkers.set(checker.type, checker);
  }

  /**
   * Get a health checker by type
   */
  get(type: string): HealthChecker | undefined {
    return this.checkers.get(type);
  }

  /**
   * Check the status of a target using the specified checker type
   */
  async check(type: HealthCheckType, target: string): Promise<AppStatus> {
    if (type === 'none' || !target) {
      return 'stopped';
    }

    const checker = this.get(type);
    if (!checker) {
      console.warn(`No health checker found for type: ${type}`);
      return 'stopped';
    }

    try {
      return await checker.check(target);
    } catch (error) {
      console.error(`Health check failed for ${type}:${target}`, error);
      return 'stopped';
    }
  }
}

export const healthCheckerRegistry = new HealthCheckerRegistry();
