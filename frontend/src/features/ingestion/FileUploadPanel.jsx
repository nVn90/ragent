import React from 'react';
import { UploadCloud, Trash2, Play } from 'lucide-react';
import { ACCEPTED_FILE_TYPES } from '../../constants/formats';

export default function FileUploadPanel({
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
          <UploadCloud size={18} color="#00ed64" />
          <div>
            <h4 className="card-title">
              Universal File Upload (Multi-Select Supported)
            </h4>
            <p className="card-subtitle">
              Select any combination of Excel (.xlsx), Word (.docx), PDF, Text (.txt,
              .md), SQLite (.db), CSV, JSON, or ZIP files
            </p>
          </div>
        </div>
      </div>

      <label className="dropzone-box" style={{ marginTop: '1rem', cursor: 'pointer' }}>
        <input
          type="file"
          multiple
          accept={ACCEPTED_FILE_TYPES}
          style={{ display: 'none' }}
          onChange={onFileChange}
        />
        <UploadCloud
          size={36}
          color={selectedFiles.length > 0 ? '#00ed64' : '#94a3b8'}
        />
        <div style={{ fontSize: '0.88rem', color: 'var(--text-main)', fontWeight: 500 }}>
          {selectedFiles.length > 0
            ? `${selectedFiles.length} file(s) selected for ingestion`
            : 'Click to browse or drag & drop files here'}
        </div>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
          Accepts PDF, Excel, Word, Text, SQLite DB, CSV, JSON, ZIP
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
              Selected Files Queue ({selectedFiles.length}):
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
                <span style={{ color: 'var(--text-main)', fontWeight: 500 }}>
                  #{idx + 1} {f.name}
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
                  Parsing, Embedding &amp; Indexing {selectedFiles.length} Files...
                </span>
              </>
            ) : (
              <>
                <Play size={16} />
                <span>Start Ingestion of {selectedFiles.length} File(s)</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
