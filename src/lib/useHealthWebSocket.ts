'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import { AppWithStatus } from '@/lib/types';
import { WS_CONFIG } from '@/lib/constants';

export type WebSocketMessage =
  | { type: 'apps'; data: AppWithStatus[] }
  | { type: 'status_update'; data: { appId: string; status: AppWithStatus['status'] } }
  | { type: 'pong' }
  | { type: 'error'; message: string };

interface UseHealthWebSocketOptions {
  onApps?: (apps: AppWithStatus[]) => void;
  onStatusUpdate?: (appId: string, status: AppWithStatus['status']) => void;
  onError?: (error: string) => void;
  onConnectionChange?: (connected: boolean) => void;
}

interface UseHealthWebSocketReturn {
  connected: boolean;
  reconnecting: boolean;
  refresh: () => void;
}

/**
 * Hook for connecting to the health check WebSocket server.
 * Automatically reconnects on disconnect.
 */
export function useHealthWebSocket(options: UseHealthWebSocketOptions): UseHealthWebSocketReturn {
  const { onApps, onStatusUpdate, onError, onConnectionChange } = options;
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectAttempts = useRef(0);
  const pingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [connected, setConnected] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);

  // Store latest callbacks in refs to avoid reconnection on callback change
  const onAppsRef = useRef(onApps);
  const onStatusUpdateRef = useRef(onStatusUpdate);
  const onErrorRef = useRef(onError);
  const onConnectionChangeRef = useRef(onConnectionChange);

  useEffect(() => {
    onAppsRef.current = onApps;
    onStatusUpdateRef.current = onStatusUpdate;
    onErrorRef.current = onError;
    onConnectionChangeRef.current = onConnectionChange;
  }, [onApps, onStatusUpdate, onError, onConnectionChange]);

  const cleanup = useCallback(() => {
    if (pingIntervalRef.current) {
      clearInterval(pingIntervalRef.current);
      pingIntervalRef.current = null;
    }
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
  }, []);

  const connect = useCallback(() => {
    cleanup();

    // Determine WebSocket URL based on current location
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.hostname;
    const port = WS_CONFIG.port;
    const wsUrl = `${protocol}//${host}:${port}/ws`;

    console.log(`[WebSocket] Connecting to ${wsUrl}`);

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('[WebSocket] Connected');
      reconnectAttempts.current = 0;
      setConnected(true);
      setReconnecting(false);
      onConnectionChangeRef.current?.(true);

      // Start ping interval to keep connection alive
      pingIntervalRef.current = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'ping' }));
        }
      }, WS_CONFIG.pingInterval);
    };

    ws.onmessage = (event) => {
      try {
        const message: WebSocketMessage = JSON.parse(event.data);

        switch (message.type) {
          case 'apps':
            onAppsRef.current?.(message.data);
            break;
          case 'status_update':
            onStatusUpdateRef.current?.(message.data.appId, message.data.status);
            break;
          case 'error':
            onErrorRef.current?.(message.message);
            break;
          case 'pong':
            // Connection is alive
            break;
        }
      } catch (error) {
        console.error('[WebSocket] Failed to parse message:', error);
      }
    };

    ws.onerror = (error) => {
      console.error('[WebSocket] Error:', error);
    };

    ws.onclose = () => {
      console.log('[WebSocket] Disconnected');
      setConnected(false);
      onConnectionChangeRef.current?.(false);
      cleanup();

      // Attempt to reconnect
      if (reconnectAttempts.current < WS_CONFIG.maxReconnectAttempts) {
        reconnectAttempts.current++;
        setReconnecting(true);
        console.log(
          `[WebSocket] Reconnecting in ${WS_CONFIG.reconnectDelay}ms (attempt ${reconnectAttempts.current}/${WS_CONFIG.maxReconnectAttempts})`
        );

        reconnectTimeoutRef.current = setTimeout(() => {
          connect();
        }, WS_CONFIG.reconnectDelay);
      } else {
        console.error('[WebSocket] Max reconnection attempts reached');
        setReconnecting(false);
      }
    };
  }, [cleanup]);

  const refresh = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'refresh' }));
    }
  }, []);

  useEffect(() => {
    connect();

    return () => {
      cleanup();
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [connect, cleanup]);

  return { connected, reconnecting, refresh };
}
