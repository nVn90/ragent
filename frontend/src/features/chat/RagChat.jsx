import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Bot,
  User,
  Sparkles,
  Clock,
  ChevronDown,
  ChevronUp,
  Zap,
  Compass,
  CheckCircle2,
} from 'lucide-react';
import { ragApi } from '../../api/ragApi';
import { CHAT_SUGGESTIONS } from '../../constants/suggestions';
import ContextInspector from './ContextInspector';

const INITIAL_MESSAGE = {
  role: 'assistant',
  content:
    'Hello! I am your Agentic RAG assistant. Powered by LangGraph and PostgreSQL (pgvector), I automatically decide whether your query requires document retrieval or should be generated directly.',
  retrieved_context: [],
  latency: null,
  need_retrieval: null,
  route_taken: 'initial',
  decision_reason: 'System greeting and readiness initialization',
  steps_taken: [],
};

export default function RagChat({ onQueryComplete }) {
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [limit, setLimit] = useState(5);
  const [model, setModel] = useState('gpt-4o');
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [expandedTraceIdx, setExpandedTraceIdx] = useState(null);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (queryText) => {
    const q = (queryText || input).trim();
    if (!q || loading) return;

    setInput('');
    const newMessages = [...messages, { role: 'user', content: q }];
    setMessages(newMessages);
    setLoading(true);

    try {
      const data = await ragApi.queryAgent({
        query: q,
        limit: parseInt(limit, 10),
        model,
      });

      const assistantMsg = {
        role: 'assistant',
        content: data.answer,
        retrieved_context: data.retrieved_context || [],
        latency: data.latency_seconds,
        model: data.model_used,
        need_retrieval: data.need_retrieval,
        route_taken: data.route_taken,
        decision_reason: data.decision_reason,
        steps_taken: data.steps_taken || [],
      };

      setMessages([...newMessages, assistantMsg]);
      setSelectedMessage(assistantMsg);
      if (onQueryComplete) onQueryComplete();
    } catch (err) {
      setMessages([
        ...newMessages,
        {
          role: 'assistant',
          content: `⚠️ Error processing query: ${err.message}. Please verify PostgreSQL (pgvector) connection and OpenAI API key.`,
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectMessage = (msg) => {
    if (msg.role === 'assistant' && !msg.isError) {
      setSelectedMessage(msg);
    }
  };

  const toggleTrace = (e, idx) => {
    e.stopPropagation();
    setExpandedTraceIdx(expandedTraceIdx === idx ? null : idx);
  };

  const activeInspection =
    selectedMessage ||
    messages
      .slice()
      .reverse()
      .find((m) => m.role === 'assistant' && !m.isError);

  return (
    <div className="chat-layout">
      <div className="chat-container">
        <div className="chat-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                background:
                  'linear-gradient(135deg, rgba(0,237,100,0.2), rgba(0,229,255,0.2))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Sparkles size={18} color="#00ed64" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 600 }}>
                  Agentic RAG Assistant
                </h3>
                <span
                  className="agentic-badge rag"
                  style={{ fontSize: '0.65rem', padding: '0.1rem 0.45rem' }}
                >
                  LangGraph Router
                </span>
              </div>
              <p style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                Conditional state graph: retrieves only when domain context is
                needed, else generates directly
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                Top K:
              </span>
              <select
                value={limit}
                onChange={(e) => setLimit(Number(e.target.value))}
                style={{
                  background: 'rgba(7, 12, 20, 0.8)',
                  color: 'var(--text-main)',
                  border: '1px solid var(--bg-card-border)',
                  borderRadius: '4px',
                  padding: '0.25rem 0.45rem',
                  fontSize: '0.75rem',
                }}
              >
                <option value={3}>3</option>
                <option value={5}>5</option>
                <option value={8}>8</option>
                <option value={10}>10</option>
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                Model:
              </span>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                style={{
                  background: 'rgba(7, 12, 20, 0.8)',
                  color: 'var(--text-main)',
                  border: '1px solid var(--bg-card-border)',
                  borderRadius: '4px',
                  padding: '0.25rem 0.45rem',
                  fontSize: '0.75rem',
                }}
              >
                <option value="gpt-4o">gpt-4o</option>
                <option value="gpt-4o-mini">gpt-4o-mini</option>
              </select>
            </div>
          </div>
        </div>

        <div className="chat-messages">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`chat-bubble ${msg.role === 'user' ? 'user' : 'assistant'}`}
              onClick={() => handleSelectMessage(msg)}
              style={{ cursor: msg.role === 'assistant' ? 'pointer' : 'default' }}
            >
              <div
                className={`bubble-avatar ${msg.role === 'user' ? 'user-av' : 'bot-av'}`}
              >
                {msg.role === 'user' ? <User size={18} /> : <Bot size={18} />}
              </div>

              <div style={{ width: '100%' }}>
                <div className="bubble-content" style={{ whiteSpace: 'pre-wrap' }}>
                  {msg.content}
                </div>

                {msg.role === 'assistant' &&
                  !msg.isError &&
                  msg.need_retrieval !== null && (
                    <div className="chat-meta">
                      {msg.need_retrieval === true ? (
                        <span
                          className="agentic-badge rag"
                          title={msg.decision_reason}
                        >
                          <Compass size={11} /> Agentic RAG (Retrieved{' '}
                          {msg.retrieved_context?.length || 0} chunks)
                        </span>
                      ) : (
                        <span
                          className="agentic-badge direct"
                          title={msg.decision_reason}
                        >
                          <Zap size={11} /> Direct Generation (RAG Bypassed)
                        </span>
                      )}

                      {msg.latency && (
                        <span
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '3px',
                          }}
                        >
                          <Clock size={11} /> {msg.latency}s
                        </span>
                      )}

                      {msg.steps_taken?.length > 0 && (
                        <button
                          className="agentic-trace-toggle"
                          onClick={(e) => toggleTrace(e, i)}
                          title="Toggle LangGraph execution trace"
                        >
                          {expandedTraceIdx === i ? (
                            <ChevronUp size={12} />
                          ) : (
                            <ChevronDown size={12} />
                          )}
                          <span>Trace ({msg.steps_taken.length} nodes)</span>
                        </button>
                      )}
                    </div>
                  )}

                {expandedTraceIdx === i && msg.steps_taken?.length > 0 && (
                  <div className="agentic-trace-box">
                    <div
                      style={{
                        fontWeight: 600,
                        color: 'var(--text-main)',
                        marginBottom: '2px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <CheckCircle2 size={12} color="#00ed64" />
                      <span>LangGraph Execution Path:</span>
                    </div>
                    {msg.steps_taken.map((step, sIdx) => {
                      const dotClass = step.startsWith('decide')
                        ? 'cyan'
                        : step.startsWith('retrieve')
                          ? 'green'
                          : 'purple';
                      return (
                        <div key={sIdx} className="agentic-trace-step">
                          <span className={`agentic-step-dot ${dotClass}`} />
                          <span>{step}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="chat-bubble assistant">
              <div className="bubble-avatar bot-av">
                <Bot size={18} />
              </div>
              <div
                className="bubble-content"
                style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}
              >
                <span className="spinner" style={{ width: '14px', height: '14px' }} />
                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  Evaluating retrieval requirement &amp; routing via LangGraph...
                </span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        <div className="suggestions-wrap">
          <span
            style={{
              fontSize: '0.72rem',
              color: 'var(--text-dim)',
              alignSelf: 'center',
              marginRight: '4px',
            }}
          >
            Try:
          </span>
          {CHAT_SUGGESTIONS.map((s, idx) => (
            <button
              key={idx}
              className="suggestion-chip"
              onClick={() => handleSend(s.text)}
              disabled={loading}
              title={s.label}
            >
              <span
                style={{
                  color: s.type === 'rag' ? '#00ed64' : '#c084fc',
                  fontWeight: 600,
                  marginRight: '4px',
                }}
              >
                {s.type === 'rag' ? '🔍 RAG:' : '⚡ Direct:'}
              </span>
              {s.text}
            </button>
          ))}
        </div>

        <form
          className="chat-input-row"
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
        >
          <input
            type="text"
            className="chat-input"
            placeholder="Ask a technical document question or general conversational query..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
          />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading || !input.trim()}
          >
            <Send size={16} />
            <span>Send</span>
          </button>
        </form>
      </div>

      <ContextInspector activeInspection={activeInspection} />
    </div>
  );
}
