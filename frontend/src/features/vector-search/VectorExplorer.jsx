import React, { useState } from 'react';
import { Search, Code2, Sparkles } from 'lucide-react';
import { ragApi } from '../../api/ragApi';

export default function VectorExplorer() {
  const [query, setQuery] = useState('vector similarity search');
  const [limit, setLimit] = useState(5);
  const [candidates, setCandidates] = useState(100);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);

  const handleSearch = async (e) => {
    if (e) e.preventDefault();
    if (!query.trim() || loading) return;

    setLoading(true);
    setError(null);

    try {
      const data = await ragApi.vectorSearch({
        query: query.trim(),
        limit: Number(limit),
        num_candidates: Number(candidates),
      });
      setResults(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const sampleSqlCode = `SET LOCAL hnsw.ef_search = ${candidates};

SELECT
  text,
  metadata,
  1 - (
    (embedding::halfvec(3072))
    <=> ($1::vector(3072)::halfvec(3072))
  ) AS score
FROM rag_documents
ORDER BY
  (embedding::halfvec(3072))
  <=> ($1::vector(3072)::halfvec(3072))
LIMIT ${limit};`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div className="glass-card">
        <div className="card-title-row">
          <div className="card-title-group">
            <Search size={20} color="#00ed64" />
            <div>
              <h3 className="card-title">PostgreSQL pgvector Search Explorer</h3>
              <p className="card-subtitle">
                Test raw vector embedding cosine similarity queries against PostgreSQL (pgvector)
              </p>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSearch}
          style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}
        >
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <input
              type="text"
              className="form-input"
              style={{ flex: 1, padding: '0.8rem 1rem', fontSize: '0.95rem' }}
              placeholder="Enter search query (e.g. AI Technology, Vector Search, Enterprise...)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading || !query.trim()}
              style={{ padding: '0.8rem 1.5rem', whiteSpace: 'nowrap' }}
            >
              {loading ? (
                <>
                  <span className="spinner" />
                  <span>Searching...</span>
                </>
              ) : (
                <>
                  <Search size={16} />
                  <span>Run Vector Search</span>
                </>
              )}
            </button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '1rem',
              paddingTop: '0.75rem',
              borderTop: '1px solid var(--bg-card-border)',
            }}
          >
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">
                Top K Results (Limit):{' '}
                <strong style={{ color: 'var(--mongo-green)' }}>{limit}</strong>
              </label>
              <input
                type="range"
                min="1"
                max="15"
                value={limit}
                onChange={(e) => setLimit(e.target.value)}
                style={{ accentColor: 'var(--mongo-green)' }}
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">
                HNSW ef_search:{' '}
                <strong style={{ color: 'var(--accent-cyan)' }}>{candidates}</strong>
              </label>
              <input
                type="range"
                min="20"
                max="1000"
                step="20"
                value={candidates}
                onChange={(e) => setCandidates(e.target.value)}
                style={{ accentColor: 'var(--accent-cyan)' }}
              />
            </div>
          </div>
        </form>

        {error && (
          <div
            style={{
              marginTop: '1rem',
              padding: '0.75rem 1rem',
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              borderRadius: '6px',
              color: '#fca5a5',
              fontSize: '0.85rem',
            }}
          >
            ⚠️ {error}
          </div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '1.5rem' }}>
        <div className="glass-card">
          <div className="card-title-row">
            <div className="card-title-group">
              <Sparkles size={18} color="#00e5ff" />
              <h4 className="card-title">Retrieved Documents</h4>
            </div>
            {results && (
              <span className="badge badge-green">
                {results.results?.length} matches returned
              </span>
            )}
          </div>

          {!results && !loading && (
            <div
              style={{
                padding: '3rem 1rem',
                textAlign: 'center',
                color: 'var(--text-dim)',
                fontSize: '0.9rem',
              }}
            >
              Click &quot;Run Vector Search&quot; to execute a live cosine query on PostgreSQL (pgvector).
            </div>
          )}

          {loading && (
            <div
              style={{
                padding: '3rem 1rem',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.75rem',
                color: 'var(--text-muted)',
              }}
            >
              <span className="spinner" style={{ width: '24px', height: '24px' }} />
              <span>
                Calculating OpenAI embedding &amp; running pgvector cosine search...
              </span>
            </div>
          )}

          {results?.results && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {results.results.map((item, idx) => {
                const scorePct = item.score ? (item.score * 100).toFixed(1) : 0;
                return (
                  <div
                    key={idx}
                    style={{
                      background: 'rgba(10, 16, 28, 0.6)',
                      border: '1px solid var(--bg-card-border)',
                      borderRadius: '10px',
                      padding: '1rem',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: '0.65rem',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span
                          style={{
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            background: 'rgba(255,255,255,0.06)',
                            padding: '0.2rem 0.5rem',
                            borderRadius: '4px',
                          }}
                        >
                          Rank #{idx + 1}
                        </span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                          {item.metadata?.source || 'mongo.pdf'}
                          {item.metadata?.page !== undefined
                            ? ` (page ${item.metadata.page})`
                            : ''}
                        </span>
                      </div>

                      {item.score !== undefined && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <div
                            style={{
                              width: '70px',
                              height: '6px',
                              background: 'rgba(255,255,255,0.1)',
                              borderRadius: '3px',
                              overflow: 'hidden',
                            }}
                          >
                            <div
                              style={{
                                width: `${Math.min(scorePct, 100)}%`,
                                height: '100%',
                                background: 'var(--mongo-green)',
                              }}
                            />
                          </div>
                          <span className="score-badge">{scorePct}% match</span>
                        </div>
                      )}
                    </div>

                    <div
                      style={{
                        fontSize: '0.86rem',
                        lineHeight: 1.5,
                        color: '#e2e8f0',
                        background: 'rgba(0, 0, 0, 0.25)',
                        padding: '0.75rem 0.85rem',
                        borderRadius: '6px',
                        borderLeft: '3px solid var(--mongo-green)',
                      }}
                    >
                      {item.text}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column' }}>
          <div className="card-title-row">
            <div className="card-title-group">
              <Code2 size={18} color="#a855f7" />
              <div>
                <h4 className="card-title">pgvector SQL Query</h4>
                <p className="card-subtitle">Exact query executed under the hood</p>
              </div>
            </div>
          </div>

          <p
            style={{
              fontSize: '0.8rem',
              color: 'var(--text-muted)',
              marginBottom: '0.75rem',
            }}
          >
            PostgreSQL executes an HNSW cosine similarity scan using a halfvec(3072)
            expression index (supporting &gt;2000 dimensions while storing exact float32
            vectors):
          </p>

          <pre className="code-box" style={{ flex: 1 }}>
            {sampleSqlCode}
          </pre>

          <div
            style={{
              marginTop: '1rem',
              padding: '0.85rem',
              background: 'rgba(0, 237, 100, 0.05)',
              border: '1px solid rgba(0, 237, 100, 0.2)',
              borderRadius: '8px',
              fontSize: '0.78rem',
              color: 'var(--text-muted)',
              lineHeight: 1.45,
            }}
          >
            <strong style={{ color: 'var(--mongo-green)' }}>💡 How it works:</strong>{' '}
            The query is embedded via OpenAI{' '}
            <code style={{ color: 'white' }}>text-embedding-3-large</code>, and pgvector
            evaluates cosine distance (<code style={{ color: 'white' }}>&lt;=&gt;</code>)
            directly inside PostgreSQL on your VPS.
          </div>
        </div>
      </div>
    </div>
  );
}
