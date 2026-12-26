import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage, LANGUAGES } from '../context/LanguageContext';
import AuthModal from './AuthModal';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const [showModal, setShowModal] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <nav className="navbar">
        <Link to="/" className="logo" onClick={closeMenu}>
          TICKET<span>NOVA</span>
        </Link>

        <div className="nav-right-group">
          {/* Language selector always accessible on mobile & desktop */}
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

          {user && (
            <Link to="/dashboard" onClick={closeMenu}>{t('dashboard')}</Link>
          )}
          {user && (
            <Link to="/my-bookings" onClick={closeMenu}>{t('myBookings')}</Link>
          )}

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