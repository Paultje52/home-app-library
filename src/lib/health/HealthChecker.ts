import { AppStatus } from '../types';

/**
 * Interface for health check implementations.
 * Implement this interface to add new health check types.
 */
export interface HealthChecker {
  readonly type: string;

  /**
   * Check the health status of a target
   * @param target - The target to check (service name, container name, URL, etc.)
   * @returns The status of the target
   */
  check(target: string): Promise<AppStatus>;
}
