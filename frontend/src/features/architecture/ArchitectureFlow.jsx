import React, { useState } from 'react';
import {
  Database,
  Sparkles,
  ShieldCheck,
  Compass,
  Zap,
  GitBranch,
} from 'lucide-react';
import { ragApi } from '../../api/ragApi';

export default function ArchitectureFlow({ status, onRefreshStatus }) {
  const [creatingIndex, setCreatingIndex] = useState(false);
  const [indexMessage, setIndexMessage] = useState(null);

  const handleEnsureIndex = async () => {
    setCreatingIndex(true);
    setIndexMessage(null);
    try {
      const data = await ragApi.createIndex();
      setIndexMessage(`Index status: ${data.status || 'OK'}`);
      if (onRefreshStatus) onRefreshStatus();
    } catch (err) {
      setIndexMessage(`Error: ${err.message}`);
    } finally {
      setCreatingIndex(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div className="glass-card">
        <div className="card-title-row">
          <div className="card-title-group">
            <GitBranch size={20} color="#00ed64" />
            <div>
              <h3 className="card-title">
                Agentic RAG Architecture (LangGraph StateGraph)
              </h3>
              <p className="card-subtitle">
                Conditional routing engine: RAG retrieval only when needed, direct
                generation otherwise
              </p>
            </div>
          </div>
          <span className="badge badge-green">LangGraph StateGraph</span>
        </div>

        <div
          style={{
            background: 'rgba(5, 9, 16, 0.85)',
            borderRadius: '12px',
            padding: '2rem 1.5rem',
            border: '1px solid var(--bg-card-border)',
            marginTop: '1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.5rem',
            alignItems: 'center',
          }}
        >
          <div
            style={{
              background: 'rgba(59, 130, 246, 0.15)',
              border: '1px solid rgba(59, 130, 246, 0.4)',
              borderRadius: '8px',
              padding: '0.65rem 1.25rem',
              color: '#93c5fd',
              fontSize: '0.85rem',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <span>User Query</span>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
              [Initial State]
            </span>
          </div>

          <div style={{ color: 'var(--text-dim)', fontSize: '0.9rem' }}>↓</div>

          <div
            style={{
              background:
                'linear-gradient(135deg, rgba(0, 229, 255, 0.15), rgba(0, 237, 100, 0.15))',
              border: '1px solid var(--accent-cyan)',
              borderRadius: '10px',
              padding: '0.85rem 1.5rem',
              textAlign: 'center',
              maxWidth: '380px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.45rem',
                color: '#00e5ff',
                fontWeight: 700,
                fontSize: '0.92rem',
              }}
            >
              <Compass size={16} />
              <span>Node: decide_retrieval</span>
            </div>
            <p
              style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}
            >
              Evaluates query intent: checks greetings, casual chit-chat, and technical
              domain dependencies.
            </p>
          </div>

          <div
            style={{ color: 'var(--text-dim)', fontSize: '0.85rem', fontStyle: 'italic' }}
          >
            conditional edge: <strong>should_retrieve(state)</strong>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '2rem',
              width: '100%',
              maxWidth: '750px',
            }}
          >
            <div
              style={{
                background: 'rgba(0, 237, 100, 0.05)',
                border: '1px solid rgba(0, 237, 100, 0.3)',
                borderRadius: '10px',
                padding: '1.25rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.85rem',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span className="agentic-badge rag">need_retrieval == True</span>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>
                  Domain Query
                </span>
              </div>

              <div
                style={{
                  background: 'rgba(0, 0, 0, 0.3)',
                  padding: '0.65rem',
                  borderRadius: '6px',
                  border: '1px solid rgba(0, 237, 100, 0.2)',
                }}
              >
                <div
                  style={{
                    fontWeight: 600,
                    color: '#00ed64',
                    fontSize: '0.82rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <Database size={13} />
                  <span>Node: retrieve_documents</span>
                </div>
                <p
                  style={{ fontSize: '0.72rem', color: 'var(--text-dim)', marginTop: '2px' }}
                >
                  Executes PostgreSQL{' '}
                  <code style={{ color: 'white' }}>pgvector</code> cosine similarity to fetch top-k chunks.
                </p>
              </div>

              <div style={{ textAlign: 'center', color: 'var(--text-dim)', fontSize: '0.8rem' }}>
                ↓
              </div>

              <div
                style={{
                  background: 'rgba(0, 0, 0, 0.3)',
                  padding: '0.65rem',
                  borderRadius: '6px',
                  border: '1px solid rgba(0, 237, 100, 0.2)',
                }}
              >
                <div
                  style={{
                    fontWeight: 600,
                    color: '#00ed64',
                    fontSize: '0.82rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <Sparkles size={13} />
                  <span>Node: generate_answer</span>
                </div>
                <p
                  style={{ fontSize: '0.72rem', color: 'var(--text-dim)', marginTop: '2px' }}
                >
                  Augments prompt with retrieved document context and invokes OpenAI LLM.
                </p>
              </div>
            </div>

            <div
              style={{
                background: 'rgba(168, 85, 247, 0.05)',
                border: '1px solid rgba(168, 85, 247, 0.3)',
                borderRadius: '10px',
                padding: '1.25rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.85rem',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span className="agentic-badge direct">need_retrieval == False</span>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>
                  Direct Generation
                </span>
              </div>

              <div
                style={{
                  background: 'rgba(0, 0, 0, 0.3)',
                  padding: '0.65rem',
                  borderRadius: '6px',
                  border: '1px dashed rgba(168, 85, 247, 0.4)',
                  textAlign: 'center',
                  color: 'var(--text-dim)',
                  fontSize: '0.75rem',
                  fontStyle: 'italic',
                }}
              >
                ⚡ Vector Retrieval Bypassed (Zero Database Overhead)
              </div>

              <div style={{ textAlign: 'center', color: 'var(--text-dim)', fontSize: '0.8rem' }}>
                ↓
              </div>

              <div
                style={{
                  background: 'rgba(0, 0, 0, 0.3)',
                  padding: '0.65rem',
                  borderRadius: '6px',
                  border: '1px solid rgba(168, 85, 247, 0.2)',
                }}
              >
                <div
                  style={{
                    fontWeight: 600,
                    color: '#c084fc',
                    fontSize: '0.82rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <Zap size={13} />
                  <span>Node: generate_answer</span>
                </div>
                <p
                  style={{ fontSize: '0.72rem', color: 'var(--text-dim)', marginTop: '2px' }}
                >
                  Direct prompt without document context: fast, conversational response via
                  OpenAI LLM.
                </p>
              </div>
            </div>
          </div>

          <div style={{ color: 'var(--text-dim)', fontSize: '0.9rem' }}>↓</div>

          <div
            style={{
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              borderRadius: '8px',
              padding: '0.45rem 1.25rem',
              color: 'var(--text-main)',
              fontSize: '0.8rem',
              fontWeight: 600,
            }}
          >
            END (State Return: answer, route, steps, context)
          </div>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '1.25rem',
        }}
      >
        <div className="glass-card">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              marginBottom: '0.85rem',
            }}
          >
            <span
              style={{
                width: '26px',
                height: '26px',
                borderRadius: '50%',
                background: 'rgba(0, 237, 100, 0.15)',
                color: 'var(--mongo-green)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: '0.8rem',
              }}
            >
              1
            </span>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 600 }}>Data Ingestion</h4>
          </div>
          <p
            style={{
              fontSize: '0.82rem',
              color: 'var(--text-muted)',
              lineHeight: 1.5,
              marginBottom: '0.75rem',
            }}
          >
            Loads source documents (e.g.{' '}
            <code style={{ color: 'white' }}>mongo.pdf</code>), parses pages, and splits
            text into chunks using RecursiveCharacterTextSplitter.
          </p>
          <div
            style={{
              background: 'rgba(0,0,0,0.3)',
              padding: '0.65rem 0.85rem',
              borderRadius: '6px',
              fontSize: '0.75rem',
              color: 'var(--text-dim)',
              fontFamily: 'var(--font-mono)',
            }}
          >
            Model: text-embedding-3-large
            <br />
            Dimensions: 3072
            <br />
            Storage: PostgreSQL (pgvector)
          </div>
        </div>

        <div className="glass-card">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              marginBottom: '0.85rem',
            }}
          >
            <span
              style={{
                width: '26px',
                height: '26px',
                borderRadius: '50%',
                background: 'rgba(0, 229, 255, 0.15)',
                color: 'var(--accent-cyan)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: '0.8rem',
              }}
            >
              2
            </span>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 600 }}>pgvector Search</h4>
          </div>
          <p
            style={{
              fontSize: '0.82rem',
              color: 'var(--text-muted)',
              lineHeight: 1.5,
              marginBottom: '0.75rem',
            }}
          >
            Embeds query into 3072 dims and runs cosine distance (<code style={{ color: 'white' }}>&lt;=&gt;</code>) using a halfvec HNSW index directly inside PostgreSQL.
          </p>
          <div
            style={{
              background: 'rgba(0,0,0,0.3)',
              padding: '0.65rem 0.85rem',
              borderRadius: '6px',
              fontSize: '0.75rem',
              color: 'var(--text-dim)',
              fontFamily: 'var(--font-mono)',
            }}
          >
            Index: HNSW (halfvec cosine)
            <br />
            Similarity: Cosine
            <br />
            Conditional: Only when needed
          </div>
        </div>

        <div className="glass-card">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              marginBottom: '0.85rem',
            }}
          >
            <span
              style={{
                width: '26px',
                height: '26px',
                borderRadius: '50%',
                background: 'rgba(168, 85, 247, 0.15)',
                color: 'var(--accent-purple)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: '0.8rem',
              }}
            >
              3
            </span>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 600 }}>Adaptive Generation</h4>
          </div>
          <p
            style={{
              fontSize: '0.82rem',
              color: 'var(--text-muted)',
              lineHeight: 1.5,
              marginBottom: '0.75rem',
            }}
          >
            Synthesizes answers using either RAG context prompt or direct question prompt
            based on the LangGraph route.
          </p>
          <div
            style={{
              background: 'rgba(0,0,0,0.3)',
              padding: '0.65rem 0.85rem',
              borderRadius: '6px',
              fontSize: '0.75rem',
              color: 'var(--text-dim)',
              fontFamily: 'var(--font-mono)',
            }}
          >
            Model: gpt-4o / gpt-4o-mini
            <br />
            Framework: LangGraph
            <br />
            Engine: Native StateGraph Router
          </div>
        </div>
      </div>

      <div className="glass-card">
        <div className="card-title-row">
          <div className="card-title-group">
            <Database size={18} color="#00ed64" />
            <h4 className="card-title">PostgreSQL pgvector Index Diagnostics</h4>
          </div>
          <button
            className="btn btn-secondary"
            onClick={handleEnsureIndex}
            disabled={creatingIndex}
          >
            {creatingIndex ? <span className="spinner" /> : <ShieldCheck size={16} />}
            <span>Verify / Ensure Search Index</span>
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '1rem',
            marginTop: '1rem',
          }}
        >
          <div
            style={{
              background: 'rgba(10, 16, 28, 0.6)',
              padding: '0.85rem',
              borderRadius: '8px',
              border: '1px solid var(--bg-card-border)',
            }}
          >
            <span
              style={{
                fontSize: '0.72rem',
                color: 'var(--text-dim)',
                textTransform: 'uppercase',
              }}
            >
              Database Target
            </span>
            <p
              style={{
                fontSize: '0.92rem',
                fontWeight: 600,
                marginTop: '4px',
                color: 'var(--text-main)',
              }}
            >
              {status?.database || 'rag'}
            </p>
          </div>

          <div
            style={{
              background: 'rgba(10, 16, 28, 0.6)',
              padding: '0.85rem',
              borderRadius: '8px',
              border: '1px solid var(--bg-card-border)',
            }}
          >
            <span
              style={{
                fontSize: '0.72rem',
                color: 'var(--text-dim)',
                textTransform: 'uppercase',
              }}
            >
              Table
            </span>
            <p
              style={{
                fontSize: '0.92rem',
                fontWeight: 600,
                marginTop: '4px',
                color: 'var(--text-main)',
              }}
            >
              {status?.table || status?.collection || 'rag_documents'}
            </p>
          </div>

          <div
            style={{
              background: 'rgba(10, 16, 28, 0.6)',
              padding: '0.85rem',
              borderRadius: '8px',
              border: '1px solid var(--bg-card-border)',
            }}
          >
            <span
              style={{
                fontSize: '0.72rem',
                color: 'var(--text-dim)',
                textTransform: 'uppercase',
              }}
            >
              Vector Index Name
            </span>
            <p
              style={{
                fontSize: '0.82rem',
                fontWeight: 600,
                marginTop: '4px',
                color: 'var(--mongo-green)',
                wordBreak: 'break-all',
              }}
            >
              {status?.index_name || 'rag_documents_embedding_hnsw_idx'}
            </p>
          </div>

          <div
            style={{
              background: 'rgba(10, 16, 28, 0.6)',
              padding: '0.85rem',
              borderRadius: '8px',
              border: '1px solid var(--bg-card-border)',
            }}
          >
            <span
              style={{
                fontSize: '0.72rem',
                color: 'var(--text-dim)',
                textTransform: 'uppercase',
              }}
            >
              Index Queryable
            </span>
            <p
              style={{
                fontSize: '0.92rem',
                fontWeight: 600,
                marginTop: '4px',
                color: status?.index_ready
                  ? 'var(--mongo-green)'
                  : 'var(--accent-amber)',
              }}
            >
              {status?.index_ready
                ? 'YES (Ready)'
                : status?.index_status || 'UNKNOWN'}
            </p>
          </div>
        </div>

        {indexMessage && (
          <div
            style={{
              marginTop: '1rem',
              padding: '0.65rem 0.85rem',
              background: 'rgba(0, 237, 100, 0.1)',
              border: '1px solid rgba(0, 237, 100, 0.3)',
              borderRadius: '6px',
              fontSize: '0.8rem',
              color: 'var(--mongo-green)',
            }}
          >
            ✓ {indexMessage}
          </div>
        )}
      </div>
    </div>
  );
}
