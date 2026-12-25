import { useEffect, useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import AuthModal from '../components/AuthModal';

// Replace these two values later when your support email & WhatsApp are ready
const SUPPORT_EMAIL = 'support@ticketnova.com';
const SUPPORT_WHATSAPP = '+1 (800) 555-0199';

export default function Checkout() {
  const { ticketId } = useParams();
  const [searchParams] = useSearchParams();
  const qtyFromUrl = Number(searchParams.get('qty')) || 1;
  const { user } = useAuth();

  const [ticket, setTicket] = useState(null);
  const [event, setEvent] = useState(null);
  const [quantity, setQuantity] = useState(qtyFromUrl);
  const [email, setEmail] = useState(user?.email || '');
  const [step, setStep] = useState('detail'); // detail -> email -> done
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showAuth, setShowAuth] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/tickets/${ticketId}`)
      .then((res) => {
        setTicket(res.data.ticket);
        setEvent(res.data.event);
        const avail = res.data.ticket.quantity - res.data.ticket.sold;
        const safeQty = Math.max(1, Math.min(qtyFromUrl, Math.max(1, avail)));
        setQuantity(safeQty);
      })
      .catch((err) =>
        setError(err.response?.data?.message || 'Ticket not found')
      )
      .finally(() => setLoading(false));
  }, [ticketId, qtyFromUrl]);

  useEffect(() => {
    if (user?.email && !email) setEmail(user.email);
  }, [user, email]);

  if (loading) {
    return (
      <div className="container">
        <p className="muted-text">Loading ticket details...</p>
      </div>
    );
  }

  if (error || !ticket || !event) {
    return (
      <div className="container">
        <p className="error-text">{error || 'Ticket not found'}</p>
        <Link to="/events" className="btn" style={{ marginTop: '12px' }}>
          Back to Events
        </Link>
      </div>
    );
  }

  const available = ticket.quantity - ticket.sold;
  const label =
    ticket.tier === 'meet_greet'
      ? 'Meet & Greet'
      : ticket.tier.charAt(0).toUpperCase() + ticket.tier.slice(1);

  const sectionName =
    ticket.tier === 'vip'
      ? 'Floor VIP'
      : ticket.tier === 'premium'
      ? 'Lower Level Premium'
      : ticket.tier === 'meet_greet'
      ? 'Backstage Meet & Greet'
      : 'Upper Level 213';

  const rowName =
    ticket.tier === 'vip'
      ? 'Row A'
      : ticket.tier === 'premium'
      ? 'Row 12'
      : ticket.tier === 'meet_greet'
      ? 'Official Package'
      : 'Row 22';

  const formattedDate = new Date(event.date).toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  const total = ticket.price * quantity;

  const handleCheckoutClick = () => {
    setError('');
    if (!user) {
      setShowAuth(true);
      return;
    }
    setEmail(user.email || email);
    setStep('email');
  };

  const handleConfirm = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/bookings', {
        eventId: event._id,
        items: [{ ticketId: ticket._id, quantity }],
      });
      setBooking(res.data.booking);
      setStep('done');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create booking');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyBookingId = async () => {
    if (!booking?._id) return;
    try {
      await navigator.clipboard.writeText(booking._id);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      const textArea = document.createElement('textarea');
      textArea.value = booking._id;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    }
  };

  return (
    <div className="container">
      <Link to={`/events/${event._id}`} className="back-link">
        ← Back to listings
      </Link>

      {step !== 'done' && (
        <>
          {/* Arena Preview */}
          <div className="checkout-map-box">
            <div className="arena-map-top">
              <span className="arena-map-label">{event.venue?.name}</span>
              <span className="arena-map-city">{event.venue?.city}</span>
            </div>
            <div className="arena-stage">STAGE</div>
            <div className="arena-bowl-grid" style={{ marginTop: '14px' }}>
              <div className="arena-zone upper">201</div>
              <div className="arena-zone upper">202</div>
              <div className="arena-zone premium">106</div>
              <div className="arena-zone vip">VIP</div>
              <div className="arena-zone premium">108</div>
              <div className="arena-zone standard highlighted">213</div>
            </div>
            <p className="map-caption">
              Highlighted section: {ticket.tier === 'vip' ? 'VIP Floor' : 'Section 213'}
            </p>
          </div>

          {/* Section Summary */}
          <div className="checkout-summary">
            <div>
              <span className="lowest-label">Lowest Price in Section</span>
              <h1>{sectionName}</h1>
              <p className="checkout-row-meta">
                {rowName} • Super Seller • Verified Resale
              </p>
              <span className="section-availability">
                {available} {available === 1 ? 'ticket' : 'tickets'} remaining
              </span>
            </div>

            <div className="checkout-price-box">
              <span className="score-badge">8.2 Great</span>
              <p className="fees-sub">Fees included</p>
              <div className="checkout-price">
                ${ticket.price.toLocaleString()} <span>ea</span>
              </div>
            </div>
          </div>

          <div className="value-box">
            <h3>8.2 Great Value</h3>
            <p>
              Value Score analyzes price trends, fan demand, and available
              seating so you get the best experience for your budget.
            </p>
          </div>

          {/* Event Info */}
          <div className="info-card-row">
            <div className="checkout-info-block">
              <div className="info-label">EVENT</div>
              <h3>{event.artist?.name || event.title}</h3>
              <p>{formattedDate}</p>
            </div>

            <div className="checkout-info-block">
              <div className="info-label">VENUE</div>
              <h3>{event.venue?.name}</h3>
              <p>
                {event.venue?.address}
                {event.venue?.address ? ', ' : ''}
                {event.venue?.city}
              </p>
            </div>
          </div>
        </>
      )}

      {error && (
        <p className="error-text" style={{ marginBottom: '12px' }}>
          {error}
        </p>
      )}

      {/* Step 1: Quantity + Checkout */}
      {step === 'detail' && (
        <div className="checkout-bottom">
          <select
            value={quantity}
            onChange={(e) => setQuantity(Number(e.target.value))}
            className="qty-select"
          >
            {Array.from(
              { length: Math.min(10, Math.max(1, available)) },
              (_, i) => i + 1
            ).map((n) => (
              <option key={n} value={n}>
                {n} {n === 1 ? 'ticket' : 'tickets'} — $
                {(ticket.price * n).toLocaleString()}
              </option>
            ))}
          </select>

          <button className="checkout-btn" onClick={handleCheckoutClick}>
            Checkout • ${total.toLocaleString()}
          </button>
        </div>
      )}

      {/* Step 2: Email + Order Summary */}
      {step === 'email' && (
        <form className="email-checkout-box" onSubmit={handleConfirm}>
          <h2>Enter your email address to receive tickets</h2>

          <div className="order-summary-table">
            <div className="summary-row">
              <span>Ticket Tier</span>
              <strong>{label}</strong>
            </div>
            <div className="summary-row">
              <span>Section / Row</span>
              <strong>
                {sectionName} • {rowName}
              </strong>
            </div>
            <div className="summary-row">
              <span>Quantity</span>
              <strong>{quantity}</strong>
            </div>
            <div className="summary-row">
              <span>Price per ticket</span>
              <strong>${ticket.price.toLocaleString()}</strong>
            </div>
            <div className="summary-row summary-total">
              <span>Total Due</span>
              <strong>${total.toLocaleString()}</strong>
            </div>
          </div>

          <label className="field-label">Email Address</label>
          <input
            type="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{ width: '100%' }}
          />

          <div className="email-step-actions">
            <button
              type="button"
              className="btn-outline"
              onClick={() => setStep('detail')}
            >
              Back
            </button>
            <button type="submit" className="btn" disabled={submitting}>
              {submitting ? 'Creating Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      )}

      {/* Step 3: Professional Receipt + Copy Booking ID */}
      {step === 'done' && booking && (
        <div className="receipt-card">
          <div className="receipt-header">
            <div>
              <span className="status-badge status-pending">
                PENDING PAYMENT
              </span>
              <h2>Booking Created Successfully</h2>
              <p className="muted-text">
                Your reservation is held under pending status. No payment has
                been charged yet.
              </p>
            </div>
          </div>

          {/* Booking ID with Copy Button */}
          <div className="booking-id-box">
            <div>
              <span className="info-label">BOOKING ID</span>
              <div className="booking-id-value">{booking._id}</div>
            </div>
            <button
              type="button"
              className="copy-btn"
              onClick={handleCopyBookingId}
            >
              {copiedId ? 'Copied ✓' : 'Copy ID'}
            </button>
          </div>

          {/* Receipt Summary */}
          <div className="order-summary-table">
            <div className="summary-row">
              <span>Event</span>
              <strong>{event.title}</strong>
            </div>
            <div className="summary-row">
              <span>Venue</span>
              <strong>
                {event.venue?.name}, {event.venue?.city}
              </strong>
            </div>
            <div className="summary-row">
              <span>Tickets</span>
              <strong>
                {quantity} × {label} ({sectionName} • {rowName})
              </strong>
            </div>
            <div className="summary-row">
              <span>Delivery Email</span>
              <strong>{email}</strong>
            </div>
            <div className="summary-row summary-total">
              <span>Total Amount</span>
              <strong>${booking.totalAmount?.toLocaleString()}</strong>
            </div>
          </div>

          {/* Payment Support Box */}
          <div className="support-message">
            <h3>Complete Payment with Customer Support</h3>
            <p>
              To complete payment and receive your tickets at{' '}
              <strong>{email}</strong>, message TicketNova customer support and
              quote your Booking ID above.
            </p>
            <div className="support-contact-grid">
              <div className="support-contact-item">
                <span className="info-label">EMAIL SUPPORT</span>
                <strong>{SUPPORT_EMAIL}</strong>
              </div>
              <div className="support-contact-item">
                <span className="info-label">WHATSAPP SUPPORT</span>
                <strong>{SUPPORT_WHATSAPP}</strong>
              </div>
            </div>
            <p className="support-note">
              Your booking will be confirmed by our team after payment is
              verified.
            </p>
          </div>

          <div className="receipt-actions">
            <Link to="/my-bookings" className="btn">
              View My Bookings
            </Link>
            <Link to="/events" className="btn-outline">
              Back to Events
            </Link>
          </div>
        </div>
      )}

      {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}
    </div>
  );
}