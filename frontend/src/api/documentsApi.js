import { apiClient } from './client';

export const documentsApi = {
  list: (skip = 0, limit = 10) =>
    apiClient.get(`/api/documents?skip=${skip}&limit=${limit}`),
  clearAll: () => apiClient.delete('/api/documents'),
};
