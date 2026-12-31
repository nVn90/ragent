import React from 'react';
import { Database, Binary, FileText, CheckCircle2, Clock } from 'lucide-react';

export default function MetricsHeader({ status }) {
  const isIndexReady = status?.index_ready;

  return (
    <div className="metrics-row">
      <div className="metric-card">
        <div className="metric-info">
          <span className="metric-label">Database &amp; Table</span>
          <span className="metric-value" style={{ fontSize: '1.1rem' }}>
            {status?.database || 'rag'}.{status?.table || status?.collection || 'rag_documents'}
          </span>
          <span
            style={{
              fontSize: '0.72rem',
              color: status?.db_connected
                ? 'var(--mongo-green)'
                : 'var(--accent-red)',
              marginTop: '4px',
            }}
          >
            ●{' '}
            {status?.db_connected
              ? `PostgreSQL pgvector${status?.pgvector_version ? ` v${status.pgvector_version}` : ''} Online`
              : 'Offline'}
          </span>
        </div>
        <div className="metric-icon-box">
          <Database size={20} color="#00ed64" />
        </div>
      </div>

      <div className="metric-card">
        <div className="metric-info">
          <span className="metric-label">Indexed Chunks</span>
          <span className="metric-value">{status?.document_count ?? '...'}</span>
          <span
            style={{
              fontSize: '0.72rem',
              color: 'var(--text-dim)',
              marginTop: '4px',
            }}
          >
            In {status?.table || status?.collection || 'rag_documents'}
          </span>
        </div>
        <div className="metric-icon-box">
          <FileText size={20} color="#00e5ff" />
        </div>
      </div>

      <div className="metric-card">
        <div className="metric-info">
          <span className="metric-label">pgvector HNSW Index</span>
          <span className="metric-value" style={{ fontSize: '0.92rem' }}>
            {status?.index_name || 'rag_documents_embedding_hnsw_idx'}
          </span>
          <span
            style={{
              fontSize: '0.72rem',
              color: isIndexReady ? 'var(--mongo-green)' : 'var(--accent-amber)',
              marginTop: '4px',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            {isIndexReady ? <CheckCircle2 size={12} /> : <Clock size={12} />}
            Status: {status?.index_status || 'UNKNOWN'}
          </span>
        </div>
        <div className="metric-icon-box">
          <Binary size={20} color="#a855f7" />
        </div>
      </div>

      <div className="metric-card">
        <div className="metric-info">
          <span className="metric-label">Embeddings &amp; Model</span>
          <span className="metric-value" style={{ fontSize: '1.05rem' }}>
            {status?.embedding_dimensions || 3072} dims
          </span>
          <span
            style={{
              fontSize: '0.72rem',
              color: 'var(--text-dim)',
              marginTop: '4px',
            }}
          >
            {status?.embedding_model || 'text-embedding-3-large'}
          </span>
        </div>
        <div className="metric-icon-box">
          <span style={{ fontSize: '1.1rem' }}>🧠</span>
        </div>
      </div>
    </div>
  );
}
