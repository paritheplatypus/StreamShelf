import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Content, Recommendation } from '../types';
import { apiTrending, apiGetRecommendations } from '../api/client';
import ContentCard from '../components/ContentCard';
import { useAuth } from '../context/AuthContext';
import styles from './HomePage.module.css';

export default function HomePage() {
  const { user } = useAuth();
  const [trending, setTrending] = useState<Content[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [trendingLoading, setTrendingLoading] = useState(true);

  useEffect(() => {
    apiTrending()
      .then(({ results }) => setTrending(results.slice(0, 12)))
      .finally(() => setTrendingLoading(false));
  }, []);

  useEffect(() => {
    if (user) {
      apiGetRecommendations().then(({ recommendations }) => setRecommendations(recommendations));
    }
  }, [user]);

  return (
    <main>
      <section className={styles.hero}>
        <div className={styles.heroGlow} />
        <div className="container">
          <div className={styles.heroContent}>
            <p className={styles.heroEyebrow}>Your personal streaming companion</p>
            <h1 className={styles.heroHeadline}>
              Track what you watch.
              <br />
              <span className={styles.heroAccent}>Discover what's next.</span>
            </h1>
            <p className={styles.heroSub}>
              Search millions of movies and shows, build your watchlist,
              and get personalized recommendations based on what you love.
            </p>
            <div className={styles.heroCTA}>
              <Link to="/search" className={styles.ctaPrimary}>Browse Content</Link>
              {!user && <Link to="/auth" className={styles.ctaSecondary}>Create free account</Link>}
            </div>
          </div>
        </div>
      </section>

      {recommendations.length > 0 && (
        <section className={styles.section}>
          <div className="container">
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>Recommended for You</h2>
              <p className={styles.sectionSub}>Based on your watch history</p>
            </div>
            <div className={styles.grid}>
              {recommendations.slice(0, 6).map((rec) => (
                <ContentCard
                  key={rec.tmdb_id}
                  content={rec}
                  reason={rec.reason}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className={styles.section}>
        <div className="container">
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Trending This Week</h2>
          </div>
          {trendingLoading ? (
            <div className={styles.grid}>
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className={styles.skeletonCard}>
                  <div className={`skeleton ${styles.skeletonPoster}`} />
                  <div className={`skeleton ${styles.skeletonTitle}`} />
                </div>
              ))}
            </div>
          ) : (
            <div className={styles.grid}>
              {trending.map((item) => (
                <ContentCard key={item.tmdb_id} content={item} />
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
