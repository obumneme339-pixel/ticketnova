import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

function tierLabel(tier) {
  return tier === 'meet_greet'
    ? 'Meet & Greet'
    : String(tier || '').charAt(0).toUpperCase() + String(tier || '').slice(1);
}

export default function MyBookings() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [refundTarget, setRefundTarget] = useState(null);
  const [refundReason, setRefundReason] = useState('');
  const [refundSubmitting, setRefundSubmitting] = useState(false);

  const loadBookings = () => {
    setLoading(true);
    api
      .get('/bookings/my')
      .then((res) => setBookings(res.data || []))
      .catch((err) =>
        setError(err.response?.data?.message || 'Could not load bookings')
      )
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (user) loadBookings();
  }, [user]);

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this pending booking?')) return;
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

  const openRefundModal = (b) => {
    setRefundTarget(b);
    setRefundReason('');
  };

  const submitRefund = async (e) => {
    e.preventDefault();
    if (!refundTarget) return;
    setRefundSubmitting(true);
    setError('');
    try {
      await api.post(`/bookings/${refundTarget._id}/refund-request`, {
        reason: refundReason,
      });
      setRefundTarget(null);
      loadBookings();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not submit refund request');
    } finally {
      setRefundSubmitting(false);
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
                {String(b.status || '').toUpperCase()}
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
                    {item.quantity} × {tierLabel(item.tier)}
                  </span>
                  <strong>${Number(item.price || 0).toLocaleString()}</strong>
                </div>
              ))}
            </div>

            <div className="booking-card-bottom">
              <strong className="booking-total">
                {t('total')}: ${Number(b.totalAmount || 0).toLocaleString()}
              </strong>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {b.status === 'confirmed' && (
                  <Link
                    to={`/ticket/${b._id}`}
                    className="btn-outline small-btn"
                  >
                    View Ticket / QR
                  </Link>
                )}

                {b.status === 'confirmed' &&
                  b.refundStatus !== 'requested' &&
                  b.refundStatus !== 'approved' && (
                    <button
                      type="button"
                      className="btn-outline small-btn"
                      onClick={() => openRefundModal(b)}
                    >
                      Request Refund
                    </button>
                  )}

                {b.status === 'pending' && (
                  <button
                    type="button"
                    className="btn-outline small-btn"
                    onClick={() => handleCancel(b._id)}
                  >
                    {t('cancelBooking')}
                  </button>
                )}
              </div>
            </div>

            {b.status === 'pending' && (
              <p className="pending-warning">{t('paymentPendingNote')}</p>
            )}

            {b.status === 'confirmed' && b.refundStatus === 'requested' && (
              <p className="pending-warning">
                Refund requested — awaiting admin review.
              </p>
            )}

            {b.refundStatus === 'rejected' && (
              <p className="pending-warning">
                Refund request rejected
                {b.refundNote ? `: ${b.refundNote}` : '.'}
              </p>
            )}

            {b.status === 'refunded' && (
              <p className="pending-warning">
                This booking has been refunded
                {b.refundAmount
                  ? ` ($${Number(b.refundAmount).toLocaleString()})`
                  : ''}
                .
              </p>
            )}
          </div>
        ))}
      </div>

      {refundTarget && (
        <div
          className="modal-backdrop"
          onClick={() => setRefundTarget(null)}
        >
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Request Refund</h2>
            <p style={{ fontSize: '14px', color: '#cbd5e1' }}>
              Booking #{String(refundTarget._id).slice(-6).toUpperCase()} —{' '}
              {refundTarget.event?.title}
            </p>

            <form
              onSubmit={submitRefund}
              style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
            >
              <label className="field-label">Reason for refund</label>
              <textarea
                rows={3}
                required
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="Tell us why you're requesting a refund..."
              />

              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  className="btn"
                  type="submit"
                  disabled={refundSubmitting}
                  style={{ flex: 1 }}
                >
                  {refundSubmitting ? 'Submitting...' : 'Submit Refund Request'}
                </button>
                <button
                  type="button"
                  className="btn-outline"
                  style={{ flex: 1 }}
                  onClick={() => setRefundTarget(null)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}