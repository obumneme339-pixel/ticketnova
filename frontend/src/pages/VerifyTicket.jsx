import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../services/api';
import Seo from '../components/Seo';
import { useAuth } from '../context/AuthContext';

function tierLabel(tier) {
  const map = {
    standard: 'Standard',
    premium: 'Premium',
    vip: 'VIP',
    meet_greet: 'Meet & Greet',
  };
  return map[tier] || String(tier || '').charAt(0).toUpperCase() + String(tier || '').slice(1);
}

const STATUS_LABEL = {
  valid: 'VALID TICKET',
  pending: 'PENDING BOOKING — NOT YET VALID',
  cancelled: 'BOOKING CANCELLED — INVALID',
  refunded: 'BOOKING REFUNDED — INVALID',
  not_found: 'TICKET NOT FOUND',
  invalid: 'INVALID TICKET',
};

export default function VerifyTicket() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [checkInLoading, setCheckInLoading] = useState(false);
  const [checkInMsg, setCheckInMsg] = useState('');
  const [checkInErr, setCheckInErr] = useState('');

  const load = () => {
    setLoading(true);
    api
      .get(`/bookings/verify/${id}`)
      .then((res) => setData(res.data))
      .catch(() => setData({ valid: false, status: 'error' }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const isAdmin = user && user.role === 'admin';
  const canCheckIn =
    isAdmin && data && data.valid && data.ticket && !data.ticket.checkedIn;

  const handleCheckIn = async () => {
    if (!data?.ticket?.code) return;
    if (
      !window.confirm(
        'Mark this ticket as checked in? This cannot be undone.'
      )
    )
      return;

    setCheckInLoading(true);
    setCheckInErr('');
    setCheckInMsg('');
    try {
      await api.post(`/bookings/verify/${data.ticket.code}/check-in`);
      setCheckInMsg('Ticket checked in successfully.');
      load();
    } catch (err) {
      setCheckInErr(
        err.response?.data?.message || 'Could not check in this ticket'
      );
    } finally {
      setCheckInLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="container" style={{ padding: '60px 20px', maxWidth: 640 }}>
        <p className="muted-text">Verifying ticket...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="container" style={{ padding: '60px 20px', maxWidth: 640 }}>
        <p className="error-text">Could not load verification</p>
      </div>
    );
  }

  const statusKey = data.status || 'invalid';
  const isValid = data.valid === true;
  const isPending = statusKey === 'pending';
  const isInvalid = !isValid && !isPending;

  const statusColorClass = isValid
    ? 'verify-status-valid'
    : isPending
    ? 'verify-status-pending'
    : 'verify-status-invalid';

  const statusIcon = isValid ? '✓' : isPending ? '⏳' : '✗';

  const formattedDate = data.event?.date
    ? new Date(data.event.date).toLocaleString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : '';

  const checkedIn = data.ticket?.checkedIn === true;

  return (
    <div className="container verify-page" style={{ maxWidth: 640 }}>
      <Seo
        title="Verify Ticket | TicketNova"
        description="Verify a TicketNova ticket."
      />

      <div className={`verify-hero ${statusColorClass}`}>
        <div className="verify-icon">{statusIcon}</div>
        <h1>
          {checkedIn && isValid
            ? 'ALREADY USED'
            : STATUS_LABEL[statusKey] || 'VERIFICATION RESULT'}
        </h1>
        {isValid && !checkedIn && (
          <p className="verify-sub">
            Booking approved • Payment confirmed • Valid ticket
          </p>
        )}
        {isValid && checkedIn && (
          <p className="verify-sub">
            Checked in on{' '}
            {data.ticket?.checkedInAt
              ? new Date(data.ticket.checkedInAt).toLocaleString()
              : 'earlier'}
          </p>
        )}
        {isPending && (
          <p className="verify-sub">
            This booking has not been confirmed by the administrator yet.
          </p>
        )}
        {isInvalid && (
          <p className="verify-sub">
            This ticket is not valid for entry. Contact support if you believe
            this is an error.
          </p>
        )}
      </div>

      {data.event && (
        <div className="verify-card">
          <div className="verify-row">
            <span className="info-label">ARTIST</span>
            <strong>{data.event.artist?.name || data.event.title || '—'}</strong>
          </div>
          <div className="verify-row">
            <span className="info-label">EVENT</span>
            <strong>{data.event.title || '—'}</strong>
          </div>
          <div className="verify-row">
            <span className="info-label">DATE &amp; TIME</span>
            <strong>{formattedDate || '—'}</strong>
          </div>
          <div className="verify-row">
            <span className="info-label">VENUE</span>
            <strong>
              {data.event.venue?.name || '—'}
              {data.event.venue?.city ? `, ${data.event.venue.city}` : ''}
            </strong>
          </div>
        </div>
      )}

      <div className="verify-card">
        <div className="verify-row">
          <span className="info-label">CUSTOMER</span>
          <strong>{data.customer?.name || '—'}</strong>
        </div>
        <div className="verify-row">
          <span className="info-label">BOOKING REFERENCE</span>
          <code>{data.bookingId}</code>
        </div>
        {data.ticket && (
          <>
            <div className="verify-row">
              <span className="info-label">TICKET ID</span>
              <code>{data.ticket.code}</code>
            </div>
            <div className="verify-row">
              <span className="info-label">CATEGORY</span>
              <strong>{tierLabel(data.ticket.tier)}</strong>
            </div>
            <div className="verify-row">
              <span className="info-label">PRICE</span>
              <strong>
                ${Number(data.ticket.price || 0).toLocaleString()}
              </strong>
            </div>
          </>
        )}
        <div className="verify-row">
          <span className="info-label">PAYMENT STATUS</span>
          <strong>
            {isValid ? 'PAYMENT CONFIRMED' : 'PAYMENT NOT CONFIRMED'}
          </strong>
        </div>
        <div className="verify-row">
          <span className="info-label">BOOKING STATUS</span>
          <strong>{String(data.status || '').toUpperCase()}</strong>
        </div>
        {checkedIn && (
          <div className="verify-row">
            <span className="info-label">CHECK-IN STATUS</span>
            <strong style={{ color: '#f59e0b' }}>
              ALREADY USED —{' '}
              {data.ticket?.checkedInAt
                ? new Date(data.ticket.checkedInAt).toLocaleString()
                : 'time unknown'}
            </strong>
          </div>
        )}
      </div>

      {isAdmin && data.ticket && (
        <div className="verify-admin-panel">
          <h3>Admin Check-In</h3>
          {canCheckIn ? (
            <>
              <p className="muted-text">
                Mark this ticket as used at the venue entrance.
              </p>
              <button
                type="button"
                className="btn"
                onClick={handleCheckIn}
                disabled={checkInLoading}
              >
                {checkInLoading
                  ? 'Checking in...'
                  : 'Mark Ticket as Checked In'}
              </button>
            </>
          ) : checkedIn ? (
            <p className="muted-text">
              This ticket has already been checked in
              {data.ticket?.checkedInAt
                ? ` on ${new Date(data.ticket.checkedInAt).toLocaleString()}`
                : ''}
              .
            </p>
          ) : !isValid ? (
            <p className="muted-text">
              Ticket cannot be checked in because the booking is not confirmed.
            </p>
          ) : null}

          {checkInMsg && (
            <div className="admin-success-box" style={{ marginTop: 10 }}>
              {checkInMsg}
            </div>
          )}
          {checkInErr && (
            <div className="checkout-error-box" style={{ marginTop: 10 }}>
              {checkInErr}
            </div>
          )}
        </div>
      )}

      {!user && (
        <p className="muted-text" style={{ textAlign: 'center', marginTop: 16 }}>
          Sign in as an administrator to check in this ticket.
        </p>
      )}
    </div>
  );
}