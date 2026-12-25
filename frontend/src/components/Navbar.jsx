import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AuthModal from './AuthModal';

export default function Navbar() {
  const { user, logout } = useAuth();
  const [showModal, setShowModal] = useState(false);

  return (
    <>
      <nav className="navbar">
        <Link to="/" className="logo">
          TICKET<span>NOVA</span>
        </Link>

        <div className="nav-links">
          <Link to="/">Home</Link>
          <Link to="/events">Events</Link>
          <Link to="/events?category=comedy">Comedy</Link>
          <Link to="/events?category=concerts-and-music">Concerts</Link>
          <Link to="/events?category=sports">Sports</Link>

          {user && <Link to="/dashboard">Dashboard</Link>}
          {user && <Link to="/my-bookings">My Bookings</Link>}

          {user && (user.role === 'seller' || user.role === 'admin') && (
            <Link to="/seller">Seller</Link>
          )}

          {user && user.role === 'admin' && <Link to="/admin">Admin</Link>}

          {user ? (
            <button className="btn-outline" onClick={logout}>
              Logout ({user.name.split(' ')[0]})
            </button>
          ) : (
            <button className="btn" onClick={() => setShowModal(true)}>
              Sign In
            </button>
          )}
        </div>
      </nav>

      {showModal && <AuthModal onClose={() => setShowModal(false)} />}
    </>
  );
}