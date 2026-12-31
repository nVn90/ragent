import React from 'react';

export default function TaskToasts({ bgTasks, onClearTask }) {
  const entries = Object.entries(bgTasks);
  if (entries.length === 0) return null;

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '20px',
        right: '20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        zIndex: 9999,
      }}
    >
      {entries.map(([taskId, task]) => (
        <div
          key={taskId}
          className={`glass-card ${
            task.status === 'error'
              ? 'toast-error'
              : task.status === 'completed'
                ? 'toast-success'
                : ''
          }`}
          style={{ padding: '1rem', width: '320px', position: 'relative' }}
        >
          <button
            onClick={() => onClearTask(taskId)}
            style={{
              position: 'absolute',
              top: '5px',
              right: '10px',
              background: 'transparent',
              border: 'none',
              color: 'var(--text-dim)',
              cursor: 'pointer',
              fontSize: '1.2rem',
            }}
          >
            ×
          </button>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              marginBottom: '8px',
            }}
          >
            {task.status === 'processing' && (
              <span className="spinner" style={{ width: '16px', height: '16px' }} />
            )}
            {task.status === 'completed' && (
              <span style={{ color: '#00ed64', fontSize: '1.2rem' }}>✓</span>
            )}
            {task.status === 'error' && (
              <span style={{ color: '#ef4444', fontSize: '1.2rem' }}>⚠️</span>
            )}
            <strong style={{ fontSize: '0.9rem', color: 'var(--text-main)' }}>
              {task.status === 'processing'
                ? 'Ingesting Data...'
                : task.status === 'completed'
                  ? 'Ingestion Complete'
                  : 'Ingestion Failed'}
            </strong>
          </div>
          <div
            style={{
              fontSize: '0.8rem',
              color: 'var(--text-dim)',
              wordBreak: 'break-all',
            }}
          >
            Source: {task.source}
          </div>
          {task.status === 'completed' &&
            task.result &&
            task.result.inserted_count !== undefined && (
              <div
                style={{
                  marginTop: '8px',
                  fontSize: '0.75rem',
                  color: 'var(--mongo-green)',
                }}
              >
                Indexed {task.result.inserted_count} new chunks
              </div>
            )}
          {task.status === 'error' && (
            <div style={{ marginTop: '8px', fontSize: '0.75rem', color: '#fca5a5' }}>
              {task.error}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
