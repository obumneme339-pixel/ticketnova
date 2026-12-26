import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function MyBookings() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  const loadBookings = () => {
    setLoading(true);
    api
      .get('/bookings/my')
      .then((res) => setBookings(res.data))
      .catch((err) =>
        setError(err.response?.data?.message || 'Could not load bookings')
      )
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (user) loadBookings();
  }, [user]);

  const handleCancel = async (id) => {
    try {
      await api.put(`/bookings/${id}/cancel`);
      loadBookings();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not cancel booking');
    }
  };

  const handleCopy = async (id) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      const el = document.createElement('textarea');
      el.value = id;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  if (!user) {
    return (
      <div className="container">
        <h1 className="page-title">My Bookings</h1>
        <p className="muted-text">Please sign in to view your bookings.</p>
      </div>
    );
  }

  return (
    <div className="container">
      <h1 className="page-title">My Bookings</h1>

      {loading && <p className="muted-text">Loading bookings...</p>}
      {error && <p className="error-text">{error}</p>}

      {!loading && bookings.length === 0 && (
        <div className="empty-box">
          <p style={{ marginBottom: '12px' }}>You have no bookings yet.</p>
          <Link to="/events" className="btn">
            Browse Events
          </Link>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {bookings.map((b) => (
          <div key={b._id} className="booking-card">
            <div className="booking-card-top">
              <div>
                <h3>{b.event?.title || 'Event'}</h3>
                <p className="muted-text">
                  {b.event?.venue?.name} • {b.event?.venue?.city}
                </p>
                <p className="muted-text" style={{ marginTop: '2px' }}>
                  Booked on {new Date(b.createdAt).toLocaleDateString()}
                </p>
              </div>
              <span className={`status-badge status-${b.status}`}>
                {b.status.toUpperCase()}
              </span>
            </div>

            <div className="booking-id-strip">
              <span className="info-label">BOOKING ID</span>
              <strong className="mono-id">{b._id}</strong>
              <button
                type="button"
                className="copy-btn small-copy"
                onClick={() => handleCopy(b._id)}
              >
                {copiedId === b._id ? 'Copied ✓' : 'Copy ID'}
              </button>
            </div>

            <div className="booking-items-list">
              {b.items?.map((item, idx) => (
                <div key={idx} className="booking-item-row">
                  <span>
                    {item.quantity} ×{' '}
                    {item.tier === 'meet_greet'
                      ? 'Meet & Greet'
                      : item.tier}
                  </span>
                  <strong>${item.price?.toLocaleString()} ea</strong>
                </div>
              ))}
            </div>

            <div className="booking-card-bottom">
              <strong className="booking-total">
                Total: ${b.totalAmount?.toLocaleString()}
              </strong>

              {b.status === 'pending' && (
                <button
                  className="btn-outline small-btn"
                  onClick={() => handleCancel(b._id)}
                >
                  Cancel Booking
                </button>
              )}
            </div>

            {b.status === 'pending' && (
              <p className="pending-warning">
                ⚠ Payment not completed — contact customer support with your
                Booking ID to finish payment.
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}