import React, { useState, useEffect, useCallback } from 'react';
import {
  Layers,
  Trash2,
  RefreshCw,
  Search,
  ChevronLeft,
  ChevronRight,
  FileText,
  AlertTriangle,
} from 'lucide-react';
import { documentsApi } from '../../api/documentsApi';

export default function ChunksInspector({ onCollectionCleared }) {
  const [documents, setDocuments] = useState([]);
  const [total, setTotal] = useState(0);
  const [skip, setSkip] = useState(0);
  const [limit] = useState(10);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [clearing, setClearing] = useState(false);

  const fetchDocs = useCallback(
    async (currentSkip) => {
      setLoading(true);
      try {
        const data = await documentsApi.list(currentSkip, limit);
        setDocuments(data.items || []);
        setTotal(data.total || 0);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    },
    [limit]
  );

  useEffect(() => {
    fetchDocs(skip);
  }, [skip, fetchDocs]);

  const handleNext = () => {
    if (skip + limit < total) setSkip(skip + limit);
  };

  const handlePrev = () => {
    if (skip - limit >= 0) setSkip(skip - limit);
  };

  const handleClearCollection = async () => {
    setClearing(true);
    try {
      await documentsApi.clearAll();
      setShowClearConfirm(false);
      setSkip(0);
      await fetchDocs(0);
      if (onCollectionCleared) onCollectionCleared();
    } catch (err) {
      console.error(err);
    } finally {
      setClearing(false);
    }
  };

  const filteredDocs = documents.filter((doc) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      doc.text?.toLowerCase().includes(term) ||
      doc.metadata?.source?.toLowerCase().includes(term)
    );
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div className="glass-card">
        <div className="card-title-row">
          <div className="card-title-group">
            <Layers size={20} color="#00ed64" />
            <div>
              <h3 className="card-title">PostgreSQL pgvector Table Inspector</h3>
              <p className="card-subtitle">
                Inspect document chunks and metadata stored in{' '}
                <code style={{ color: 'white' }}>rag_documents</code>
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <button
              className="btn btn-secondary"
              onClick={() => fetchDocs(skip)}
              disabled={loading}
              title="Refresh list"
            >
              <RefreshCw size={14} className={loading ? 'spinner' : ''} />
              <span>Refresh</span>
            </button>

            <button
              className="btn btn-danger"
              onClick={() => setShowClearConfirm(true)}
              disabled={total === 0 || clearing}
            >
              <Trash2 size={14} />
              <span>Clear Table</span>
            </button>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            margin: '1rem 0',
          }}
        >
          <div style={{ position: 'relative', flex: 1, maxWidth: '400px' }}>
            <Search
              size={16}
              color="var(--text-dim)"
              style={{ position: 'absolute', left: '10px', top: '10px' }}
            />
            <input
              type="text"
              className="form-input"
              style={{ width: '100%', paddingLeft: '2.2rem' }}
              placeholder="Filter current view by keyword..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              fontSize: '0.85rem',
              color: 'var(--text-muted)',
            }}
          >
            <span>
              Showing {total === 0 ? 0 : skip + 1} - {Math.min(skip + limit, total)} of{' '}
              {total} chunks
            </span>
            <div style={{ display: 'flex', gap: '0.25rem' }}>
              <button
                className="btn btn-secondary"
                style={{ padding: '0.35rem 0.6rem' }}
                onClick={handlePrev}
                disabled={skip === 0 || loading}
              >
                <ChevronLeft size={16} />
              </button>
              <button
                className="btn btn-secondary"
                style={{ padding: '0.35rem 0.6rem' }}
                onClick={handleNext}
                disabled={skip + limit >= total || loading}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>

        <div
          style={{
            overflowX: 'auto',
            borderRadius: '8px',
            border: '1px solid var(--bg-card-border)',
          }}
        >
          <table className="styled-table">
            <thead>
              <tr>
                <th style={{ width: '80px' }}>Chunk #</th>
                <th style={{ width: '180px' }}>Source / Page</th>
                <th>Chunk Content Preview</th>
                <th style={{ width: '100px', textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredDocs.length === 0 ? (
                <tr>
                  <td
                    colSpan="4"
                    style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-dim)' }}
                  >
                    {loading
                      ? 'Fetching documents from PostgreSQL...'
                      : 'No document chunks found.'}
                  </td>
                </tr>
              ) : (
                filteredDocs.map((doc, idx) => (
                  <tr key={doc.id || idx}>
                    <td>
                      <span className="badge" style={{ fontFamily: 'var(--font-mono)' }}>
                        #{doc.metadata?.chunk_id ?? skip + idx}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                        <FileText size={14} color="var(--accent-cyan)" />
                        <span style={{ fontSize: '0.82rem', fontWeight: 500 }}>
                          {doc.metadata?.source || 'mongo.pdf'}
                        </span>
                      </div>
                      {doc.metadata?.page !== undefined && (
                        <div
                          style={{
                            fontSize: '0.7rem',
                            color: 'var(--text-dim)',
                            marginLeft: '1.25rem',
                          }}
                        >
                          Page {doc.metadata.page}
                        </div>
                      )}
                    </td>
                    <td>
                      <p
                        style={{
                          fontSize: '0.82rem',
                          lineHeight: 1.45,
                          color: 'var(--text-main)',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {doc.text}
                      </p>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        className="btn btn-secondary"
                        style={{ padding: '0.3rem 0.65rem', fontSize: '0.75rem' }}
                        onClick={() => setSelectedDoc(doc)}
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedDoc && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.75)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1.5rem',
          }}
        >
          <div
            className="glass-card"
            style={{
              maxWidth: '650px',
              width: '100%',
              maxHeight: '85vh',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div className="card-title-row">
              <div className="card-title-group">
                <FileText size={20} color="#00ed64" />
                <h3 className="card-title">Chunk Inspector</h3>
              </div>
              <button
                className="btn btn-secondary"
                style={{ padding: '0.2rem 0.5rem' }}
                onClick={() => setSelectedDoc(null)}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem' }}>
              <span className="badge badge-green">
                Source: {selectedDoc.metadata?.source || 'mongo.pdf'}
              </span>
              {selectedDoc.metadata?.page !== undefined && (
                <span className="badge badge-cyan">
                  Page: {selectedDoc.metadata.page}
                </span>
              )}
              <span className="badge">ID: {selectedDoc.id}</span>
            </div>

            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                background: '#090e17',
                padding: '1rem',
                borderRadius: '8px',
                border: '1px solid var(--bg-card-border)',
                fontSize: '0.88rem',
                lineHeight: 1.6,
                color: '#e2e8f0',
                whiteSpace: 'pre-wrap',
              }}
            >
              {selectedDoc.text}
            </div>

            <div style={{ marginTop: '1.25rem', textAlign: 'right' }}>
              <button className="btn btn-secondary" onClick={() => setSelectedDoc(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {showClearConfirm && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1.5rem',
          }}
        >
          <div className="glass-card" style={{ maxWidth: '450px', width: '100%' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                marginBottom: '1rem',
                color: '#fca5a5',
              }}
            >
              <AlertTriangle size={24} color="#ef4444" />
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>
                Clear pgvector Table?
              </h3>
            </div>
            <p
              style={{
                fontSize: '0.88rem',
                color: 'var(--text-muted)',
                lineHeight: 1.5,
                marginBottom: '1.5rem',
              }}
            >
              This will truncate all {total} documents from{' '}
              <code style={{ color: 'white' }}>rag_documents</code> in PostgreSQL. You can
              re-ingest documents at any time.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                className="btn btn-secondary"
                onClick={() => setShowClearConfirm(false)}
                disabled={clearing}
              >
                Cancel
              </button>
              <button
                className="btn btn-danger"
                onClick={handleClearCollection}
                disabled={clearing}
              >
                {clearing ? 'Clearing...' : 'Yes, Delete All'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
