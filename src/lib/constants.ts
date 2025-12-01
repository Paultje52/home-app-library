export const ICON_EMOJIS: Record<string, string> = {
  server: '🖥️',
  database: '🗄️',
  cloud: '☁️',
  folder: '📁',
  globe: '🌐',
  lock: '🔒',
  music: '🎵',
  video: '🎬',
  photo: '📷',
  game: '🎮',
  mail: '📧',
  chat: '💬',
  book: '📚',
  code: '💻',
  home: '🏠',
  gear: '⚙️',
};

export const HEALTH_CHECK_LABELS: Record<string, string> = {
  none: 'Target',
  fetch: 'Health Check URL',
  systemctl: 'Service Name',
  pm2: 'Process Name',
  docker: 'Container Name',
};

export const HEALTH_CHECK_PLACEHOLDERS: Record<string, string> = {
  none: '',
  fetch: 'https://example.com/health',
  systemctl: 'nginx.service',
  pm2: 'my-app',
  docker: 'container-name',
};

/**
 * WebSocket configuration
 */
export const WS_CONFIG = {
  port: parseInt(process.env.NEXT_PUBLIC_WS_PORT || '3001', 10),
  reconnectDelay: 3000,
  maxReconnectAttempts: 10,
  pingInterval: 30000,
};
