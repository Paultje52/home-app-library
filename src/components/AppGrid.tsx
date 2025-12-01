import { ICON_EMOJIS } from '@/lib/constants';
import { AppWithStatus } from '@/lib/types';

interface AppGridProps {
  apps: AppWithStatus[];
  onContextMenu: (e: React.MouseEvent, appId: string) => void;
  onOpenUrl: (url: string) => void;
}

/**
 * Grid display of all apps
 */
export function AppGrid({ apps, onContextMenu, onOpenUrl }: AppGridProps) {
  return (
    <div className="apps-grid">
      {apps.map((app) => (
        <div
          key={app.id}
          className="app-card"
          onClick={() => onOpenUrl(app.url)}
          onContextMenu={(e) => onContextMenu(e, app.id)}
        >
          <div
            className="app-icon"
            style={app.icon.type === 'icon' && app.icon.color ? { backgroundColor: app.icon.color } : undefined}
          >
            {app.icon.type === 'upload' ? (
              <img src={`/api/uploads/${app.icon.value}`} alt={app.name} />
            ) : (
              ICON_EMOJIS[app.icon.value] || '🖥️'
            )}
          </div>
          <div className="app-name">
            {app.healthCheck.type !== 'none' && <span className={`status-indicator status-${app.status}`} />}
            {app.name}
          </div>
        </div>
      ))}
    </div>
  );
}
