'use client';

import { useState, useEffect } from 'react';
import { AppWithStatus, CreateAppRequest, HealthCheckType } from '@/lib/types';
import { ICON_EMOJIS, HEALTH_CHECK_LABELS, HEALTH_CHECK_PLACEHOLDERS } from '@/lib/constants';

interface AppModalProps {
  app: AppWithStatus | null;
  onClose: () => void;
  onSave: (data: CreateAppRequest) => void;
}

/**
 * Modal for creating or editing an app
 */
export function AppModal({ app, onClose, onSave }: AppModalProps) {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [iconType, setIconType] = useState<'icon' | 'upload'>('icon');
  const [selectedIcon, setSelectedIcon] = useState('server');
  const [iconColor, setIconColor] = useState('#3b82f6');
  const [uploadedFilename, setUploadedFilename] = useState<string | null>(null);
  const [healthCheckType, setHealthCheckType] = useState<HealthCheckType>('none');
  const [healthCheckTarget, setHealthCheckTarget] = useState('');
  const [cacheTtl, setCacheTtl] = useState(30);

  useEffect(() => {
    if (app) {
      setName(app.name);
      setUrl(app.url);
      setIconType(app.icon.type);
      if (app.icon.type === 'icon') {
        setSelectedIcon(app.icon.value);
        setIconColor(app.icon.color || '#3b82f6');
      } else {
        setUploadedFilename(app.icon.value);
      }
      setHealthCheckType(app.healthCheck.type);
      setHealthCheckTarget(app.healthCheck.target);
      setCacheTtl(Math.round(app.healthCheck.cacheTtl / 1000));
    }
  }, [app]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('icon', file);

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      setUploadedFilename(data.filename);
    } catch (error) {
      console.error('Upload failed:', error);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (iconType === 'upload' && !uploadedFilename) {
      alert('Please upload an icon');
      return;
    }

    const data: CreateAppRequest = {
      name,
      url,
      icon:
        iconType === 'upload'
          ? { type: 'upload', value: uploadedFilename! }
          : { type: 'icon', value: selectedIcon, color: iconColor },
      healthCheck: {
        type: healthCheckType,
        target: healthCheckType === 'none' ? '' : healthCheckTarget,
        cacheTtl: cacheTtl * 1000,
      },
    };

    onSave(data);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{app ? 'Edit App' : 'Add App'}</h2>
          <button className="close-btn" onClick={onClose}>
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          <div className="form-group">
            <label htmlFor="app-name">Name</label>
            <input
              type="text"
              id="app-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="My App"
            />
          </div>

          <div className="form-group">
            <label htmlFor="app-url">URL</label>
            <input
              type="url"
              id="app-url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              required
              placeholder="http://localhost:8080"
            />
          </div>

          <div className="form-group">
            <label>Icon</label>
            <div className="icon-options">
              <label className="radio-label">
                <input
                  type="radio"
                  name="icon-type"
                  value="icon"
                  checked={iconType === 'icon'}
                  onChange={() => setIconType('icon')}
                />
                Choose Icon
              </label>
              <label className="radio-label">
                <input
                  type="radio"
                  name="icon-type"
                  value="upload"
                  checked={iconType === 'upload'}
                  onChange={() => setIconType('upload')}
                />
                Upload Image
              </label>
            </div>

            {iconType === 'icon' ? (
              <div className="icon-chooser">
                <div className="icon-grid">
                  {Object.entries(ICON_EMOJIS).map(([key, emoji]) => (
                    <button
                      type="button"
                      key={key}
                      className={`icon-option ${selectedIcon === key ? 'selected' : ''}`}
                      onClick={() => setSelectedIcon(key)}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
                <div className="color-picker">
                  <label>Background Color</label>
                  <input type="color" value={iconColor} onChange={(e) => setIconColor(e.target.value)} />
                </div>
              </div>
            ) : (
              <div className="icon-upload">
                <input type="file" accept="image/*" onChange={handleFileUpload} />
                {uploadedFilename && (
                  <div className="upload-preview">
                    <img src={`/api/uploads/${uploadedFilename}`} alt="Preview" />
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="health-check-type">Health Check</label>
            <select
              id="health-check-type"
              value={healthCheckType}
              onChange={(e) => setHealthCheckType(e.target.value as HealthCheckType)}
            >
              <option value="none">None</option>
              <option value="fetch">Fetch URL</option>
              <option value="systemctl">Systemctl Service</option>
              <option value="pm2">PM2 Process</option>
              <option value="docker">Docker Container</option>
            </select>
          </div>

          {healthCheckType !== 'none' && (
            <>
              <div className="form-group">
                <label htmlFor="health-check-target">{HEALTH_CHECK_LABELS[healthCheckType]}</label>
                <input
                  type="text"
                  id="health-check-target"
                  value={healthCheckTarget}
                  onChange={(e) => setHealthCheckTarget(e.target.value)}
                  placeholder={HEALTH_CHECK_PLACEHOLDERS[healthCheckType]}
                />
              </div>

              <div className="form-group">
                <label htmlFor="cache-ttl">Cache TTL (seconds)</label>
                <input
                  type="number"
                  id="cache-ttl"
                  value={cacheTtl}
                  onChange={(e) => setCacheTtl(parseInt(e.target.value) || 30)}
                  min="1"
                  max="3600"
                />
              </div>
            </>
          )}

          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
