# Home Server App Library

A self-hosted dashboard for managing and monitoring your home server applications.

<img width="1661" height="521" alt="image" src="https://github.com/user-attachments/assets/385f1eb2-6a4b-41e8-812e-dcb1bcb20756" />

## Features

- **App Management**: Add, edit, and delete applications with custom icons and URLs
- **Health Monitoring**: Real-time status indicators (running/starting/stopped) via WebSocket
- **Multiple Health Check Types**:
  - Systemctl service status
  - PM2 process status
  - Docker container status
  - HTTP fetch check
- **Configurable Cache**: Set custom TTL (1-3600 seconds) for each health check
- **Dark Theme**: Easy on the eyes for home server dashboards
- **No Authentication**: Designed for trusted local networks

## Tech Stack

- **Runtime**: [Bun](https://bun.sh)
- **Framework**: [Next.js 15](https://nextjs.org) with App Router
- **Database**: SQLite (via Bun's built-in SQLite)
- **Real-time**: WebSocket server for live status updates
- **Language**: TypeScript

## Getting Started

### Prerequisites

- [Bun](https://bun.sh) v1.0 or later

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/home-app-library.git
cd home-app-library

# Install dependencies
bun install

# Start development servers (Next.js + WebSocket)
bun run dev:all
```

The app will be available at `http://localhost:3000` and WebSocket at `ws://localhost:3001`.

### Production

```bash
# Build for production
bun run build

# Start production servers
bun run start:all
```

### Deployment

Bundle everything for deployment to a server:

```bash
# Create production bundle
bun run bundle
```

This creates `dist/home-app-library.tar.gz` containing everything needed. To deploy:

```bash
# Copy to server
scp dist/home-app-library.tar.gz user@server:/tmp/

# On server
sudo tar -xzf /tmp/home-app-library.tar.gz -C /opt/
sudo cp /opt/home-app-library/home-app-library.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable home-app-library
sudo systemctl start home-app-library
```

## Usage

1. Click **"+ Add App"** to add a new application
2. Enter the app name and URL
3. Choose an icon (emoji with color) or upload a custom image
4. Configure health check (optional):
   - Select the health check type
   - Enter the target (service name, container name, or URL)
   - Set the cache TTL (how often to refresh status)
5. Click **Save**

### Health Check Types

| Type | Target | Description |
|------|--------|-------------|
| None | - | No health check |
| Fetch | URL | HTTP GET request to check if service responds |
| Systemctl | Service name | Check Linux systemd service status |
| PM2 | Process name | Check PM2 process status |
| Docker | Container name | Check Docker container status |

### Context Menu

Right-click on any app card to:
- ✏️ **Edit**: Modify app settings
- 🗑️ **Delete**: Remove the app

## Project Structure

```
├── src/
│   ├── app/                   # Next.js App Router
│   │   ├── api/               # API routes
│   │   │   ├── apps/          # CRUD endpoints
│   │   │   └── upload/        # Icon upload
│   │   ├── globals.css        # Global styles
│   │   ├── layout.tsx         # Root layout
│   │   └── page.tsx           # Main page
│   ├── components/            # React components
│   │   ├── AppGrid.tsx        # App card grid
│   │   ├── AppModal.tsx       # Add/Edit modal
│   │   ├── ContextMenu.tsx    # Right-click menu
│   │   └── DeleteModal.tsx    # Delete confirmation
│   ├── lib/                   # Backend logic
│   │   ├── database.ts        # SQLite database
│   │   ├── health/            # Health checkers
│   │   │   ├── HealthChecker.ts
│   │   │   ├── DockerHealthChecker.ts
│   │   │   ├── FetchHealthChecker.ts
│   │   │   ├── Pm2HealthChecker.ts
│   │   │   ├── SystemctlHealthChecker.ts
│   │   │   └── index.ts
│   │   ├── statusService.ts   # Status caching
│   │   ├── types.ts           # TypeScript types
│   │   ├── useHealthWebSocket.ts  # React WebSocket hook
│   │   └── websocket.ts       # WebSocket manager
│   └── server.ts              # WebSocket server
├── scripts/
│   ├── bundle.sh              # Production bundler
│   └── start.sh               # Production startup
├── data/                      # SQLite database (gitignored)
└── home-app-library.service   # Systemd service file
```

## Extending Health Checks

To add a new health check type:

1. Create a new class implementing `HealthChecker`:

```typescript
import { AppStatus } from '../types';
import { HealthChecker } from './HealthChecker';

export class MyHealthChecker implements HealthChecker {
  readonly type = 'my-checker';

  async check(target: string): Promise<AppStatus> {
    // Your implementation
    return 'running';
  }
}
```

2. Register it in `src/lib/health/index.ts`:

```typescript
this.register(new MyHealthChecker());
```

3. Add the type to `HealthCheckType` in `src/lib/types.ts`

## License

MIT
