import { apiClient } from './client';

export const ingestApi = {
  getTaskStatus: (taskId) => apiClient.get(`/api/ingest/task/${taskId}`),
  ingestSample: (payload) => apiClient.postJson('/api/ingest/sample', payload),
  ingestDirectory: (payload) => apiClient.postJson('/api/ingest/directory', payload),
  ingestUrls: (payload) => apiClient.postJson('/api/ingest/url', payload),
  uploadSingle: (formData) => apiClient.postForm('/api/ingest/upload', formData),
  uploadBatch: (formData) => apiClient.postForm('/api/ingest/upload-batch', formData),
};
