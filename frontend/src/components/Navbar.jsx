import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage, LANGUAGES } from '../context/LanguageContext';
import AuthModal from './AuthModal';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const location = useLocation();

  const [showModal, setShowModal] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const navRef = useRef(null);

  const closeMenu = () => setMenuOpen(false);

  // 1. Close menu automatically whenever the route changes
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  // 2. Close menu when user taps/clicks anywhere outside the navbar
  useEffect(() => {
    if (!menuOpen) return;

    const handlePointerDown = (event) => {
      if (navRef.current && !navRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  return (
    <>
      <nav className="navbar" ref={navRef}>
        <Link to="/" className="logo" onClick={closeMenu}>
          TICKET<span>NOVA</span>
        </Link>

        <div className="nav-right-group">
          <select
            className="lang-select"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            aria-label={t('language')}
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>

          <button
            className="menu-toggle"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
          >
            {menuOpen ? '✕' : '☰'}
          </button>
        </div>

        <div className={`nav-links ${menuOpen ? 'open' : ''}`}>
          <Link to="/" onClick={closeMenu}>{t('home')}</Link>
          <Link to="/events" onClick={closeMenu}>{t('events')}</Link>
          <Link to="/events?category=comedy" onClick={closeMenu}>{t('comedy')}</Link>
          <Link to="/events?category=concerts-and-music" onClick={closeMenu}>{t('concerts')}</Link>
          <Link to="/events?category=sports" onClick={closeMenu}>{t('sports')}</Link>

          {user && <Link to="/dashboard" onClick={closeMenu}>{t('dashboard')}</Link>}
          {user && <Link to="/my-bookings" onClick={closeMenu}>{t('myBookings')}</Link>}
          {user && (user.role === 'seller' || user.role === 'admin') && (
            <Link to="/seller" onClick={closeMenu}>{t('seller')}</Link>
          )}
          {user && user.role === 'admin' && (
            <Link to="/admin" onClick={closeMenu}>{t('admin')}</Link>
          )}

          {user ? (
            <button
              className="btn-outline nav-logout"
              onClick={() => {
                logout();
                closeMenu();
              }}
            >
              {t('logout')} ({user.name.split(' ')[0]})
            </button>
          ) : (
            <button
              className="btn nav-signin"
              onClick={() => {
                setShowModal(true);
                closeMenu();
              }}
            >
              {t('signIn')}
            </button>
          )}
        </div>
      </nav>

      {showModal && <AuthModal onClose={() => setShowModal(false)} />}
    </>
  );
}