import React from 'react';
import { Link, Play } from 'lucide-react';

export default function UrlScrapePanel({ urlsInput, setUrlsInput, loading, onSubmit }) {
  return (
    <div>
      <div className="card-title-row">
        <div className="card-title-group">
          <Link size={18} color="#00e5ff" />
          <div>
            <h4 className="card-title">Web Content Scraping &amp; Ingestion</h4>
            <p className="card-subtitle">
              Provide one or more web URLs to scrape their content, chunk, and index
              automatically.
            </p>
          </div>
        </div>
      </div>

      <div
        style={{
          marginTop: '1rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.85rem',
        }}
      >
        <label style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          Web URLs (comma or newline separated):
        </label>
        <textarea
          className="chat-input"
          placeholder={
            'https://lilianweng.github.io/posts/2023-09-18-rag/\nhttps://lilianweng.github.io/posts/2023-03-15-prompt-engineering/'
          }
          rows="4"
          value={urlsInput}
          onChange={(e) => setUrlsInput(e.target.value)}
          disabled={loading}
          style={{ resize: 'vertical' }}
        />

        <button
          onClick={onSubmit}
          disabled={loading || !urlsInput.trim()}
          className="btn btn-primary"
          style={{ width: '100%', padding: '0.75rem' }}
        >
          {loading ? (
            <>
              <span className="spinner" />
              <span>Scraping &amp; Indexing URLs...</span>
            </>
          ) : (
            <>
              <Play size={16} />
              <span>Scrape &amp; Ingest URLs</span>
            </>
          )}
        </button>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
          Uses LangChain WebBaseLoader under the hood to extract HTML text content.
        </div>
      </div>
    </div>
  );
}
