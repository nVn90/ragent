import React, { useState, useEffect } from 'react';
import {
  Layers,
  FileCheck2,
  ArrowRight,
  Play,
  Sliders,
  RefreshCw,
  Key,
  X,
  Eye,
  EyeOff,
  Folder,
  RotateCcw,
  Save,
  AlertCircle,
  Check,
} from 'lucide-react';
import { evaluationApi } from '../../api/evaluationApi';

export default function LangSmithTab() {
  const [lsStatus, setLsStatus] = useState(null);
  const [apiKey, setApiKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [project, setProject] = useState('rag-evaluation');
  const [tracing, setTracing] = useState(false);

  const [syncLoading, setSyncLoading] = useState(false);
  const [syncResult, setSyncResult] = useState(null);
  const [syncError, setSyncError] = useState(null);

  const [expLoading, setExpLoading] = useState(false);
  const [expResult, setExpResult] = useState(null);
  const [expError, setExpError] = useState(null);

  const [configMsg, setConfigMsg] = useState(null);
  const [configSaving, setConfigSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const applyStatus = (data) => {
    setLsStatus(data);
    if (data.project) setProject(data.project);
    if (data.tracing_enabled !== undefined) setTracing(data.tracing_enabled);
  };

  useEffect(() => {
    evaluationApi
      .getLangSmithStatus()
      .then(applyStatus)
      .catch(() => {});
  }, []);

  const handleSync = async () => {
    setSyncLoading(true);
    setSyncError(null);
    setSyncResult(null);
    try {
      const data = await evaluationApi.syncLangSmithDataset({
        dataset_name: 'RAG Chatbot Evaluation',
        api_key: apiKey.trim() || undefined,
      });
      setSyncResult(data);
    } catch (err) {
      setSyncError(err.message);
    } finally {
      setSyncLoading(false);
    }
  };

  const handleRunExperiment = async () => {
    setExpLoading(true);
    setExpError(null);
    setExpResult(null);
    try {
      const data = await evaluationApi.runLangSmithExperiment({
        dataset_name: 'RAG Chatbot Evaluation',
        experiment_prefix: 'rag-doc-relevance',
        api_key: apiKey.trim() || undefined,
        limit: 4,
      });
      setExpResult(data);
    } catch (err) {
      setExpError(err.message);
    } finally {
      setExpLoading(false);
    }
  };

  const handleRefreshStatus = async () => {
    setRefreshing(true);
    try {
      const data = await evaluationApi.getLangSmithStatus();
      applyStatus(data);
      setConfigMsg('Status verified & refreshed!');
      setTimeout(() => setConfigMsg(null), 3000);
    } catch {
      setConfigMsg('Error: Failed to refresh status.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleSaveConfig = async (e) => {
    if (e) e.preventDefault();
    setConfigSaving(true);
    setConfigMsg(null);
    try {
      const data = await evaluationApi.updateLangSmithConfig({
        api_key: apiKey.trim() || undefined,
        project: project.trim() || 'rag-evaluation',
        enable_tracing: tracing,
      });
      applyStatus(data);
      setConfigMsg('Settings updated successfully!');
      setTimeout(() => setConfigMsg(null), 3500);
    } catch (err) {
      setConfigMsg(`Error: ${err.message}`);
    } finally {
      setConfigSaving(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div className="glass-card">
        <div className="card-title-row">
          <div className="card-title-group">
            <Layers size={20} color="#00e5ff" />
            <div>
              <h4 style={{ fontSize: '1.05rem', fontWeight: 600 }}>
                LangSmith Cloud Integration
              </h4>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Direct connection to LangSmith for cloud dataset management, automated
                evaluation runs, and tracing
              </p>
            </div>
          </div>
          <span
            className={`badge ${
              lsStatus?.connected
                ? 'badge-green'
                : lsStatus?.configured
                  ? 'badge-yellow'
                  : 'badge-gray'
            }`}
          >
            {lsStatus?.connected
              ? '● Connected to LangSmith'
              : lsStatus?.configured
                ? '● Key Set (Unverified)'
                : '○ Not Configured'}
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '1rem',
            marginTop: '1.25rem',
          }}
        >
          <div
            style={{
              background: 'rgba(10, 16, 28, 0.6)',
              padding: '0.9rem',
              borderRadius: '8px',
              border: '1px solid var(--bg-card-border)',
            }}
          >
            <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
              SDK Availability
            </span>
            <div
              style={{
                fontSize: '1rem',
                fontWeight: 600,
                color: lsStatus?.sdk_installed ? '#00ed64' : '#ef4444',
                marginTop: '4px',
              }}
            >
              {lsStatus?.sdk_installed ? 'Installed (langsmith)' : 'Not Installed'}
            </div>
          </div>

          <div
            style={{
              background: 'rgba(10, 16, 28, 0.6)',
              padding: '0.9rem',
              borderRadius: '8px',
              border: '1px solid var(--bg-card-border)',
            }}
          >
            <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
              Active Project
            </span>
            <div
              style={{
                fontSize: '1rem',
                fontWeight: 600,
                color: '#00e5ff',
                marginTop: '4px',
              }}
            >
              {lsStatus?.project || 'rag-evaluation'}
            </div>
          </div>

          <div
            style={{
              background: 'rgba(10, 16, 28, 0.6)',
              padding: '0.9rem',
              borderRadius: '8px',
              border: '1px solid var(--bg-card-border)',
            }}
          >
            <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
              API Key Status
            </span>
            <div
              style={{
                fontSize: '1rem',
                fontWeight: 600,
                color: lsStatus?.configured ? '#00ed64' : '#f59e0b',
                marginTop: '4px',
              }}
            >
              {lsStatus?.configured ? 'Configured' : 'Not Configured'}
            </div>
          </div>

          <div
            style={{
              background: 'rgba(10, 16, 28, 0.6)',
              padding: '0.9rem',
              borderRadius: '8px',
              border: '1px solid var(--bg-card-border)',
            }}
          >
            <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
              LangChain Tracing
            </span>
            <div
              style={{
                fontSize: '1rem',
                fontWeight: 600,
                color: lsStatus?.tracing_enabled ? '#00ed64' : 'var(--text-dim)',
                marginTop: '4px',
              }}
            >
              {lsStatus?.tracing_enabled ? 'Enabled (V2)' : 'Disabled'}
            </div>
          </div>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '1.25rem',
        }}
      >
        <div className="glass-card">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              marginBottom: '0.75rem',
            }}
          >
            <FileCheck2 size={18} color="#00ed64" />
            <h5 style={{ fontWeight: 600 }}>Sync Dataset to LangSmith</h5>
          </div>
          <p
            style={{
              fontSize: '0.8rem',
              color: 'var(--text-muted)',
              marginBottom: '1.25rem',
            }}
          >
            Uploads the 15 benchmark question and reference answer pairs directly to
            LangSmith Cloud.
          </p>

          <button
            className="btn btn-primary"
            onClick={handleSync}
            disabled={syncLoading}
            style={{ width: '100%' }}
          >
            {syncLoading ? (
              <>
                <span className="spinner" />
                <span>Syncing to LangSmith...</span>
              </>
            ) : (
              <>
                <FileCheck2 size={16} />
                <span>Upload 15 Benchmark Examples</span>
              </>
            )}
          </button>

          {syncResult && (
            <div
              style={{
                marginTop: '1rem',
                padding: '0.85rem',
                borderRadius: '6px',
                background: 'rgba(0, 237, 100, 0.1)',
                border: '1px solid rgba(0, 237, 100, 0.3)',
                fontSize: '0.8rem',
              }}
            >
              <div style={{ color: '#00ed64', fontWeight: 600, marginBottom: '4px' }}>
                ✔ {syncResult.message}
              </div>
              {syncResult.langsmith_url && (
                <a
                  href={syncResult.langsmith_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    color: '#00e5ff',
                    textDecoration: 'underline',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    marginTop: '4px',
                  }}
                >
                  Open in LangSmith Dashboard <ArrowRight size={12} />
                </a>
              )}
            </div>
          )}

          {syncError && (
            <div
              style={{
                marginTop: '1rem',
                padding: '0.85rem',
                borderRadius: '6px',
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                fontSize: '0.8rem',
                color: '#fca5a5',
              }}
            >
              {syncError}
            </div>
          )}
        </div>

        <div className="glass-card">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              marginBottom: '0.75rem',
            }}
          >
            <Play size={18} color="#a855f7" />
            <h5 style={{ fontWeight: 600 }}>Run LangSmith Cloud Experiment</h5>
          </div>
          <p
            style={{
              fontSize: '0.8rem',
              color: 'var(--text-muted)',
              marginBottom: '1.25rem',
            }}
          >
            Executes cloud evaluation experiment across the RAG pipeline with
            correctness, relevance, groundedness, and retrieval evaluators.
          </p>

          <button
            className="btn btn-secondary"
            onClick={handleRunExperiment}
            disabled={expLoading}
            style={{ width: '100%' }}
          >
            {expLoading ? (
              <>
                <span className="spinner" />
                <span>Running LangSmith Experiment...</span>
              </>
            ) : (
              <>
                <Play size={16} />
                <span>Launch Cloud Experiment (rag-doc-relevance)</span>
              </>
            )}
          </button>

          {expResult && (
            <div
              style={{
                marginTop: '1rem',
                padding: '0.85rem',
                borderRadius: '6px',
                background: 'rgba(168, 85, 247, 0.1)',
                border: '1px solid rgba(168, 85, 247, 0.3)',
                fontSize: '0.8rem',
              }}
            >
              <div style={{ color: '#c084fc', fontWeight: 600, marginBottom: '4px' }}>
                ✔ {expResult.message}
              </div>
              {expResult.langsmith_url && (
                <a
                  href={expResult.langsmith_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    color: '#00e5ff',
                    textDecoration: 'underline',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    marginTop: '4px',
                  }}
                >
                  View Results on LangSmith Cloud <ArrowRight size={12} />
                </a>
              )}
            </div>
          )}

          {expError && (
            <div
              style={{
                marginTop: '1rem',
                padding: '0.85rem',
                borderRadius: '6px',
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                fontSize: '0.8rem',
                color: '#fca5a5',
              }}
            >
              {expError}
            </div>
          )}
        </div>
      </div>

      <div className="credentials-card">
        <div className="credentials-card-header">
          <div className="credentials-card-title">
            <Sliders size={18} color="#00e5ff" />
            <span>LangSmith Environment &amp; Tracing Settings</span>
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ fontSize: '0.75rem', padding: '0.35rem 0.75rem' }}
            onClick={handleRefreshStatus}
            disabled={refreshing}
            title="Refresh and verify live backend status"
          >
            <RefreshCw size={13} className={refreshing ? 'spin-animation' : ''} />
            <span>{refreshing ? 'Checking...' : 'Verify Status'}</span>
          </button>
        </div>
        <p className="credentials-card-subtitle">
          Configure your LangSmith credentials or project name dynamically for this
          session without restarting the server.
        </p>

        <form
          onSubmit={handleSaveConfig}
          style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}
        >
          <div className="credentials-grid">
            <div className="credentials-field">
              <div className="credentials-field-header">
                <label className="credentials-field-label">
                  <Key size={14} color="#00e5ff" />
                  <span>LangSmith API Key</span>
                  <span className="credentials-badge-tag optional">
                    Optional Override
                  </span>
                </label>
                <span
                  className={`credentials-status-pill ${
                    lsStatus?.configured ? 'active' : 'inactive'
                  }`}
                >
                  <span className="status-indicator-dot" />
                  {lsStatus?.configured ? 'Active in .env' : 'Not set'}
                </span>
              </div>

              <div className="input-group-wrapper">
                <span className="input-leading-icon">
                  <Key size={15} />
                </span>
                <input
                  type={showApiKey ? 'text' : 'password'}
                  className="input-field font-mono"
                  placeholder={
                    lsStatus?.configured
                      ? 'Leave blank to keep .env key (or paste override)...'
                      : 'Enter LangSmith API key...'
                  }
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  autoComplete="off"
                  spellCheck="false"
                />
                <div className="input-actions-trailing">
                  {apiKey && (
                    <button
                      type="button"
                      className="input-trailing-btn"
                      onClick={() => setApiKey('')}
                      title="Clear API key input"
                    >
                      <X size={14} />
                    </button>
                  )}
                  <button
                    type="button"
                    className="input-trailing-btn"
                    onClick={() => setShowApiKey(!showApiKey)}
                    title={showApiKey ? 'Hide Key' : 'Show Key'}
                  >
                    {showApiKey ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <span className="credentials-field-hint">
                {lsStatus?.configured
                  ? 'Stored securely. Leave blank to retain existing key from your backend .env file.'
                  : 'Enter key to run cloud evaluations and push traces to LangSmith.'}
              </span>
            </div>

            <div className="credentials-field">
              <div className="credentials-field-header">
                <label className="credentials-field-label">
                  <Folder size={14} color="#a855f7" />
                  <span>Project Name</span>
                  <span className="credentials-badge-tag folder">Tracing Workspace</span>
                </label>
                <span className="credentials-status-pill info">
                  <span className="status-indicator-dot" />
                  {project || 'rag-evaluation'}
                </span>
              </div>

              <div className="input-group-wrapper">
                <span className="input-leading-icon">
                  <Folder size={15} />
                </span>
                <input
                  type="text"
                  className="input-field"
                  placeholder="rag-evaluation"
                  value={project}
                  onChange={(e) => setProject(e.target.value)}
                  spellCheck="false"
                />
                {project && project !== 'rag-evaluation' && (
                  <div className="input-actions-trailing">
                    <button
                      type="button"
                      className="input-trailing-btn"
                      onClick={() => setProject('rag-evaluation')}
                      title="Reset to default project"
                    >
                      <RotateCcw size={13} />
                    </button>
                  </div>
                )}
              </div>

              <span className="credentials-field-hint">
                Target LangSmith workspace project where evaluations and runs will be
                grouped.
              </span>
            </div>
          </div>

          <div
            className={`switch-setting-card ${tracing ? 'checked' : ''}`}
            onClick={() => setTracing(!tracing)}
          >
            <div>
              <span
                style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-main)' }}
              >
                Enable LangChain Tracing (LANGCHAIN_TRACING_V2)
              </span>
              <p
                style={{ fontSize: '0.74rem', color: 'var(--text-dim)', marginTop: '3px' }}
              >
                Exports every retrieval and LLM node execution directly to your LangSmith
                project in real-time.
              </p>
            </div>
            <div className={`custom-switch-track ${tracing ? 'active' : ''}`}>
              <div className="custom-switch-thumb" />
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '1rem',
              marginTop: '0.35rem',
              flexWrap: 'wrap',
            }}
          >
            <button
              type="submit"
              className="btn btn-primary"
              disabled={configSaving}
              style={{ padding: '0.6rem 1.45rem' }}
            >
              <Save size={15} />
              <span>{configSaving ? 'Saving...' : 'Save LangSmith Settings'}</span>
            </button>
            {configMsg && (
              <span
                style={{
                  fontSize: '0.82rem',
                  color: configMsg.startsWith('Error') ? '#ef4444' : '#00ed64',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  background: 'rgba(0, 0, 0, 0.3)',
                  padding: '0.35rem 0.75rem',
                  borderRadius: '6px',
                  border: `1px solid ${
                    configMsg.startsWith('Error')
                      ? 'rgba(239, 68, 68, 0.3)'
                      : 'rgba(0, 237, 100, 0.3)'
                  }`,
                }}
              >
                {configMsg.startsWith('Error') ? (
                  <AlertCircle size={14} />
                ) : (
                  <Check size={14} />
                )}
                {configMsg}
              </span>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
