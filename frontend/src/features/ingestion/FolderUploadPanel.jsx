import React from 'react';
import { FolderOpen, Folder, Trash2, Play } from 'lucide-react';

export default function FolderUploadPanel({
  selectedFiles,
  loading,
  onFileChange,
  onClearFiles,
  onUpload,
}) {
  return (
    <div>
      <div className="card-title-row">
        <div className="card-title-group">
          <FolderOpen size={18} color="#00e5ff" />
          <div>
            <h4 className="card-title">Upload Entire Folder / Directory</h4>
            <p className="card-subtitle">
              Select a whole folder from your device. All supported files inside will be
              recursively ingested.
            </p>
          </div>
        </div>
      </div>

      <label className="dropzone-box" style={{ marginTop: '1rem', cursor: 'pointer' }}>
        <input
          type="file"
          webkitdirectory="true"
          directory="true"
          multiple
          style={{ display: 'none' }}
          onChange={onFileChange}
        />
        <Folder size={36} color={selectedFiles.length > 0 ? '#00e5ff' : '#94a3b8'} />
        <div style={{ fontSize: '0.88rem', color: 'var(--text-main)', fontWeight: 500 }}>
          {selectedFiles.length > 0
            ? `${selectedFiles.length} file(s) found in selected folder`
            : 'Click to select an entire folder directory'}
        </div>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
          Scans all subfolders for Excel, Word, PDF, Text, SQLite DB, CSV, and JSON files
        </div>
      </label>

      {selectedFiles.length > 0 && (
        <div style={{ marginTop: '1rem' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '0.45rem',
            }}
          >
            <span
              style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-main)' }}
            >
              Folder Contents Found ({selectedFiles.length} files):
            </span>
            <button
              type="button"
              onClick={onClearFiles}
              className="btn btn-secondary"
              style={{ padding: '0.2rem 0.6rem', fontSize: '0.7rem' }}
            >
              <Trash2 size={12} />
              <span>Clear</span>
            </button>
          </div>

          <div className="file-queue-preview">
            {selectedFiles.map((f, idx) => (
              <div key={idx} className="file-queue-item">
                <span style={{ color: 'var(--text-main)' }}>
                  {f.webkitRelativePath || f.name}
                </span>
                <span style={{ color: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }}>
                  {(f.size / 1024).toFixed(1)} KB
                </span>
              </div>
            ))}
          </div>

          <button
            onClick={onUpload}
            disabled={loading}
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '1rem', padding: '0.75rem' }}
          >
            {loading ? (
              <>
                <span className="spinner" />
                <span>
                  Processing &amp; Indexing Folder ({selectedFiles.length} files)...
                </span>
              </>
            ) : (
              <>
                <Play size={16} />
                <span>Ingest Entire Folder ({selectedFiles.length} files)</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
