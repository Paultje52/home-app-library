import { exec } from 'child_process';
import { promisify } from 'util';
import { AppStatus } from '../types';
import { HealthChecker } from './HealthChecker';

const execAsync = promisify(exec);

/**
 * Health checker for PM2 processes
 */
export class Pm2HealthChecker implements HealthChecker {
  readonly type = 'pm2';

  async check(target: string): Promise<AppStatus> {
    try {
      const { stdout } = await execAsync(`sudo -u root pm2 jlist`);
      const processes = JSON.parse(stdout);
      const process = processes.find((p: { name: string }) => p.name === target);

      if (!process) {
        return 'stopped';
      }

      switch (process.pm2_env?.status) {
        case 'online':
          return 'running';
        case 'launching':
          return 'starting';
        default:
          return 'stopped';
      }
    } catch {
      return 'stopped';
    }
  }
}
