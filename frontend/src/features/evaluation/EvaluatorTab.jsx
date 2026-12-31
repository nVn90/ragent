import React, { useState } from 'react';
import { Target, Play, FileCheck2 } from 'lucide-react';
import { evaluationApi } from '../../api/evaluationApi';

export default function EvaluatorTab({ question, setQuestion, groundTruth, setGroundTruth }) {
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleRun = async () => {
    if (!question.trim() || !answer.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const data = await evaluationApi.evaluateQuery({
        question: question.trim(),
        answer: answer.trim(),
        ground_truth: groundTruth.trim() || null,
        model: 'gpt-4o-mini',
      });
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="glass-card">
        <div className="card-title-row">
          <div className="card-title-group">
            <Target size={18} color="#00e5ff" />
            <div>
              <h4 className="card-title">Direct Answer Evaluator</h4>
              <p className="card-subtitle">
                Supply any custom question and answer pair to run the 5-metric
                LLM-as-a-judge evaluation suite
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
            <label className="form-label">Question:</label>
            <input
              type="text"
              className="chat-input"
              style={{ width: '100%' }}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
            />
          </div>

          <div>
            <label className="form-label">Candidate Answer to Grade:</label>
            <textarea
              className="chat-input"
              rows={3}
              style={{ width: '100%', resize: 'vertical' }}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Paste candidate chatbot answer to evaluate..."
            />
          </div>

          <div>
            <label className="form-label">
              Reference Ground Truth Answer{' '}
              <span style={{ color: 'var(--text-dim)' }}>(Optional):</span>
            </label>
            <textarea
              className="chat-input"
              rows={2}
              style={{ width: '100%', resize: 'vertical' }}
              value={groundTruth}
              onChange={(e) => setGroundTruth(e.target.value)}
            />
          </div>

          <button
            className="btn btn-primary"
            onClick={handleRun}
            disabled={loading || !question.trim() || !answer.trim()}
            style={{ width: 'fit-content', padding: '0.65rem 1.25rem' }}
          >
            {loading ? (
              <>
                <span className="spinner" />
                <span>Grading with LLM Judge...</span>
              </>
            ) : (
              <>
                <Play size={16} />
                <span>Evaluate Candidate Answer</span>
              </>
            )}
          </button>
        </div>
      </div>

      {result && (
        <div className="glass-card">
          <div className="card-title-row">
            <div className="card-title-group">
              <FileCheck2 size={18} color="#00ed64" />
              <h4 className="card-title">Evaluation Scorecard</h4>
            </div>
            <span
              className={`badge ${result.is_high_quality ? 'badge-green' : 'badge-amber'}`}
            >
              Overall Quality: {(result.overall_score * 100).toFixed(1)}%
            </span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '1rem',
              marginTop: '1.25rem',
            }}
          >
            {Object.entries(result.metrics || {}).map(([key, metric]) => (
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
                    {metric.passed ? 'PASSED' : 'FAILED'} (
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
          <strong>Evaluation Error:</strong> {error}
        </div>
      )}
    </div>
  );
}
