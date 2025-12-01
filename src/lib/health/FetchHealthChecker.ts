import { AppStatus } from '../types';
import { HealthChecker } from './HealthChecker';

/**
 * Health checker that fetches a URL and checks the response
 */
export class FetchHealthChecker implements HealthChecker {
  readonly type = 'fetch';

  async check(target: string): Promise<AppStatus> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);

      const response = await fetch(target, {
        method: 'GET',
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        return 'running';
      } else if (response.status >= 500) {
        return 'starting';
      } else {
        return 'stopped';
      }
    } catch {
      return 'stopped';
    }
  }
}
