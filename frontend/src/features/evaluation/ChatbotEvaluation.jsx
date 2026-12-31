import React, { useState } from 'react';
import { Award, Sparkles, Target, BarChart3, Layers } from 'lucide-react';
import { SAMPLE_EVAL_QUESTIONS } from '../../constants/samples';
import OptimizerTab from './OptimizerTab';
import EvaluatorTab from './EvaluatorTab';
import BenchmarkTab from './BenchmarkTab';
import LangSmithTab from './LangSmithTab';

const METRIC_OVERVIEW = [
  {
    title: '1. Correctness',
    color: '#00ed64',
    desc: 'Factual accuracy relative to ground truth reference.',
  },
  {
    title: '2. Relevance',
    color: '#00e5ff',
    desc: 'Direct question answering without tangents.',
  },
  {
    title: '3. Groundedness',
    color: '#a855f7',
    desc: 'Zero hallucination: grounded in retrieved facts.',
  },
  {
    title: '4. Retrieval Relevance',
    color: '#f59e0b',
    desc: 'pgvector returned pertinent context chunks.',
  },
  {
    title: '5. Concision',
    color: '#ec4899',
    desc: 'Crisp, compact delivery without excessive padding.',
  },
];

const TABS = [
  { id: 'optimizer', label: 'Generate Best & Precise Answer', Icon: Sparkles },
  { id: 'evaluator', label: 'Interactive Q&A Evaluator', Icon: Target },
  { id: 'benchmark', label: 'Benchmark Dataset Experiments', Icon: BarChart3 },
  { id: 'langsmith', label: 'LangSmith Cloud', Icon: Layers },
];

export default function ChatbotEvaluation() {
  const [activeTab, setActiveTab] = useState('optimizer');
  const [question, setQuestion] = useState(SAMPLE_EVAL_QUESTIONS[0].q);
  const [groundTruth, setGroundTruth] = useState(SAMPLE_EVAL_QUESTIONS[0].ref);

  const handleSelectSample = (sample) => {
    setQuestion(sample.q);
    setGroundTruth(sample.ref);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div className="glass-card">
        <div className="card-title-row">
          <div className="card-title-group">
            <Award size={22} color="#00ed64" />
            <div>
              <h3 className="card-title">
                ChatBot Quality Evaluation &amp; Answer Optimizer
              </h3>
              <p className="card-subtitle">
                Systematic LLM benchmarking &amp; Evaluator-Optimizer loop with 5 quality
                metrics
              </p>
            </div>
          </div>
          <span className="badge badge-green">5-Metric Assessment</span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '0.85rem',
            marginTop: '1.25rem',
          }}
        >
          {METRIC_OVERVIEW.map((m) => (
            <div
              key={m.title}
              style={{
                background: 'rgba(10, 16, 28, 0.6)',
                padding: '0.75rem',
                borderRadius: '8px',
                border: '1px solid var(--bg-card-border)',
              }}
            >
              <span style={{ fontSize: '0.72rem', color: m.color, fontWeight: 600 }}>
                {m.title}
              </span>
              <p
                style={{
                  fontSize: '0.74rem',
                  color: 'var(--text-muted)',
                  marginTop: '2px',
                }}
              >
                {m.desc}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="ingest-mode-tabs">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            className={`ingest-mode-btn ${activeTab === id ? 'active' : ''}`}
            onClick={() => setActiveTab(id)}
          >
            <Icon size={15} />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {(activeTab === 'optimizer' || activeTab === 'evaluator') && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span
            style={{ fontSize: '0.74rem', color: 'var(--text-dim)', fontWeight: 600 }}
          >
            Load Test Example:
          </span>
          {SAMPLE_EVAL_QUESTIONS.map((s, idx) => (
            <button
              key={idx}
              className="suggestion-chip"
              onClick={() => handleSelectSample(s)}
              style={{ fontSize: '0.74rem' }}
            >
              {s.q.length > 40 ? `${s.q.substring(0, 40)}...` : s.q}
            </button>
          ))}
        </div>
      )}

      {activeTab === 'optimizer' && (
        <OptimizerTab
          question={question}
          setQuestion={setQuestion}
          groundTruth={groundTruth}
          setGroundTruth={setGroundTruth}
        />
      )}
      {activeTab === 'evaluator' && (
        <EvaluatorTab
          question={question}
          setQuestion={setQuestion}
          groundTruth={groundTruth}
          setGroundTruth={setGroundTruth}
        />
      )}
      {activeTab === 'benchmark' && <BenchmarkTab />}
      {activeTab === 'langsmith' && <LangSmithTab />}
    </div>
  );
}
