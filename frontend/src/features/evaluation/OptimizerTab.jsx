import React, { useState } from 'react';
import { Sparkles, CheckCircle2, Zap } from 'lucide-react';
import { evaluationApi } from '../../api/evaluationApi';

export default function OptimizerTab({ question, setQuestion, groundTruth, setGroundTruth }) {
  const [model, setModel] = useState('gpt-4o');
  const [limit, setLimit] = useState(5);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleRun = async () => {
    if (!question.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const data = await evaluationApi.optimizeAnswer({
        question: question.trim(),
        ground_truth: groundTruth.trim() || null,
        limit: Number(limit),
        model,
      });
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const bestScore = result ? (result.best_score ?? result.final_score) * 100 : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="glass-card">
        <div className="card-title-row">
          <div className="card-title-group">
            <Sparkles size={18} color="#00ed64" />
            <div>
              <h4 className="card-title">Evaluator-Optimizer: Self-Correction Loop</h4>
              <p className="card-subtitle">
                Generates draft, audits against all evaluators, reflects on critiques, and
                synthesizes the optimal precise answer
              </p>
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
            marginTop: '1rem',
          }}
        >
          <div>
            <label className="form-label">Question to Answer &amp; Optimize:</label>
            <input
              type="text"
              className="chat-input"
              style={{ width: '100%' }}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g. What is Retrieval-Augmented Generation (RAG)?"
            />
          </div>

          <div>
            <label className="form-label">
              Expected Reference Ground Truth{' '}
              <span style={{ color: 'var(--text-dim)' }}>
                (Optional, for accuracy evaluation):
              </span>
            </label>
            <textarea
              className="chat-input"
              rows={2}
              style={{ width: '100%', resize: 'vertical' }}
              value={groundTruth}
              onChange={(e) => setGroundTruth(e.target.value)}
              placeholder="Expected answer or standard benchmark statement..."
            />
          </div>

          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>Model:</span>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                style={{
                  background: 'rgba(7, 12, 20, 0.8)',
                  color: 'var(--text-main)',
                  border: '1px solid var(--bg-card-border)',
                  borderRadius: '4px',
                  padding: '0.35rem 0.65rem',
                  fontSize: '0.78rem',
                }}
              >
                <option value="gpt-4o">gpt-4o</option>
                <option value="gpt-4o-mini">gpt-4o-mini</option>
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>Top K:</span>
              <select
                value={limit}
                onChange={(e) => setLimit(Number(e.target.value))}
                style={{
                  background: 'rgba(7, 12, 20, 0.8)',
                  color: 'var(--text-main)',
                  border: '1px solid var(--bg-card-border)',
                  borderRadius: '4px',
                  padding: '0.35rem 0.65rem',
                  fontSize: '0.78rem',
                }}
              >
                <option value={3}>3</option>
                <option value={5}>5</option>
                <option value={8}>8</option>
              </select>
            </div>

            <button
              className="btn btn-primary"
              onClick={handleRun}
              disabled={loading || !question.trim()}
              style={{ marginLeft: 'auto', padding: '0.65rem 1.25rem' }}
            >
              {loading ? (
                <>
                  <span className="spinner" />
                  <span>Running Evaluator-Optimizer Loop...</span>
                </>
              ) : (
                <>
                  <Zap size={16} />
                  <span>Synthesize &amp; Optimize Best Answer</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {result && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="glass-card">
            <div className="card-title-row">
              <div className="card-title-group">
                <CheckCircle2 size={18} color="#00ed64" />
                <h4 className="card-title">
                  {result.is_refined
                    ? 'Answer Refined & Optimized!'
                    : 'Answer Validated High-Quality'}
                </h4>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <span className="badge badge-green">
                  Best Quality Score: {bestScore.toFixed(1)}%
                </span>
                {result.score_improvement > 0 && (
                  <span className="badge badge-cyan">
                    +{(result.score_improvement * 100).toFixed(1)}% Improvement
                  </span>
                )}
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: result.is_refined ? '1fr 1fr' : '1fr',
                gap: '1.25rem',
                marginTop: '1rem',
              }}
            >
              {result.is_refined && (
                <div
                  style={{
                    background: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid var(--bg-card-border)',
                    borderRadius: '8px',
                    padding: '1rem',
                  }}
                >
                  <span
                    style={{ fontSize: '0.72rem', color: 'var(--text-dim)', fontWeight: 600 }}
                  >
                    Initial Draft (Score: {(result.initial_score * 100).toFixed(1)}%)
                  </span>
                  <p
                    style={{
                      fontSize: '0.86rem',
                      color: 'var(--text-muted)',
                      marginTop: '0.5rem',
                      lineHeight: 1.5,
                    }}
                  >
                    {result.initial_answer}
                  </p>
                  {result.refinement_reasons && (
                    <div
                      style={{ marginTop: '0.75rem', fontSize: '0.72rem', color: '#fca5a5' }}
                    >
                      <strong>Critiques:</strong>
                      <ul style={{ margin: '4px 0 0 16px' }}>
                        {result.refinement_reasons.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              <div
                style={{
                  background: 'rgba(0, 237, 100, 0.04)',
                  border: '1px solid rgba(0, 237, 100, 0.35)',
                  borderRadius: '8px',
                  padding: '1rem',
                }}
              >
                <span
                  style={{
                    fontSize: '0.72rem',
                    color: '#00ed64',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <Sparkles size={12} /> Final Optimized &amp; Precise Answer
                </span>
                <p
                  style={{
                    fontSize: '0.92rem',
                    color: '#ffffff',
                    marginTop: '0.5rem',
                    lineHeight: 1.55,
                    fontWeight: 500,
                  }}
                >
                  {result.final_answer}
                </p>
              </div>
            </div>
          </div>

          <div className="glass-card">
            <h4
              style={{ fontSize: '0.92rem', fontWeight: 600, marginBottom: '0.85rem' }}
            >
              Evaluation Verification Metrics Breakdown:
            </h4>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '1rem',
              }}
            >
              {Object.entries(
                (result.final_evaluation || result.evaluation)?.metrics || {}
              ).map(([key, metric]) => (
                <div
                  key={key}
                  style={{
                    background: 'rgba(10, 16, 28, 0.7)',
                    border: `1px solid ${
                      metric.passed
                        ? 'rgba(0, 237, 100, 0.25)'
                        : 'rgba(239, 68, 68, 0.25)'
                    }`,
                    borderRadius: '8px',
                    padding: '0.85rem',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: '4px',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        textTransform: 'capitalize',
                      }}
                    >
                      {key.replace('_', ' ')}
                    </span>
                    <span
                      className={`badge ${metric.passed ? 'badge-green' : 'badge-danger'}`}
                      style={{ fontSize: '0.68rem' }}
                    >
                      {metric.passed ? 'PASSED' : 'DEFICIT'} (
                      {(metric.score * 100).toFixed(0)}%)
                    </span>
                  </div>
                  <p
                    style={{
                      fontSize: '0.74rem',
                      color: 'var(--text-dim)',
                      lineHeight: 1.4,
                    }}
                  >
                    {metric.explanation}
                  </p>
                </div>
              ))}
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
          <strong>Optimization Error:</strong> {error}
        </div>
      )}
    </div>
  );
}
