import React, { useState } from 'react';
import {
  UploadCloud,
  FileText,
  AlertCircle,
  ArrowRight,
  Cpu,
  Database,
  FolderOpen,
  HardDrive,
  Link,
} from 'lucide-react';
import { ingestApi } from '../../api/ingestApi';
import { SUPPORTED_FORMATS } from '../../constants/formats';
import FileUploadPanel from './FileUploadPanel';
import FolderUploadPanel from './FolderUploadPanel';
import DirectoryPathPanel from './DirectoryPathPanel';
import SampleDocPanel from './SampleDocPanel';
import UrlScrapePanel from './UrlScrapePanel';

const INGEST_MODES = [
  { id: 'files', label: 'Upload Files (Single or Multi-select)', Icon: UploadCloud },
  { id: 'folder', label: 'Upload Entire Folder / Directory', Icon: FolderOpen },
  { id: 'directory_path', label: 'Server Directory Ingestion', Icon: HardDrive },
  { id: 'sample', label: 'Workspace Sample (mongo.pdf)', Icon: FileText },
  { id: 'url', label: 'Scrape URLs', Icon: Link },
];

export default function IngestionPipeline({ onStartBgTask }) {
  const [activeMode, setActiveMode] = useState('files');
  const [chunkSize, setChunkSize] = useState(400);
  const [chunkOverlap, setChunkOverlap] = useState(20);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [directoryPath, setDirectoryPath] = useState('');
  const [urlsInput, setUrlsInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [error, setError] = useState(null);

  const handleFileChange = (e) => {
    if (e.target.files?.length > 0) {
      setSelectedFiles(Array.from(e.target.files));
      setError(null);
    }
  };

  const handleClearSelectedFiles = () => setSelectedFiles([]);

  const runTask = async (action, sourceLabel, onSuccess) => {
    setLoading(true);
    setError(null);
    setActiveStep(2);
    try {
      const data = await action();
      if (data.task_id && onStartBgTask) {
        onStartBgTask(data.task_id, sourceLabel);
      }
      if (onSuccess) onSuccess();
    } catch (err) {
      setError(err.message);
    } finally {
      setActiveStep(0);
      setLoading(false);
    }
  };

  const handleIngestSample = () =>
    runTask(
      () =>
        ingestApi.ingestSample({
          chunk_size: Number(chunkSize),
          chunk_overlap: Number(chunkOverlap),
        }),
      'mongo.pdf'
    );

  const handleUploadFiles = (e) => {
    if (e) e.preventDefault();
    if (selectedFiles.length === 0) return;

    const formData = new FormData();
    formData.append('chunk_size', chunkSize);
    formData.append('chunk_overlap', chunkOverlap);

    const isBatch = selectedFiles.length > 1;
    if (isBatch) {
      selectedFiles.forEach((file) => formData.append('files', file));
    } else {
      formData.append('file', selectedFiles[0]);
    }

    const sourceName = isBatch
      ? `${selectedFiles.length} files`
      : selectedFiles[0].name;

    return runTask(
      () => (isBatch ? ingestApi.uploadBatch(formData) : ingestApi.uploadSingle(formData)),
      sourceName,
      () => setSelectedFiles([])
    );
  };

  const handleIngestDirectoryPath = (e) => {
    if (e) e.preventDefault();
    const cleanPath = directoryPath.trim();
    if (!cleanPath) {
      setError('Please provide a valid directory path.');
      return;
    }
    return runTask(
      () =>
        ingestApi.ingestDirectory({
          directory_path: cleanPath,
          chunk_size: Number(chunkSize),
          chunk_overlap: Number(chunkOverlap),
        }),
      `Directory: ${cleanPath}`,
      () => setDirectoryPath('')
    );
  };

  const handleIngestUrls = (e) => {
    if (e) e.preventDefault();
    const urls = urlsInput
      .split(/[\n,]+/)
      .map((u) => u.trim())
      .filter((u) => u.length > 0);
    if (urls.length === 0) {
      setError('Please provide at least one valid URL.');
      return;
    }
    return runTask(
      () =>
        ingestApi.ingestUrls({
          urls,
          chunk_size: Number(chunkSize),
          chunk_overlap: Number(chunkOverlap),
        }),
      `${urls.length} URLs`,
      () => setUrlsInput('')
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div className="glass-card">
        <div className="card-title-row">
          <div className="card-title-group">
            <Cpu size={20} color="#00ed64" />
            <div>
              <h3 className="card-title">Universal Multi-Format Ingestion Pipeline</h3>
              <p className="card-subtitle">
                Parses, chunks, embeds &amp; indexes Excel, Word, PDF, Text, SQLite DB,
                CSV, JSON, and whole directories
              </p>
            </div>
          </div>
          <span className="badge badge-green">Multi-Format Engine</span>
        </div>

        <div className="format-tags-bar" style={{ marginTop: '1rem', marginBottom: '1.25rem' }}>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-dim)', fontWeight: 600 }}>
            SUPPORTED FORMATS:
          </span>
          {SUPPORTED_FORMATS.map((fmt, idx) => (
            <span key={idx} className="format-tag active">
              <span>{fmt.icon}</span>
              <span>{fmt.label}</span>
              <code style={{ fontSize: '0.65rem', color: 'var(--text-dim)' }}>
                ({fmt.ext})
              </code>
            </span>
          ))}
        </div>

        <div className="flow-pipeline-bar" style={{ margin: 0 }}>
          <div className={`pipeline-step ${activeStep >= 1 ? 'active' : ''}`}>
            <span className="step-num">1</span>
            <span>Document Parser</span>
          </div>
          <ArrowRight size={14} color="var(--text-dim)" />
          <div className={`pipeline-step ${activeStep >= 2 ? 'active' : ''}`}>
            <span className="step-num">2</span>
            <span>Recursive Splitter ({chunkSize}c)</span>
          </div>
          <ArrowRight size={14} color="var(--text-dim)" />
          <div className={`pipeline-step ${activeStep >= 3 ? 'active' : ''}`}>
            <span className="step-num">3</span>
            <span>OpenAI 3072-dim Embedding</span>
          </div>
          <ArrowRight size={14} color="var(--text-dim)" />
          <div className={`pipeline-step ${activeStep >= 4 ? 'active' : ''}`}>
            <span className="step-num">4</span>
            <span>PostgreSQL pgvector Index</span>
          </div>
        </div>
      </div>

      <div className="ingest-mode-tabs">
        {INGEST_MODES.map(({ id, label, Icon }) => (
          <button
            key={id}
            className={`ingest-mode-btn ${activeMode === id ? 'active' : ''}`}
            onClick={() => {
              setActiveMode(id);
              setError(null);
            }}
          >
            <Icon size={15} />
            <span>{label}</span>
          </button>
        ))}
      </div>

      <div className="ingest-grid">
        <div className="glass-card" style={{ gridColumn: '1 / -1' }}>
          {activeMode === 'files' && (
            <FileUploadPanel
              selectedFiles={selectedFiles}
              loading={loading}
              onFileChange={handleFileChange}
              onClearFiles={handleClearSelectedFiles}
              onUpload={handleUploadFiles}
            />
          )}
          {activeMode === 'folder' && (
            <FolderUploadPanel
              selectedFiles={selectedFiles}
              loading={loading}
              onFileChange={handleFileChange}
              onClearFiles={handleClearSelectedFiles}
              onUpload={handleUploadFiles}
            />
          )}
          {activeMode === 'directory_path' && (
            <DirectoryPathPanel
              directoryPath={directoryPath}
              setDirectoryPath={setDirectoryPath}
              loading={loading}
              onSubmit={handleIngestDirectoryPath}
            />
          )}
          {activeMode === 'sample' && (
            <SampleDocPanel loading={loading} onIngestSample={handleIngestSample} />
          )}
          {activeMode === 'url' && (
            <UrlScrapePanel
              urlsInput={urlsInput}
              setUrlsInput={setUrlsInput}
              loading={loading}
              onSubmit={handleIngestUrls}
            />
          )}
        </div>
      </div>

      <div className="glass-card">
        <div className="card-title-row">
          <div className="card-title-group">
            <Database size={18} color="#00ed64" />
            <h4 className="card-title">Text Splitter Hyperparameters</h4>
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
            RecursiveCharacterTextSplitter (LangChain)
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '1.5rem',
            marginTop: '1rem',
          }}
        >
          <div className="form-group">
            <label className="form-label">
              Chunk Size (characters):{' '}
              <strong style={{ color: 'var(--mongo-green)' }}>{chunkSize}</strong>
            </label>
            <input
              type="range"
              min="150"
              max="1500"
              step="50"
              value={chunkSize}
              onChange={(e) => setChunkSize(e.target.value)}
              style={{ accentColor: 'var(--mongo-green)' }}
            />
            <span style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
              Controls the maximum length of each chunk (default: 400).
            </span>
          </div>

          <div className="form-group">
            <label className="form-label">
              Chunk Overlap (characters):{' '}
              <strong style={{ color: 'var(--accent-cyan)' }}>{chunkOverlap}</strong>
            </label>
            <input
              type="range"
              min="0"
              max="200"
              step="5"
              value={chunkOverlap}
              onChange={(e) => setChunkOverlap(e.target.value)}
              style={{ accentColor: 'var(--accent-cyan)' }}
            />
            <span style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
              Maintains context across chunk transitions (default: 20).
            </span>
          </div>
        </div>
      </div>

      {error && (
        <div
          style={{
            padding: '1rem 1.25rem',
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            color: '#fca5a5',
          }}
        >
          <AlertCircle size={24} color="#ef4444" />
          <div>
            <strong>Ingestion Error:</strong> {error}
          </div>
        </div>
      )}
    </div>
  );
}
