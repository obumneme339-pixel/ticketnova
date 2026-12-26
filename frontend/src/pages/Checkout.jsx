import { useEffect, useState } from 'react';
import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import AuthModal from '../components/AuthModal';

const SUPPORT_EMAIL = 'support@ticketnova.com';
const SUPPORT_WHATSAPP = '+1 (800) 555-0199';
const SUPPORT_TELEGRAM = '@TicketNovaSupport';

export default function Checkout() {
  const { ticketId } = useParams();
  const [searchParams] = useSearchParams();
  const qtyFromUrl = Number(searchParams.get('qty')) || 1;
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useLanguage();

  const [ticket, setTicket] = useState(null);
  const [event, setEvent] = useState(null);
  const [quantity, setQuantity] = useState(qtyFromUrl);
  const [email, setEmail] = useState(user?.email || '');
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showAuth, setShowAuth] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [showEmailStep, setShowEmailStep] = useState(false);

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
        <p className="muted-text">{t('loading')}</p>
      </div>
    );
  }

  if (error || !ticket || !event) {
    return (
      <div className="container">
        <p className="error-text">{error || 'Ticket not found'}</p>
        <Link to="/events" className="btn" style={{ marginTop: '12px' }}>
          {t('backToEvents')}
        </Link>
      </div>
    );
  }

  const available = Math.max(0, ticket.quantity - ticket.sold);
  const maxQty = Math.min(10, Math.max(1, available));

  const isStandard = ticket.tier === 'standard';
  const isPremium = ticket.tier === 'premium';
  const isVip = ticket.tier === 'vip';
  const isMeet = ticket.tier === 'meet_greet';

  const sectionName = isMeet
    ? 'Backstage Meet & Greet'
    : isVip
    ? 'Floor VIP'
    : isPremium
    ? 'Lower Level Premium'
    : 'Upper Level Standard';

  const rowName = isMeet
    ? 'Official Package'
    : isVip
    ? 'Row A'
    : isPremium
    ? 'Row 9'
    : 'Row 22';

  const scoreText = isMeet ? '9.9' : isVip ? '9.5' : isPremium ? '8.9' : '8.4';
  const scoreLabel = isMeet
    ? 'Official VIP'
    : isVip
    ? 'Excellent'
    : isPremium
    ? 'Very Good'
    : 'Great Value';

  const formattedDate = new Date(event.date).toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  const tierLabel = isMeet
    ? t('meetGreet')
    : isVip
    ? t('vip')
    : isPremium
    ? t('premium')
    : t('standard');

  const total = ticket.price * quantity;
  const activePriceText = `$${ticket.price.toLocaleString()}`;

  const handleCheckoutClick = () => {
    setError('');
    if (!user) {
      setShowAuth(true);
      return;
    }
    setShowEmailStep(true);
  };

  const handleConfirmBooking = async (e) => {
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
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create booking');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyId = async () => {
    if (!booking?._id) return;
    try {
      await navigator.clipboard.writeText(booking._id);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      const el = document.createElement('textarea');
      el.value = booking._id;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    }
  };

  return (
    <div className="vs-page">
      <div className="vs-container">
        {!booking ? (
          <>
            {/* Large Dynamic Map */}
            <div className="vs-checkout-top">
              <button
                className="vs-square-back"
                onClick={() => navigate(`/events/${event._id}`)}
              >
                ←
              </button>

              <div className="vs-large-map">
                <div className="vs-map-col">
                  <div className="vs-sec gray">203</div>
                  <div className="vs-sec gray">202</div>
                  <div className="vs-sec gray">201</div>
                  <div className="vs-sec gray">103</div>
                  <div className="vs-sec gray">102</div>
                  <div className="vs-sec gray">101</div>
                </div>

                <div className="vs-map-top-row">
                  <div className="vs-sec gray">105</div>
                  <div
                    className={`vs-sec ${
                      isPremium ? 'pink-active highlighted-wrap' : 'gray'
                    }`}
                  >
                    {isPremium && (
                      <span className="vs-price-bubble">{activePriceText}</span>
                    )}
                    106
                  </div>
                  <div className="vs-sec gray">107</div>
                  <div className="vs-sec gray">108</div>
                  <div className="vs-sec gray">109</div>
                </div>

                <div className="vs-map-center-row">
                  <div className="vs-stage-pill">STAGE</div>
                  <div
                    className={`vs-floor-rect ${
                      isVip ? 'floor-active highlighted-wrap' : ''
                    }`}
                  >
                    {isVip && (
                      <span className="vs-price-bubble">{activePriceText}</span>
                    )}
                    {isMeet ? 'MEET & GREET' : 'FLOOR'}
                  </div>
                  <div
                    className={`vs-mix-square ${
                      isMeet ? 'mix-active highlighted-wrap' : ''
                    }`}
                  >
                    {isMeet && (
                      <span className="vs-price-bubble">{activePriceText}</span>
                    )}
                    {isMeet ? 'VIP' : 'MIX'}
                  </div>

                  <div className="vs-map-right-col">
                    <div className="vs-sec gray">111</div>
                    <div className="vs-sec gray">112</div>
                    <div className="vs-sec gray">113</div>
                    <div
                      className={`vs-sec ${
                        isStandard ? 'teal-selected highlighted-wrap' : 'gray'
                      }`}
                    >
                      {isStandard && (
                        <span className="vs-price-bubble">{activePriceText}</span>
                      )}
                      213
                    </div>
                    <div className="vs-sec gray">214</div>
                    <div className="vs-sec gray">215</div>
                  </div>
                </div>

                <div className="vs-map-bottom-row">
                  <div className="vs-sec gray">121</div>
                  <div className="vs-sec gray">120</div>
                  <div className="vs-sec gray">119</div>
                  <div className="vs-sec gray">118</div>
                  <div className="vs-sec gray">219</div>
                  <div className="vs-sec gray">218</div>
                </div>
              </div>
            </div>

            <div className="vs-section-summary">
              <div>
                <p className="vs-lowest-green">{t('lowestPriceSection')}</p>
                <h1>{sectionName}</h1>
                <p className="vs-row-super">
                  {rowName} | <span className="vs-check-badge">✔</span>{' '}
                  {t('superSeller')}
                </p>
                <Link to={`/events/${event._id}`} className="vs-pink-link">
                  {t('seeAllTickets')}
                </Link>
              </div>

              <div className="vs-summary-right">
                <div className="vs-score-box">
                  <span>{scoreText}</span>
                  <span>{scoreLabel}</span>
                </div>
                <p className="vs-fees-small">{t('feesIncluded')}</p>
                <div className="vs-summary-price">
                  ${ticket.price.toLocaleString()} <span>{t('ea')}</span>
                </div>
              </div>
            </div>

            <hr className="vs-divider" />

            <div className="vs-value-section">
              <div className="vs-value-header">
                <span className="vs-score-pill score-emerald">
                  {scoreText} {scoreLabel}
                </span>
              </div>
              <p>{t('valueDesc')}</p>
            </div>

            <hr className="vs-divider" />

            <div className="vs-info-row">
              <span className="vs-info-icon">📅</span>
              <div>
                <h3>{event.artist?.name || event.title}</h3>
                <p>{formattedDate}</p>
              </div>
            </div>

            <div className="vs-info-row">
              <span className="vs-info-icon">📍</span>
              <div>
                <h3>{event.venue?.name}</h3>
                <p>
                  {event.venue?.address}
                  {event.venue?.address ? ', ' : ''}
                  {event.venue?.city}
                </p>
              </div>
            </div>

            <hr className="vs-divider" />

            <div className="vs-delivery-section">
              <h4>{t('delivery')}</h4>

              {showEmailStep ? (
                <form
                  className="vs-email-form"
                  onSubmit={handleConfirmBooking}
                >
                  <label htmlFor="receive-email">{t('enterEmail')}</label>
                  <input
                    id="receive-email"
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />

                  {error && <p className="error-text">{error}</p>}

                  <div className="vs-confirm-summary">
                    <span>
                      {quantity} × {tierLabel} — {sectionName} ({rowName})
                    </span>
                    <strong>
                      {t('totalAmount')}: ${total.toLocaleString()}
                    </strong>
                  </div>

                  <div className="vs-bottom-bar">
                    <div className="vs-qty-box">
                      <select
                        value={quantity}
                        onChange={(e) => setQuantity(Number(e.target.value))}
                      >
                        {Array.from({ length: maxQty }, (_, i) => i + 1).map(
                          (n) => (
                            <option key={n} value={n}>
                              {n} {n === 1 ? t('ticket') : t('tickets')}
                            </option>
                          )
                        )}
                      </select>
                    </div>

                    <button
                      type="submit"
                      className="vs-pink-checkout-btn"
                      disabled={submitting}
                    >
                      {submitting ? t('confirming') : t('confirmBooking')}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="vs-bottom-bar">
                  <div className="vs-qty-box">
                    <select
                      value={quantity}
                      onChange={(e) => setQuantity(Number(e.target.value))}
                    >
                      {Array.from({ length: maxQty }, (_, i) => i + 1).map(
                        (n) => (
                          <option key={n} value={n}>
                            {n} {n === 1 ? t('ticket') : t('tickets')}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <button
                    type="button"
                    className="vs-pink-checkout-btn"
                    onClick={handleCheckoutClick}
                  >
                    {t('checkout')} • ${total.toLocaleString()}
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="receipt-card">
            <div className="receipt-header">
              <div>
                <span className="status-badge status-pending">
                  {t('pendingPayment')}
                </span>
                <h2>{t('bookingSuccess')}</h2>
                <p className="muted-text">{t('bookingSuccessSub')}</p>
              </div>
            </div>

            <div className="booking-id-box">
              <div className="booking-id-left">
                <span className="info-label">{t('bookingId')}</span>
                <div className="booking-id-value">{booking._id}</div>
              </div>
              <button
                type="button"
                className="copy-btn"
                onClick={handleCopyId}
              >
                {copiedId ? t('copied') : t('copyBookingId')}
              </button>
            </div>

            <div className="receipt-grid">
              <div className="receipt-item">
                <span className="info-label">{t('event')}</span>
                <strong>{event.title}</strong>
              </div>
              <div className="receipt-item">
                <span className="info-label">{t('dateTime')}</span>
                <strong>{formattedDate}</strong>
              </div>
              <div className="receipt-item">
                <span className="info-label">{t('venueLabel')}</span>
                <strong>
                  {event.venue?.name}, {event.venue?.city}
                </strong>
              </div>
              <div className="receipt-item">
                <span className="info-label">{t('sectionRow')}</span>
                <strong>
                  {sectionName} • {rowName}
                </strong>
              </div>
              <div className="receipt-item">
                <span className="info-label">{t('ticketType')}</span>
                <strong>
                  {quantity} × {tierLabel}
                </strong>
              </div>
              <div className="receipt-item">
                <span className="info-label">{t('unitPrice')}</span>
                <strong>
                  ${ticket.price.toLocaleString()} {t('ea')}
                </strong>
              </div>
              <div className="receipt-item">
                <span className="info-label">{t('serviceFees')}</span>
                <strong style={{ color: '#4ade80' }}>{t('included')}</strong>
              </div>
              <div className="receipt-item">
                <span className="info-label">{t('emailReceive')}</span>
                <strong>{email}</strong>
              </div>
            </div>

            <div className="receipt-total-row">
              <span>{t('totalAmount')}</span>
              <strong>${booking.totalAmount?.toLocaleString()}</strong>
            </div>

            <div className="support-message">
              <h3>{t('supportTitle')}</h3>
              <p>
                {t('supportSub')} <strong>{email}</strong>, {t('supportSub2')}
              </p>

              <div className="payment-steps">
                <div className="payment-step">
                  <span className="step-num">1</span>
                  <span>{t('step1')}</span>
                </div>
                <div className="payment-step">
                  <span className="step-num">2</span>
                  <span>{t('step2')}</span>
                </div>
                <div className="payment-step">
                  <span className="step-num">3</span>
                  <span>{t('step3')}</span>
                </div>
              </div>

              <div className="support-contact-grid">
                <div className="support-contact-item">
                  <span className="info-label">{t('emailSupport')}</span>
                  <strong>{SUPPORT_EMAIL}</strong>
                </div>
                <div className="support-contact-item">
                  <span className="info-label">{t('whatsappSupport')}</span>
                  <strong>{SUPPORT_WHATSAPP}</strong>
                </div>
                <div className="support-contact-item">
                  <span className="info-label">{t('telegramSupport')}</span>
                  <strong>{SUPPORT_TELEGRAM}</strong>
                </div>
                <div className="support-contact-item">
                  <span className="info-label">{t('bookingRef')}</span>
                  <strong>#{booking._id.slice(-6).toUpperCase()}</strong>
                </div>
              </div>
            </div>

            <div className="receipt-actions">
              <Link to="/my-bookings" className="btn">
                {t('viewMyBookings')}
              </Link>
              <Link to="/events" className="btn-outline">
                {t('backToEvents')}
              </Link>
            </div>
          </div>
        )}
      </div>

      {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}
    </div>
  );
}