import React from 'react';
import {
  Database,
  MessageSquare,
  Search,
  UploadCloud,
  Layers,
  Cpu,
  RefreshCw,
  Award,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'chat', label: 'RAG Chat', Icon: MessageSquare },
  { id: 'vector', label: 'Vector Search', Icon: Search },
  { id: 'ingest', label: 'Ingest Data', Icon: UploadCloud },
  { id: 'chunks', label: 'Inspect Chunks', Icon: Layers },
  { id: 'eval', label: 'ChatBot Evaluation', Icon: Award },
  { id: 'arch', label: 'Pipeline Architecture', Icon: Cpu },
];

export default function Navbar({
  activeTab,
  setActiveTab,
  status,
  onRefreshStatus,
  loadingStatus,
}) {
  return (
    <header className="top-navbar">
      <div className="nav-brand">
        <div className="brand-icon-wrapper">
          <Database size={22} color="#00ed64" />
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span className="brand-title">AgenticRAG</span>
            <span
              style={{
                background: 'rgba(0, 237, 100, 0.15)',
                color: 'var(--mongo-green)',
                border: '1px solid rgba(0, 237, 100, 0.3)',
                fontSize: '0.65rem',
                padding: '0.1rem 0.45rem',
                borderRadius: '4px',
                fontWeight: 600,
              }}
            >
              LangGraph StateGraph
            </span>
          </div>
          <p
            style={{
              fontSize: '0.72rem',
              color: 'var(--text-dim)',
              marginTop: '1px',
            }}
          >
            Conditional Retrieval Routing &amp; PostgreSQL pgvector
          </p>
        </div>
      </div>

      <nav className="tabs-nav">
        {NAV_ITEMS.map(({ id, label, Icon }) => (
          <button
            key={id}
            className={`tab-btn ${activeTab === id ? 'active' : ''}`}
            onClick={() => setActiveTab(id)}
          >
            <Icon size={16} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <div className="nav-status-group">
        <div className="status-pill">
          <span
            className={`status-dot ${status?.db_connected ? 'active' : 'error'}`}
          />
          <span>
            {status?.db_connected ? 'pgvector Connected' : 'Disconnected'}
          </span>
        </div>

        <button
          className="btn btn-secondary"
          style={{ padding: '0.4rem 0.65rem' }}
          onClick={onRefreshStatus}
          disabled={loadingStatus}
          title="Refresh status"
        >
          <RefreshCw size={14} className={loadingStatus ? 'spinner' : ''} />
        </button>
      </div>
    </header>
  );
}
