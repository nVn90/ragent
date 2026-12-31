import React from 'react';
import { BookOpen, Compass, Zap, FileQuestion } from 'lucide-react';

export default function ContextInspector({ activeInspection }) {
  return (
    <div className="context-panel">
      <div className="context-panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <BookOpen size={18} color="#00e5ff" />
          <div>
            <h4 style={{ fontSize: '0.92rem', fontWeight: 600 }}>
              Agentic Context Inspector
            </h4>
            <p style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>
              Decision details &amp; retrieved pgvector chunks
            </p>
          </div>
        </div>
        {activeInspection?.need_retrieval === true ? (
          <span className="badge badge-green">
            {activeInspection.retrieved_context?.length || 0} Chunks
          </span>
        ) : activeInspection?.need_retrieval === false ? (
          <span className="badge badge-purple">Bypassed</span>
        ) : (
          <span className="badge badge-cyan">Ready</span>
        )}
      </div>

      {activeInspection?.decision_reason && (
        <div
          style={{
            margin: '0.85rem 1rem 0 1rem',
            padding: '0.65rem 0.85rem',
            borderRadius: '6px',
            background: activeInspection.need_retrieval
              ? 'rgba(0, 237, 100, 0.08)'
              : 'rgba(168, 85, 247, 0.08)',
            border: `1px solid ${
              activeInspection.need_retrieval
                ? 'rgba(0, 237, 100, 0.25)'
                : 'rgba(168, 85, 247, 0.25)'
            }`,
            fontSize: '0.74rem',
          }}
        >
          <div
            style={{
              fontWeight: 600,
              color: activeInspection.need_retrieval ? '#00ed64' : '#c084fc',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              marginBottom: '3px',
            }}
          >
            {activeInspection.need_retrieval ? (
              <Compass size={13} />
            ) : (
              <Zap size={13} />
            )}
            <span>
              Route:{' '}
              {activeInspection.route_taken === 'rag_retrieval'
                ? 'RAG Retrieval Pipeline'
                : 'Direct LLM Generation Pipeline'}
            </span>
          </div>
          <div style={{ color: 'var(--text-muted)', lineHeight: 1.4 }}>
            <strong>Decision:</strong> {activeInspection.decision_reason}
          </div>
        </div>
      )}

      {activeInspection?.need_retrieval === false ? (
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            color: 'var(--text-dim)',
            padding: '1.5rem',
            gap: '0.85rem',
          }}
        >
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              background: 'rgba(168, 85, 247, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Zap size={24} color="#c084fc" />
          </div>
          <h5
            style={{ fontSize: '0.9rem', color: 'var(--text-main)', fontWeight: 600 }}
          >
            RAG Retrieval Bypassed
          </h5>
          <p style={{ fontSize: '0.78rem', lineHeight: 1.5, maxWidth: '280px' }}>
            The Agentic Router classified this query as general or conversational.
            Vector search on PostgreSQL (pgvector) was bypassed to save latency and avoid
            unnecessary database lookups.
          </p>
          {activeInspection.steps_taken && (
            <div
              style={{
                width: '100%',
                background: 'rgba(0, 0, 0, 0.3)',
                padding: '0.65rem 0.85rem',
                borderRadius: '6px',
                textAlign: 'left',
                fontSize: '0.72rem',
                fontFamily: 'var(--font-mono)',
              }}
            >
              <span style={{ color: 'var(--text-main)', fontWeight: 600 }}>
                Graph Traversal:
              </span>
              {activeInspection.steps_taken.map((step, idx) => (
                <div key={idx} style={{ marginTop: '2px', color: '#c084fc' }}>
                  → {step.split(':')[0]}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : activeInspection?.retrieved_context?.length > 0 ? (
        <div className="context-list">
          {activeInspection.retrieved_context.map((item, idx) => (
            <div key={idx} className="context-card">
              <div className="context-card-top">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 600,
                      color: 'var(--text-main)',
                      background: 'rgba(255,255,255,0.08)',
                      padding: '0.15rem 0.45rem',
                      borderRadius: '4px',
                    }}
                  >
                    #{idx + 1}
                  </span>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                    {item.metadata?.source || 'mongo.pdf'}
                    {item.metadata?.page !== undefined
                      ? ` (p. ${item.metadata.page})`
                      : ''}
                  </span>
                </div>
                {item.score !== undefined && (
                  <span className="score-badge">
                    Similarity: {(item.score * 100).toFixed(1)}%
                  </span>
                )}
              </div>

              <div className="context-card-body">{item.text}</div>
            </div>
          ))}
        </div>
      ) : (
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            color: 'var(--text-dim)',
            padding: '1.5rem',
            gap: '0.75rem',
          }}
        >
          <FileQuestion size={36} opacity={0.3} />
          <p style={{ fontSize: '0.85rem' }}>
            No context chunks to display. Ask a domain question to see the exact
            pgvector similarity chunks retrieved from PostgreSQL.
          </p>
        </div>
      )}
    </div>
  );
}
