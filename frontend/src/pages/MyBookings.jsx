import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function MyBookings() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadBookings = () => {
    setLoading(true);
    api.get('/bookings/my')
      .then((res) => setBookings(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Could not load bookings'))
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

  if (!user) {
    return (
      <div className="container">
        <h1 className="page-title">My Bookings</h1>
        <p style={{ color: '#94a3b8' }}>Please sign in to view your bookings.</p>
      </div>
    );
  }

  return (
    <div className="container">
      <h1 className="page-title">My Bookings</h1>

      {loading && <p style={{ color: '#94a3b8' }}>Loading bookings...</p>}
      {error && <p style={{ color: '#f87171' }}>{error}</p>}

      {!loading && bookings.length === 0 && (
        <div>
          <p style={{ color: '#94a3b8', marginBottom: '14px' }}>
            You have no bookings yet.
          </p>
          <Link to="/events" className="btn">
            Browse Events
          </Link>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {bookings.map((b) => (
          <div key={b._id} className="booking-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h3 style={{ fontSize: '18px' }}>
                  {b.event?.title || 'Event'}
                </h3>
                <p style={{ color: '#94a3b8', fontSize: '14px' }}>
                  📍 {b.event?.venue?.name}, {b.event?.venue?.city}
                </p>
                <p style={{ color: '#94a3b8', fontSize: '14px', marginTop: '4px' }}>
                  Booked on {new Date(b.createdAt).toLocaleDateString()}
                </p>
              </div>

              <span className={`status-badge status-${b.status}`}>
                {b.status.toUpperCase()}
              </span>
            </div>

            <div style={{ marginTop: '12px', borderTop: '1px solid var(--border)', paddingTop: '10px' }}>
              {b.items?.map((item, idx) => (
                <p key={idx} style={{ fontSize: '14px', color: '#e2e8f0' }}>
                  {item.quantity} × {item.tier} — ${item.price} each
                </p>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px' }}>
              <strong style={{ color: '#c4b5fd' }}>
                Total: ${b.totalAmount?.toLocaleString()}
              </strong>

              {b.status === 'pending' && (
                <button
                  className="btn-outline"
                  onClick={() => handleCancel(b._id)}
                  style={{ padding: '6px 12px', fontSize: '13px' }}
                >
                  Cancel Booking
                </button>
              )}
            </div>

            {b.status === 'pending' && (
              <p style={{ color: '#fbbf24', fontSize: '13px', marginTop: '8px' }}>
                ⚠ Payment not completed — booking is pending verification.
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}