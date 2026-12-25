import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AuthModal from './AuthModal';

export default function Navbar() {
  const { user, logout } = useAuth();
  const [showModal, setShowModal] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <nav className="navbar">
        <Link to="/" className="logo" onClick={closeMenu}>
          TICKET<span>NOVA</span>
        </Link>

        {/* Mobile three-line button */}
        <button
          className="menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
        >
          {menuOpen ? '✕' : '☰'}
        </button>

        <div className={`nav-links ${menuOpen ? 'open' : ''}`}>
          <Link to="/" onClick={closeMenu}>Home</Link>
          <Link to="/events" onClick={closeMenu}>Events</Link>
          <Link to="/events?category=comedy" onClick={closeMenu}>Comedy</Link>
          <Link to="/events?category=concerts-and-music" onClick={closeMenu}>Concerts</Link>
          <Link to="/events?category=sports" onClick={closeMenu}>Sports</Link>

          {user && (
            <Link to="/dashboard" onClick={closeMenu}>Dashboard</Link>
          )}
          {user && (
            <Link to="/my-bookings" onClick={closeMenu}>My Bookings</Link>
          )}

          {user && (user.role === 'seller' || user.role === 'admin') && (
            <Link to="/seller" onClick={closeMenu}>Seller</Link>
          )}

          {user && user.role === 'admin' && (
            <Link to="/admin" onClick={closeMenu}>Admin</Link>
          )}

          {user ? (
            <button
              className="btn-outline nav-logout"
              onClick={() => {
                logout();
                closeMenu();
              }}
            >
              Logout ({user.name.split(' ')[0]})
            </button>
          ) : (
            <button
              className="btn nav-signin"
              onClick={() => {
                setShowModal(true);
                closeMenu();
              }}
            >
              Sign In
            </button>
          )}
        </div>
      </nav>

      {showModal && <AuthModal onClose={() => setShowModal(false)} />}
    </>
  );
}