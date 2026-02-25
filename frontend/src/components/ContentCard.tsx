import { useState } from 'react';
import { Content, WatchlistItem } from '../types';
import { apiAddToWatchlist, apiUpdateWatchlistItem, apiRemoveFromWatchlist } from '../api/client';
import { useAuth } from '../context/AuthContext';
import styles from './ContentCard.module.css';

const TMDB_IMAGE = 'https://image.tmdb.org/t/p/w342';

interface ContentCardProps {
  content: Content;
  watchlistItem?: WatchlistItem;
  onWatchlistChange?: () => void;
  reason?: string;
}

const STATUS_LABELS = {
  want_to_watch: 'Watchlist',
  watching: 'Watching',
  watched: '✓ Watched',
};

export default function ContentCard({ content, watchlistItem, onWatchlistChange, reason }: ContentCardProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [hovered, setHovered] = useState(false);

  const handleAdd = async () => {
    if (!user) return;
    setLoading(true);
    try {
      await apiAddToWatchlist(content.tmdb_id, content.media_type);
      onWatchlistChange?.();
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (status: string) => {
    if (!watchlistItem) return;
    setLoading(true);
    try {
      await apiUpdateWatchlistItem(watchlistItem.id, { status });
      onWatchlistChange?.();
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async () => {
    if (!watchlistItem) return;
    setLoading(true);
    try {
      await apiRemoveFromWatchlist(watchlistItem.id);
      onWatchlistChange?.();
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const year = content.release_date?.slice(0, 4);
  const posterUrl = content.poster_path ? `${TMDB_IMAGE}${content.poster_path}` : null;

  return (
    <div
      className={styles.card}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className={styles.poster}>
        {posterUrl ? (
          <img src={posterUrl} alt={content.title} className={styles.posterImg} />
        ) : (
          <div className={styles.noPoster}>
            <span>▶</span>
          </div>
        )}
        <div className={`${styles.overlay} ${hovered ? styles.overlayVisible : ''}`}>
          {user && !watchlistItem && (
            <button className={styles.addBtn} onClick={handleAdd} disabled={loading}>
              {loading ? '...' : '+ Add to Shelf'}
            </button>
          )}
          {watchlistItem && (
            <div className={styles.actions}>
              <select
                className={styles.statusSelect}
                value={watchlistItem.status}
                onChange={(e) => handleStatusChange(e.target.value)}
                disabled={loading}
              >
                <option value="want_to_watch">Watchlist</option>
                <option value="watching">Watching</option>
                <option value="watched">Watched</option>
              </select>
              <button className={styles.removeBtn} onClick={handleRemove} disabled={loading}>
                Remove
              </button>
            </div>
          )}
        </div>
        <div className={styles.badge}>{content.media_type === 'tv' ? 'TV' : 'Film'}</div>
        {content.vote_average > 0 && (
          <div className={styles.rating}>
            <span className={styles.ratingIcon}>★</span>
            {content.vote_average.toFixed(1)}
          </div>
        )}
        {watchlistItem && (
          <div className={`${styles.statusBadge} ${styles[watchlistItem.status]}`}>
            {STATUS_LABELS[watchlistItem.status]}
          </div>
        )}
      </div>

      <div className={styles.info}>
        <h3 className={styles.title}>{content.title}</h3>
        {year && <span className={styles.year}>{year}</span>}
        {reason && <p className={styles.reason}>{reason}</p>}
      </div>
    </div>
  );
}
