import { useState, useEffect, useCallback } from 'react';
import { WatchlistItem, WatchStatus } from '../types';
import { apiGetWatchlist } from '../api/client';
import ContentCard from '../components/ContentCard';
import styles from './WatchlistPage.module.css';

const FILTERS: { label: string; value: WatchStatus | 'all' }[] = [
  { label: 'All', value: 'all' },
  { label: 'Watchlist', value: 'want_to_watch' },
  { label: 'Watching', value: 'watching' },
  { label: 'Watched', value: 'watched' },
];

export default function WatchlistPage() {
  const [items, setItems] = useState<WatchlistItem[]>([]);
  const [filter, setFilter] = useState<WatchStatus | 'all'>('all');
  const [loading, setLoading] = useState(true);

  const fetchWatchlist = useCallback(async () => {
    setLoading(true);
    try {
      const { items } = await apiGetWatchlist(filter === 'all' ? undefined : filter);
      setItems(items);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    fetchWatchlist();
  }, [fetchWatchlist]);

  const counts = items.reduce(
    (acc, item) => {
      acc[item.status] = (acc[item.status] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  return (
    <main>
      <div className="container">
        <div className={styles.header}>
          <div>
            <h1 className={styles.title}>My Shelf</h1>
            <p className={styles.subtitle}>
              {items.length} title{items.length !== 1 ? 's' : ''}
              {counts.watched ? ` · ${counts.watched} watched` : ''}
            </p>
          </div>
        </div>

        <div className={styles.filters}>
          {FILTERS.map((f) => (
            <button
              key={f.value}
              className={`${styles.filterBtn} ${filter === f.value ? styles.activeFilter : ''}`}
              onClick={() => setFilter(f.value)}
            >
              {f.label}
              {f.value !== 'all' && counts[f.value] ? (
                <span className={styles.count}>{counts[f.value]}</span>
              ) : null}
            </button>
          ))}
        </div>

        {loading ? (
          <div className={styles.grid}>
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className={styles.skeletonCard}>
                <div className={`skeleton ${styles.skeletonPoster}`} />
                <div className={`skeleton ${styles.skeletonTitle}`} />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className={styles.empty}>
            <p className={styles.emptyTitle}>Nothing here yet</p>
            <p className={styles.emptySub}>
              Search for movies and shows to add them to your shelf
            </p>
          </div>
        ) : (
          <div className={styles.grid}>
            {items.map((item) => (
              <ContentCard
                key={item.id}
                content={item}
                watchlistItem={item}
                onWatchlistChange={fetchWatchlist}
              />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
