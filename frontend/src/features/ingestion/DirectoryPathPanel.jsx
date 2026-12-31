import React from 'react';
import { HardDrive, Play } from 'lucide-react';

export default function DirectoryPathPanel({
  directoryPath,
  setDirectoryPath,
  loading,
  onSubmit,
}) {
  return (
    <div>
      <div className="card-title-row">
        <div className="card-title-group">
          <HardDrive size={18} color="#c084fc" />
          <div>
            <h4 className="card-title">Server Local Directory Ingestion</h4>
            <p className="card-subtitle">
              Specify an absolute or relative directory path on the server. The engine
              recursively scans and indexes all supported files.
            </p>
          </div>
        </div>
      </div>

      <div
        style={{
          marginTop: '1rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.85rem',
        }}
      >
        <label style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          Server Directory Path:
        </label>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <input
            type="text"
            className="chat-input"
            placeholder="e.g. d:\Development\rag_webapp\backend or C:\Users\Documents\data"
            value={directoryPath}
            onChange={(e) => setDirectoryPath(e.target.value)}
            disabled={loading}
            style={{ flex: 1 }}
          />
          <button
            onClick={onSubmit}
            disabled={loading || !directoryPath.trim()}
            className="btn btn-primary"
          >
            {loading ? (
              <>
                <span className="spinner" />
                <span>Scanning...</span>
              </>
            ) : (
              <>
                <Play size={16} />
                <span>Scan &amp; Ingest Directory</span>
              </>
            )}
          </button>
        </div>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
          Automatically skips node_modules, .git, .venv, and binary folders. Extracts
          Excel, Word, PDF, Text, SQLite, CSV, JSON, and code files.
        </div>
      </div>
    </div>
  );
}
