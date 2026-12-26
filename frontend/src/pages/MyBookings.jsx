import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export default function MyBookings() {
  const { user } = useAuth();
  const { t } = useLanguage();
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
        <h1 className="page-title">{t('myBookings')}</h1>
        <p className="muted-text">{t('signIn')}</p>
      </div>
    );
  }

  return (
    <div className="container">
      <h1 className="page-title">{t('myBookings')}</h1>

      {loading && <p className="muted-text">{t('loading')}</p>}
      {error && <p className="error-text">{error}</p>}

      {!loading && bookings.length === 0 && (
        <div className="empty-box">
          <p style={{ marginBottom: '12px' }}>{t('noBookings')}</p>
          <Link to="/events" className="btn">
            {t('browseEvents')}
          </Link>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {bookings.map((b) => (
          <div key={b._id} className="booking-card">
            <div className="booking-card-top">
              <div>
                <h3>{b.event?.title || t('event')}</h3>
                <p className="muted-text">
                  {b.event?.venue?.name} • {b.event?.venue?.city}
                </p>
                <p className="muted-text" style={{ marginTop: '2px' }}>
                  {t('bookedOn')} {new Date(b.createdAt).toLocaleDateString()}
                </p>
              </div>
              <span className={`status-badge status-${b.status}`}>
                {b.status.toUpperCase()}
              </span>
            </div>

            <div className="booking-id-strip">
              <span className="info-label">{t('bookingId')}</span>
              <strong className="mono-id">{b._id}</strong>
              <button
                type="button"
                className="copy-btn small-copy"
                onClick={() => handleCopy(b._id)}
              >
                {copiedId === b._id ? t('copied') : t('copyBookingId')}
              </button>
            </div>

            <div className="booking-items-list">
              {b.items?.map((item, idx) => (
                <div key={idx} className="booking-item-row">
                  <span>
                    {item.quantity} ×{' '}
                    {item.tier === 'meet_greet' ? t('meetGreet') : item.tier}
                  </span>
                  <strong>${item.price?.toLocaleString()}</strong>
                </div>
              ))}
            </div>

            <div className="booking-card-bottom">
              <strong className="booking-total">
                {t('total')}: ${b.totalAmount?.toLocaleString()}
              </strong>

              {b.status === 'pending' && (
                <button
                  className="btn-outline small-btn"
                  onClick={() => handleCancel(b._id)}
                >
                  {t('cancelBooking')}
                </button>
              )}
            </div>

            {b.status === 'pending' && (
              <p className="pending-warning">{t('paymentPendingNote')}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}