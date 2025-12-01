import { exec } from 'child_process';
import { promisify } from 'util';
import { AppStatus } from '../types';
import { HealthChecker } from './HealthChecker';

const execAsync = promisify(exec);

/**
 * Health checker for Docker containers
 */
export class DockerHealthChecker implements HealthChecker {
  readonly type = 'docker';

  async check(target: string): Promise<AppStatus> {
    try {
      const { stdout } = await execAsync(`docker inspect --format='{{.State.Status}}' ${target}`);
      const status = stdout.trim();

      switch (status) {
        case 'running':
          return 'running';
        case 'created':
        case 'restarting':
          return 'starting';
        default:
          return 'stopped';
      }
    } catch {
      return 'stopped';
    }
  }
}
