import React, { useState } from 'react';
import { BarChart3, Play, CheckCircle2, XCircle } from 'lucide-react';
import { evaluationApi } from '../../api/evaluationApi';

const SAMPLE_SIZES = [3, 5, 10, 15];

export default function BenchmarkTab() {
  const [sampleSize, setSampleSize] = useState(5);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleRun = async () => {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const data = await evaluationApi.runBenchmark({
        sample_size: Number(sampleSize),
        model: 'gpt-4o',
      });
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const rateCards = [
    {
      label: 'Correctness Rate',
      value: result?.rates?.correctness_rate,
      color: '#00ed64',
      bg: 'rgba(0, 237, 100, 0.08)',
      border: 'rgba(0, 237, 100, 0.25)',
    },
    {
      label: 'Relevance Rate',
      value: result?.rates?.relevance_rate,
      color: '#00e5ff',
      bg: 'rgba(0, 229, 255, 0.08)',
      border: 'rgba(0, 229, 255, 0.25)',
    },
    {
      label: 'Groundedness Rate',
      value: result?.rates?.groundedness_rate,
      color: '#c084fc',
      bg: 'rgba(168, 85, 247, 0.08)',
      border: 'rgba(168, 85, 247, 0.25)',
    },
    {
      label: 'Concision Rate',
      value: result?.rates?.concision_rate,
      color: '#f472b6',
      bg: 'rgba(236, 72, 153, 0.08)',
      border: 'rgba(236, 72, 153, 0.25)',
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="glass-card">
        <div className="card-title-row">
          <div className="card-title-group">
            <BarChart3 size={18} color="#a855f7" />
            <div>
              <h4 className="card-title">Run Benchmark Evaluation Experiment</h4>
              <p className="card-subtitle">
                Automated batch evaluation against the project benchmark dataset
              </p>
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            gap: '1.5rem',
            alignItems: 'center',
            marginTop: '1.25rem',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <label className="form-label">Test Case Sample Size:</label>
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '4px' }}>
              {SAMPLE_SIZES.map((size) => (
                <button
                  key={size}
                  className={`btn ${sampleSize === size ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ padding: '0.35rem 0.85rem', fontSize: '0.78rem' }}
                  onClick={() => setSampleSize(size)}
                  disabled={loading}
                >
                  {size} Questions
                </button>
              ))}
            </div>
          </div>

          <button
            className="btn btn-primary"
            onClick={handleRun}
            disabled={loading}
            style={{ marginLeft: 'auto', padding: '0.65rem 1.25rem' }}
          >
            {loading ? (
              <>
                <span className="spinner" />
                <span>Evaluating {sampleSize} Benchmark Questions...</span>
              </>
            ) : (
              <>
                <Play size={16} />
                <span>Execute Benchmark ({sampleSize} Cases)</span>
              </>
            )}
          </button>
        </div>
      </div>

      {result && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="glass-card">
            <div className="card-title-row">
              <h4 className="card-title">Benchmark Experiment Results</h4>
              <span className="badge badge-green">
                Average Score: {result.average_overall_score}%
              </span>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                gap: '1rem',
                marginTop: '1rem',
              }}
            >
              {rateCards.map((card) => (
                <div
                  key={card.label}
                  style={{
                    background: card.bg,
                    padding: '0.75rem',
                    borderRadius: '8px',
                    border: `1px solid ${card.border}`,
                  }}
                >
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                    {card.label}
                  </span>
                  <p
                    style={{
                      fontSize: '1.2rem',
                      fontWeight: 700,
                      color: card.color,
                      marginTop: '2px',
                    }}
                  >
                    {card.value}%
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card">
            <h4
              style={{ fontSize: '0.92rem', fontWeight: 600, marginBottom: '0.75rem' }}
            >
              Itemized Question Grades:
            </h4>
            <div style={{ overflowX: 'auto' }}>
              <table className="styled-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Question</th>
                    <th>Correctness</th>
                    <th>Relevance</th>
                    <th>Grounded</th>
                    <th>Concision</th>
                    <th>Score</th>
                  </tr>
                </thead>
                <tbody>
                  {result.items?.map((item, idx) => (
                    <tr key={idx}>
                      <td>{idx + 1}</td>
                      <td style={{ maxWidth: '300px', fontWeight: 500 }}>
                        {item.question}
                      </td>
                      {['correctness', 'relevance', 'groundedness', 'concision'].map(
                        (metric) => (
                          <td key={metric}>
                            {item[metric] ? (
                              <CheckCircle2 size={16} color="#00ed64" />
                            ) : (
                              <XCircle size={16} color="#ef4444" />
                            )}
                          </td>
                        )
                      )}
                      <td
                        style={{
                          fontWeight: 600,
                          color: item.overall_score >= 0.75 ? '#00ed64' : '#f59e0b',
                        }}
                      >
                        {(item.overall_score * 100).toFixed(0)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div
          style={{
            padding: '1rem',
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: '8px',
            color: '#fca5a5',
          }}
        >
          <strong>Benchmark Error:</strong> {error}
        </div>
      )}
    </div>
  );
}
