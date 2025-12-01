import { exec } from 'child_process';
import { promisify } from 'util';
import { AppStatus } from '../types';
import { HealthChecker } from './HealthChecker';

const execAsync = promisify(exec);

/**
 * Health checker for systemctl services
 */
export class SystemctlHealthChecker implements HealthChecker {
  readonly type = 'systemctl';

  async check(target: string): Promise<AppStatus> {
    try {
      const { stdout } = await execAsync(`systemctl is-active ${target}`);
      const status = stdout.trim();

      switch (status) {
        case 'active':
          return 'running';
        case 'activating':
        case 'reloading':
          return 'starting';
        default:
          return 'stopped';
      }
    } catch {
      return 'stopped';
    }
  }
}
