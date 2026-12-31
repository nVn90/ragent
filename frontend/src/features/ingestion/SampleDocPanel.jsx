import React from 'react';
import { FileText, Play } from 'lucide-react';

export default function SampleDocPanel({ loading, onIngestSample }) {
  return (
    <div>
      <div className="card-title-row">
        <div className="card-title-group">
          <FileText size={18} color="#00e5ff" />
          <div>
            <h4 className="card-title">Workspace Sample Document</h4>
            <p className="card-subtitle">Default reference file: mongo.pdf</p>
          </div>
        </div>
        <span className="badge badge-green">Ready in Project</span>
      </div>

      <p
        style={{
          fontSize: '0.85rem',
          color: 'var(--text-muted)',
          lineHeight: 1.5,
          margin: '1rem 0',
        }}
      >
        The project repository includes{' '}
        <code style={{ color: 'var(--text-main)' }}>mongo.pdf</code> containing
        MongoDB&apos;s AI ecosystem announcements and architecture details.
      </p>

      <button
        className="btn btn-primary"
        onClick={onIngestSample}
        disabled={loading}
        style={{ width: '100%', padding: '0.75rem' }}
      >
        {loading ? (
          <>
            <span className="spinner" />
            <span>Processing mongo.pdf...</span>
          </>
        ) : (
          <>
            <Play size={16} />
            <span>Ingest &quot;mongo.pdf&quot; Now</span>
          </>
        )}
      </button>
    </div>
  );
}
