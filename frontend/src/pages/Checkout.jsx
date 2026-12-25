import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import AuthModal from '../components/AuthModal';

export default function Checkout() {
  const { ticketId } = useParams();
  const { user } = useAuth();

  const [ticket, setTicket] = useState(null);
  const [event, setEvent] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [email, setEmail] = useState(user?.email || '');
  const [step, setStep] = useState('detail'); // detail -> email -> done
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showAuth, setShowAuth] = useState(false);

  useEffect(() => {
    setLoading(true);
    api.get(`/tickets/${ticketId}`)
      .then((res) => {
        setTicket(res.data.ticket);
        setEvent(res.data.event);
      })
      .catch((err) => setError(err.response?.data?.message || 'Ticket not found'))
      .finally(() => setLoading(false));
  }, [ticketId]);

  useEffect(() => {
    if (user?.email && !email) setEmail(user.email);
  }, [user]);

  if (loading) {
    return <div className="container"><p style={{ color: '#94a3b8' }}>Loading ticket...</p></div>;
  }

  if (error || !ticket || !event) {
    return (
      <div className="container">
        <p style={{ color: '#f87171' }}>{error || 'Ticket not found'}</p>
        <Link to="/events" className="btn" style={{ display: 'inline-block', marginTop: '12px' }}>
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

  return (
    <div className="container">
      <Link to={`/events/${event._id}`} style={{ color: '#94a3b8', fontSize: '14px' }}>
        ← Back to listings
      </Link>

      {/* Mini Map + Highlighted section */}
      <div className="checkout-map-box">
        <div className="arena-stage" style={{ marginBottom: '10px' }}>STAGE</div>
        <div className="arena-bowl" style={{ marginTop: '10px' }}>
          <div className="arena-zone upper">201</div>
          <div className="arena-zone upper">202</div>
          <div className="arena-zone premium">106</div>
          <div className="arena-zone vip">VIP</div>
          <div className="arena-zone premium">108</div>
          <div className="arena-zone standard highlighted">
            {ticket.tier === 'standard' ? '213' : '213'}
          </div>
        </div>
      </div>

      {/* Section Summary */}
      <div className="checkout-summary">
        <div>
          <span className="lowest-label">Lowest Price in Section</span>
          <h1>{sectionName}</h1>
          <p>{rowName} | Super Seller</p>
          <span className="lowest-label" style={{ color: '#ec4899' }}>
            See all tickets in this section
          </span>
        </div>

        <div style={{ textAlign: 'right' }}>
          <span className="score-badge">8.2 Great</span>
          <p style={{ color: '#94a3b8', fontSize: '13px' }}>Fees included</p>
          <div className="checkout-price">${ticket.price.toLocaleString()} <span>ea</span></div>
        </div>
      </div>

      <div className="value-box">
        <h3>8.2 Great Value</h3>
        <p>
          Value Score analyzes price trends, fan demand, and available seating so you get the best bang for your buck.
        </p>
      </div>

      {/* Event & Venue */}
      <div className="checkout-info-block">
        <h3>📅 {event.artist?.name || event.title}</h3>
        <p>{formattedDate}</p>
      </div>

      <div className="checkout-info-block">
        <h3>📍 {event.venue?.name}</h3>
        <p>{event.venue?.address}, {event.venue?.city}</p>
      </div>

      {error && <p style={{ color: '#f87171', marginBottom: '12px' }}>{error}</p>}

      {/* Step 1: Quantity + Checkout button */}
      {step === 'detail' && (
        <div className="checkout-bottom">
          <select
            value={quantity}
            onChange={(e) => setQuantity(Number(e.target.value))}
            className="qty-select"
          >
            {Array.from({ length: Math.min(10, available) }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n} {n === 1 ? 'ticket' : 'tickets'} — ${(ticket.price * n).toLocaleString()}
              </option>
            ))}
          </select>

          <button className="checkout-btn" onClick={handleCheckoutClick}>
            Checkout
          </button>
        </div>
      )}

      {/* Step 2: Email address to receive tickets */}
      {step === 'email' && (
        <form className="email-checkout-box" onSubmit={handleConfirm}>
          <h2>Enter your email address to receive tickets</h2>
          <p style={{ color: '#94a3b8', fontSize: '14px' }}>
            Quantity: {quantity} × {label} — Total: ${total.toLocaleString()}
          </p>

          <input
            type="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{ width: '100%' }}
          />

          <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
            <button
              type="button"
              className="btn-outline"
              onClick={() => setStep('detail')}
              style={{ flex: 1 }}
            >
              Back
            </button>
            <button
              type="submit"
              className="btn"
              disabled={submitting}
              style={{ flex: 2 }}
            >
              {submitting ? 'Confirming...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      )}

      {/* Step 3: Done -> Message customer support for payment */}
      {step === 'done' && booking && (
        <div className="email-checkout-box">
          <h2 style={{ color: '#4ade80' }}>✅ Booking Created — Pending Payment</h2>
          <p style={{ color: '#e2e8f0' }}>
            Your reservation is saved under status <strong>PENDING</strong>.
            No payment has been charged yet.
          </p>

          <div className="support-message">
            <h3>💬 Message customer support for payment</h3>
            <p>
              To complete payment and receive your tickets at <strong>{email}</strong>,
              please contact TicketNova customer support and quote your Booking ID:
            </p>
            <p style={{ color: '#c4b5fd', fontWeight: 700 }}>
              Booking ID: {booking._id}
            </p>
            <p style={{ color: '#94a3b8', fontSize: '14px' }}>
              Support: support@ticketnova.com • WhatsApp: +1 (800) 555-0199
            </p>
          </div>

          <Link
            to="/my-bookings"
            className="btn"
            style={{ display: 'inline-block', marginTop: '14px', width: '100%', textAlign: 'center' }}
          >
            View My Bookings
          </Link>
        </div>
      )}

      {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}
    </div>
  );
}