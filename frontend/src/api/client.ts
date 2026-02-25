const BASE_URL = import.meta.env.VITE_API_URL || '/api';

const getToken = () => localStorage.getItem('ss_token');

const apiFetch = async <T>(path: string, options: RequestInit = {}): Promise<T> => {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }

  return res.json() as Promise<T>;
};

// Auth
export const apiRegister = (email: string, username: string, password: string) =>
  apiFetch<{ token: string; user: import('../types').User }>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, username, password }),
  });

export const apiLogin = (email: string, password: string) =>
  apiFetch<{ token: string; user: import('../types').User }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

export const apiGetMe = () =>
  apiFetch<{ user: import('../types').User }>('/auth/me');

// Content
export const apiSearch = (q: string, page = 1) =>
  apiFetch<{ results: import('../types').Content[]; total_results: number }>(`/content/search?q=${encodeURIComponent(q)}&page=${page}`);

export const apiTrending = () =>
  apiFetch<{ results: import('../types').Content[] }>('/content/trending');

// Watchlist
export const apiGetWatchlist = (status?: string) =>
  apiFetch<{ items: import('../types').WatchlistItem[] }>(`/watchlist${status ? `?status=${status}` : ''}`);

export const apiAddToWatchlist = (tmdb_id: number, media_type: string, status = 'want_to_watch') =>
  apiFetch<{ item: import('../types').WatchlistItem }>('/watchlist', {
    method: 'POST',
    body: JSON.stringify({ tmdb_id, media_type, status }),
  });

export const apiUpdateWatchlistItem = (id: string, data: Partial<{ status: string; rating: number; notes: string }>) =>
  apiFetch<{ item: import('../types').WatchlistItem }>(`/watchlist/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });

export const apiRemoveFromWatchlist = (id: string) =>
  apiFetch<{ message: string }>(`/watchlist/${id}`, { method: 'DELETE' });

// Recommendations
export const apiGetRecommendations = () =>
  apiFetch<{ recommendations: import('../types').Recommendation[] }>('/recommendations');
