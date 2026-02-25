import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import styles from './Navbar.module.css';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <Link to="/" className={styles.logo}>
          <span className={styles.logoMark}>▶</span>
          StreamShelf
        </Link>

        <nav className={styles.nav}>
          <Link to="/" className={`${styles.navLink} ${pathname === '/' ? styles.active : ''}`}>
            Discover
          </Link>
          <Link to="/search" className={`${styles.navLink} ${pathname === '/search' ? styles.active : ''}`}>
            Search
          </Link>
          {user && (
            <Link to="/watchlist" className={`${styles.navLink} ${pathname === '/watchlist' ? styles.active : ''}`}>
              My Shelf
            </Link>
          )}
        </nav>

        <div className={styles.actions}>
          {user ? (
            <>
              <span className={styles.username}>@{user.username}</span>
              <button className={styles.logoutBtn} onClick={handleLogout}>
                Sign out
              </button>
            </>
          ) : (
            <Link to="/auth" className={styles.signInBtn}>
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
