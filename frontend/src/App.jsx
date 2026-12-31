import React, { useState, useEffect } from 'react';
import Navbar from './components/layout/Navbar';
import MetricsHeader from './components/layout/MetricsHeader';
import TaskToasts from './components/layout/TaskToasts';
import RagChat from './features/chat/RagChat';
import VectorExplorer from './features/vector-search/VectorExplorer';
import IngestionPipeline from './features/ingestion/IngestionPipeline';
import ChunksInspector from './features/documents/ChunksInspector';
import ChatbotEvaluation from './features/evaluation/ChatbotEvaluation';
import ArchitectureFlow from './features/architecture/ArchitectureFlow';
import { useAtlasStatus } from './hooks/useAtlasStatus';
import { useBackgroundTasks } from './hooks/useBackgroundTasks';

export default function App() {
  const [activeTab, setActiveTab] = useState(
    () => localStorage.getItem('activeTab') || 'chat'
  );
  const { status, loadingStatus, fetchStatus } = useAtlasStatus();
  const { bgTasks, addBgTask, clearTask } = useBackgroundTasks({
    onTaskComplete: fetchStatus,
  });

  useEffect(() => {
    localStorage.setItem('activeTab', activeTab);
  }, [activeTab]);

  return (
    <div className="app-container">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        status={status}
        onRefreshStatus={fetchStatus}
        loadingStatus={loadingStatus}
      />

      <main className="main-wrapper">
        <MetricsHeader status={status} />

        {activeTab === 'chat' && <RagChat onQueryComplete={fetchStatus} />}
        {activeTab === 'vector' && <VectorExplorer />}
        {activeTab === 'ingest' && <IngestionPipeline onStartBgTask={addBgTask} />}
        {activeTab === 'chunks' && (
          <ChunksInspector onCollectionCleared={fetchStatus} />
        )}
        {activeTab === 'eval' && <ChatbotEvaluation />}
        {activeTab === 'arch' && (
          <ArchitectureFlow status={status} onRefreshStatus={fetchStatus} />
        )}
      </main>

      <TaskToasts bgTasks={bgTasks} onClearTask={clearTask} />
    </div>
  );
}
