/**
 * Centralized HTTP client wrapper so UI components depend on a single
 * fetch abstraction rather than hardcoding URLs and error parsing.
 */
async function request(url, options = {}) {
  const response = await fetch(url, options);
  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.detail || `Server responded with ${response.status}`);
  }
  return response.json();
}

export const apiClient = {
  get(url) {
    return request(url);
  },

  postJson(url, body) {
    return request(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  },

  postForm(url, formData) {
    return request(url, {
      method: 'POST',
      body: formData,
    });
  },

  delete(url) {
    return request(url, { method: 'DELETE' });
  },
};
