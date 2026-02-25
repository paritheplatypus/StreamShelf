export interface User {
  id: string;
  email: string;
  username: string;
  created_at?: string;
}

export interface Content {
  id?: string;
  tmdb_id: number;
  media_type: 'movie' | 'tv';
  title: string;
  overview?: string;
  poster_path: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  vote_average: number;
  genres?: { id: number; name: string }[];
}

export interface WatchlistItem {
  id: string;
  status: 'want_to_watch' | 'watching' | 'watched';
  rating: number | null;
  notes: string | null;
  added_at: string;
  updated_at: string;
  tmdb_id: number;
  media_type: 'movie' | 'tv';
  title: string;
  poster_path: string | null;
  vote_average: number;
  genres: { id: number; name: string }[];
  release_date?: string;
}

export interface Recommendation extends Content {
  reason: string;
}

export type WatchStatus = WatchlistItem['status'];
