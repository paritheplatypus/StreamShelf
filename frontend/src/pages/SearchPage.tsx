import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Content } from '../types';
import { apiSearch } from '../api/client';
import ContentCard from '../components/ContentCard';
import styles from './SearchPage.module.css';

const useDebounce = <T,>(value: T, delay: number): T => {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debouncedValue;
};

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [results, setResults] = useState<Content[]>([]);
  const [totalResults, setTotalResults] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const debouncedQuery = useDebounce(query, 400);

  const doSearch = useCallback(async (q: string) => {
    if (!q.trim()) {
      setResults([]);
      setTotalResults(0);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await apiSearch(q);
      setResults(data.results);
      setTotalResults(data.total_results);
      setSearchParams({ q });
    } catch {
      setError('Search failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [setSearchParams]);

  useEffect(() => {
    doSearch(debouncedQuery);
  }, [debouncedQuery, doSearch]);

  return (
    <main>
      <div className="container">
        <div className={styles.searchHeader}>
          <h1 className={styles.title}>Search</h1>
          <div className={styles.searchBox}>
            <span className={styles.searchIcon}>⌕</span>
            <input
              className={styles.input}
              type="text"
              placeholder="Search movies and TV shows..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoFocus
            />
            {query && (
              <button className={styles.clearBtn} onClick={() => setQuery('')}>✕</button>
            )}
          </div>
        </div>

        {loading && (
          <div className={styles.grid}>
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className={styles.skeletonCard}>
                <div className={`skeleton ${styles.skeletonPoster}`} />
                <div className={`skeleton ${styles.skeletonTitle}`} />
              </div>
            ))}
          </div>
        )}

        {error && <p className={styles.error}>{error}</p>}

        {!loading && results.length > 0 && (
          <>
            <p className={styles.resultCount}>
              {totalResults.toLocaleString()} results for <strong>"{debouncedQuery}"</strong>
            </p>
            <div className={styles.grid}>
              {results.map((item) => (
                <ContentCard key={`${item.tmdb_id}-${item.media_type}`} content={item} />
              ))}
            </div>
          </>
        )}

        {!loading && !error && query && results.length === 0 && (
          <div className={styles.empty}>
            <p className={styles.emptyTitle}>No results found</p>
            <p className={styles.emptySub}>Try a different title or spelling</p>
          </div>
        )}

        {!query && !loading && (
          <div className={styles.empty}>
            <p className={styles.emptyTitle}>Find your next watch</p>
            <p className={styles.emptySub}>Search across movies and TV shows</p>
          </div>
        )}
      </div>
    </main>
  );
}
