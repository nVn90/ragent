import { apiClient } from './client';

export const evaluationApi = {
  evaluateQuery: (payload) => apiClient.postJson('/api/evaluate/query', payload),
  optimizeAnswer: (payload) => apiClient.postJson('/api/evaluate/optimize', payload),
  runBenchmark: (payload) => apiClient.postJson('/api/evaluate/benchmark', payload),
  getDataset: () => apiClient.get('/api/evaluate/dataset'),
  getLangSmithStatus: () => apiClient.get('/api/evaluate/langsmith/status'),
  updateLangSmithConfig: (payload) =>
    apiClient.postJson('/api/evaluate/langsmith/config', payload),
  syncLangSmithDataset: (payload) =>
    apiClient.postJson('/api/evaluate/langsmith/sync', payload),
  runLangSmithExperiment: (payload) =>
    apiClient.postJson('/api/evaluate/langsmith/experiment', payload),
};
