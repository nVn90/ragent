import { apiClient } from './client';

export const ragApi = {
  getStatus: () => apiClient.get('/api/status'),
  createIndex: () => apiClient.postJson('/api/index/create', {}),
  vectorSearch: (payload) => apiClient.postJson('/api/search', payload),
  queryAgent: (payload) => apiClient.postJson('/api/query', payload),
  getAgentInfo: () => apiClient.get('/api/agent/info'),
};
