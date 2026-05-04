const API_BASE = '/api';

export async function fetchApi<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!response.ok) {
    throw new Error(`API error: ${response.statusText}`);
  }

  return response.json();
}

export const api = {
  sessions: {
    getActive: () => fetchApi<{ sessions: any[] }>('/sessions/active'),
    getHistory: (page = 1, pageSize = 50) =>
      fetchApi<{ sessions: any[]; total: number }>(`/sessions/history?page=${page}&pageSize=${pageSize}`),
    getById: (id: string) => fetchApi<any>(`/sessions/${id}`),
    getSummary: (id: string) => fetchApi<{ summary: string }>(`/sessions/${id}/summary`),
    updateTitle: (id: string, title: string) =>
      fetchApi<{ success: boolean }>(`/sessions/${id}/title`, {
        method: 'PATCH',
        body: JSON.stringify({ title }),
      }),
    search: (query: string, page = 1) =>
      fetchApi<{ sessions: any[]; total: number }>(`/sessions/search?query=${encodeURIComponent(query)}&page=${page}`),
  },
  tasks: {
    list: () => fetchApi<{ tasks: any[] }>('/tasks'),
    getById: (id: string) => fetchApi<any>(`/tasks/${id}`),
    getSummary: (id: string) => fetchApi<{ summary: string }>(`/sessions/${id}/summary`),
    getRuns: (id: string) => fetchApi<{ runs: any[] }>(`/tasks/${id}/runs`),
    start: (id: string) => fetchApi<any>(`/tasks/${id}/start`, { method: 'POST' }),
    stop: (id: string) => fetchApi<any>(`/tasks/${id}/stop`, { method: 'POST' }),
  },
  errors: {
    list: (page = 1, dismissed = false) =>
      fetchApi<{ errors: any[]; total: number }>(`/errors?page=${page}&dismissed=${dismissed}`),
    getGrouped: () => fetchApi<{ groups: any[] }>('/errors/grouped'),
    getCount: () => fetchApi<{ count: number }>('/errors/count'),
    dismiss: (id: string) => fetchApi<{ success: boolean }>(`/errors/${id}/dismiss`, { method: 'POST' }),
    dismissAll: (taskId: string) => fetchApi<{ count: number }>(`/errors/dismiss-all/${taskId}`, { method: 'POST' }),
  },
  directories: {
    getTree: () => fetchApi<{ tree: any }>('/directories'),
    getItems: (path: string) => fetchApi<{ sessions: any[]; tasks: any[] }>(`/directories/${encodeURIComponent(path)}/items`),
  },
};
