'use client';

import { useState, useEffect, useCallback } from 'react';
import { AppWithStatus, CreateAppRequest, UpdateAppRequest } from '@/lib/types';
import { useHealthWebSocket } from '@/lib/useHealthWebSocket';
import { AppGrid } from '@/components/AppGrid';
import { AppModal } from '@/components/AppModal';
import { DeleteModal } from '@/components/DeleteModal';
import { ContextMenu } from '@/components/ContextMenu';

interface ContextMenuState {
  visible: boolean;
  x: number;
  y: number;
  appId: string | null;
}

export default function HomePage() {
  const [apps, setApps] = useState<AppWithStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<AppWithStatus | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingAppId, setDeletingAppId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({
    visible: false,
    x: 0,
    y: 0,
    appId: null,
  });

  // WebSocket connection for real-time status updates
  const { connected, reconnecting, refresh } = useHealthWebSocket({
    onApps: useCallback((newApps: AppWithStatus[]) => {
      setApps(newApps);
      setLoading(false);
    }, []),
    onStatusUpdate: useCallback((appId: string, status: AppWithStatus['status']) => {
      setApps((prev) =>
        prev.map((app) => (app.id === appId ? { ...app, status } : app))
      );
    }, []),
    onConnectionChange: useCallback((isConnected: boolean) => {
      console.log(`WebSocket ${isConnected ? 'connected' : 'disconnected'}`);
    }, []),
  });

  // Fallback to REST API if WebSocket is not connected after initial load
  const fetchApps = useCallback(async () => {
    try {
      const response = await fetch('/api/apps');
      const data = await response.json();
      setApps(data);
    } catch (error) {
      console.error('Failed to fetch apps:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch apps on mount as fallback if WebSocket doesn't connect quickly
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (loading && !connected) {
        fetchApps();
      }
    }, 2000);

    return () => clearTimeout(timeout);
  }, [loading, connected, fetchApps]);

  useEffect(() => {
    const handleClick = () => setContextMenu((prev) => ({ ...prev, visible: false }));
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

  const handleContextMenu = useCallback((e: React.MouseEvent, appId: string) => {
    e.preventDefault();
    setContextMenu({
      visible: true,
      x: Math.min(e.clientX, window.innerWidth - 160),
      y: Math.min(e.clientY, window.innerHeight - 100),
      appId,
    });
  }, []);

  const handleEdit = useCallback(() => {
    const app = apps.find((a) => a.id === contextMenu.appId);
    if (app) {
      setEditingApp(app);
      setModalOpen(true);
    }
    setContextMenu((prev) => ({ ...prev, visible: false }));
  }, [apps, contextMenu.appId]);

  const handleDelete = useCallback(() => {
    setDeletingAppId(contextMenu.appId);
    setDeleteModalOpen(true);
    setContextMenu((prev) => ({ ...prev, visible: false }));
  }, [contextMenu.appId]);

  const handleConfirmDelete = useCallback(async () => {
    if (!deletingAppId) return;

    try {
      await fetch(`/api/apps/${deletingAppId}`, { method: 'DELETE' });
      setApps((prev) => prev.filter((app) => app.id !== deletingAppId));
      // Trigger WebSocket refresh to sync all clients
      refresh();
    } catch (error) {
      console.error('Failed to delete app:', error);
    } finally {
      setDeleteModalOpen(false);
      setDeletingAppId(null);
    }
  }, [deletingAppId, refresh]);

  const handleSaveApp = useCallback(
    async (data: CreateAppRequest | UpdateAppRequest) => {
      try {
        if (editingApp) {
          const response = await fetch(`/api/apps/${editingApp.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
          });
          const updatedApp = await response.json();
          setApps((prev) => prev.map((app) => (app.id === updatedApp.id ? updatedApp : app)));
        } else {
          const response = await fetch('/api/apps', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
          });
          const newApp = await response.json();
          setApps((prev) => [...prev, newApp]);
        }
        setModalOpen(false);
        setEditingApp(null);
        // Trigger WebSocket refresh to sync all clients
        refresh();
      } catch (error) {
        console.error('Failed to save app:', error);
      }
    },
    [editingApp, refresh]
  );

  const handleOpenUrl = useCallback((url: string) => {
    window.open(url, '_blank');
  }, []);

  if (loading) {
    return (
      <div className="container">
        <header>
          <h1>Home Server App Library</h1>
        </header>
        <div className="empty-state">Loading...</div>
      </div>
    );
  }

  return (
    <div className="container">
      <header>
        <div className="header-left">
          <h1>Home Server App Library</h1>
          <span
            className={`connection-status ${connected ? 'connected' : reconnecting ? 'reconnecting' : 'disconnected'}`}
            title={connected ? 'Connected - Real-time updates active' : reconnecting ? 'Reconnecting...' : 'Disconnected - Using fallback polling'}
          />
        </div>
        <button
          className="btn btn-primary"
          onClick={() => {
            setEditingApp(null);
            setModalOpen(true);
          }}
        >
          + Add App
        </button>
      </header>

      {apps.length === 0 ? (
        <div className="empty-state">
          <p>No apps yet. Click &quot;Add App&quot; to get started!</p>
        </div>
      ) : (
        <AppGrid apps={apps} onContextMenu={handleContextMenu} onOpenUrl={handleOpenUrl} />
      )}

      {contextMenu.visible && (
        <ContextMenu x={contextMenu.x} y={contextMenu.y} onEdit={handleEdit} onDelete={handleDelete} />
      )}

      {modalOpen && (
        <AppModal
          app={editingApp}
          onClose={() => {
            setModalOpen(false);
            setEditingApp(null);
          }}
          onSave={handleSaveApp}
        />
      )}

      {deleteModalOpen && (
        <DeleteModal
          onClose={() => {
            setDeleteModalOpen(false);
            setDeletingAppId(null);
          }}
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
}
