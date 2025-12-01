import type { ServerWebSocket } from 'bun';
import { v4 as uuidv4 } from 'uuid';

interface WebSocketData {
  id: string;
}

// Import WebSocket manager
const { webSocketManager } = await import('./lib/websocket');

const wsPort = parseInt(process.env.NEXT_PUBLIC_WS_PORT || '3001', 10);

console.log(`> WebSocket server starting on ws://0.0.0.0:${wsPort}`);

Bun.serve<WebSocketData>({
  hostname: '0.0.0.0',
  port: wsPort,
  fetch(req, server) {
    const url = new URL(req.url);

    // Handle WebSocket upgrade
    if (url.pathname === '/ws' || url.pathname === '/') {
      const upgraded = server.upgrade(req, {
        data: { id: uuidv4() },
      });

      if (upgraded) {
        return undefined;
      }

      return new Response('WebSocket upgrade failed', { status: 500 });
    }

    // Health check endpoint
    if (url.pathname === '/health') {
      return new Response(JSON.stringify({ 
        status: 'ok', 
        clients: webSocketManager.getClientCount() 
      }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response('Not Found', { status: 404 });
  },
  websocket: {
    open(ws: ServerWebSocket<WebSocketData>) {
      webSocketManager.addClient(ws as ServerWebSocket<{ id: string }>);
    },
    close(ws: ServerWebSocket<WebSocketData>) {
      webSocketManager.removeClient(ws as ServerWebSocket<{ id: string }>);
    },
    message(ws: ServerWebSocket<WebSocketData>, message) {
      try {
        const data = JSON.parse(message.toString());
        if (data.type === 'ping') {
          ws.send(JSON.stringify({ type: 'pong' }));
        } else if (data.type === 'refresh') {
          webSocketManager.refreshAllApps();
        }
      } catch {
        // Ignore invalid messages
      }
    },
  },
});

console.log(`> WebSocket server ready on ws://0.0.0.0:${wsPort}`);
