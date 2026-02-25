import { cacheGet, cacheSet, CACHE_TTL } from './redis';
import { logger } from './logger';

const BASE_URL = process.env.TMDB_BASE_URL || 'https://api.themoviedb.org/3';
const API_KEY = process.env.TMDB_API_KEY;

export interface TMDBContent {
  id: number;
  title?: string;
  name?: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average: number;
  genre_ids?: number[];
  genres?: { id: number; name: string }[];
  media_type?: 'movie' | 'tv';
}

export interface TMDBSearchResult {
  results: TMDBContent[];
  total_results: number;
  total_pages: number;
  page: number;
}

const tmdbFetch = async <T>(path: string, params: Record<string, string> = {}): Promise<T> => {
  const url = new URL(`${BASE_URL}${path}`);
  url.searchParams.set('api_key', API_KEY!);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`TMDB API error: ${res.status} ${res.statusText}`);
  return res.json() as Promise<T>;
};

export const searchContent = async (query: string, page = 1): Promise<TMDBSearchResult> => {
  const cacheKey = `tmdb:search:${query}:${page}`;
  const cached = await cacheGet<TMDBSearchResult>(cacheKey);
  if (cached) {
    logger.debug('Cache hit for search', { query });
    return cached;
  }

  const data = await tmdbFetch<TMDBSearchResult>('/search/multi', {
    query,
    page: String(page),
    include_adult: 'false',
  });

  // Filter to only movies and TV shows
  data.results = data.results.filter(
    (r) => r.media_type === 'movie' || r.media_type === 'tv'
  );

  await cacheSet(cacheKey, data, CACHE_TTL.SEARCH);
  return data;
};

export const getContentDetails = async (tmdbId: number, mediaType: 'movie' | 'tv'): Promise<TMDBContent> => {
  const cacheKey = `tmdb:details:${mediaType}:${tmdbId}`;
  const cached = await cacheGet<TMDBContent>(cacheKey);
  if (cached) return cached;

  const data = await tmdbFetch<TMDBContent>(`/${mediaType}/${tmdbId}`);
  data.media_type = mediaType;

  await cacheSet(cacheKey, data, CACHE_TTL.CONTENT);
  return data;
};

export const getTrending = async (): Promise<TMDBSearchResult> => {
  const cacheKey = 'tmdb:trending:week';
  const cached = await cacheGet<TMDBSearchResult>(cacheKey);
  if (cached) return cached;

  const data = await tmdbFetch<TMDBSearchResult>('/trending/all/week');
  await cacheSet(cacheKey, data, CACHE_TTL.SEARCH);
  return data;
};
