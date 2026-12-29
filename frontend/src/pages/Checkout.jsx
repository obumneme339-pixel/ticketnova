import { useEffect, useState } from 'react';
import {
  useParams,
  useSearchParams,
  Link,
  useNavigate,
} from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import AuthModal from '../components/AuthModal';
import { CalendarIcon, PinIcon } from '../components/Icons';
import BrandedLoader from '../components/BrandedLoader';
import { TELEGRAM_LINK, openLiveChat } from '../config/support';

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
      <div className="container" style={{ padding: '60px 20px' }}>
        <BrandedLoader text="Loading checkout details..." />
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

  const tierMeta =
    ticket.tier === 'meet_greet'
      ? {
          sectionName: 'Backstage Meet & Greet',
          shortLabel: 'Backstage',
          rowName: 'Official Package',
          scoreText: '9.9',
          scoreLabel: 'Official VIP',
          subtitle: 'Official VIP Package • Instant Confirmation',
        }
      : ticket.tier === 'vip'
      ? {
          sectionName: 'Floor VIP Pit',
          shortLabel: 'Floor VIP',
          rowName: 'Row A',
          scoreText: '9.5',
          scoreLabel: 'Excellent',
          subtitle: 'Front Floor VIP Experience',
        }
      : ticket.tier === 'premium'
      ? {
          sectionName: 'Lower Level Premium',
          shortLabel: 'Lower Level',
          rowName: 'Row 9',
          scoreText: '8.9',
          scoreLabel: 'Very Good',
          subtitle: 'Lower Level Priority Seating',
        }
      : {
          sectionName: 'Upper Level Standard',
          shortLabel: 'Upper Level',
          rowName: 'Row 22',
          scoreText: '8.4',
          scoreLabel: 'Great Value',
          subtitle: 'Best Available Upper Level Seating',
        };

  const { sectionName, shortLabel, rowName, scoreText, scoreLabel, subtitle } =
    tierMeta;

  const formattedDate = new Date(event.date).toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  const tierLabel =
    ticket.tier === 'meet_greet'
      ? t('meetGreet')
      : ticket.tier === 'vip'
      ? t('vip')
      : ticket.tier === 'premium'
      ? t('premium')
      : t('standard');

  const total = ticket.price * quantity;

  const isStandard = ticket.tier === 'standard';
  const isPremium = ticket.tier === 'premium';
  const isVip = ticket.tier === 'vip';
  const isMeet = ticket.tier === 'meet_greet';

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
    if (submitting) return;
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
        contactEmail: email,
      });
      setBooking(res.data.booking);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'We could not complete your booking right now. Please try again or contact support.'
      );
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
      {/* Processing overlay when confirming booking */}
      {submitting && (
        <BrandedLoader
          overlay
          text="Processing your booking..."
          subtext="Please wait while we reserve your tickets. Do not close this page."
        />
      )}

      <div className="vs-container">
        {!booking ? (
          <>
            <div className="zone-status-bar">
              <span className="zone-status-label">SELECTED TICKET</span>
              <strong className="zone-status-value">
                {shortLabel} ({sectionName}) — ${ticket.price.toLocaleString()}{' '}
                ea
              </strong>
            </div>

            <div className="vs-checkout-top">
              <button
                className="vs-square-back"
                onClick={() => navigate(`/events/${event._id}`)}
                aria-label="Back"
              >
                ←
              </button>

              <div className="pro-arena" style={{ marginTop: '18px' }}>
                <div className="pro-upper-bowl">
                  {['201', '202', '203', '204', '205'].map((num) => (
                    <div
                      key={num}
                      className={`pro-sec pro-blue ${
                        isStandard && num === '201' ? 'pro-blue-selected' : ''
                      }`}
                    >
                      {num}
                      {isStandard && num === '201' && (
                        <span className="arena-price-badge">
                          ${ticket.price.toLocaleString()}
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                <div className="pro-middle">
                  <div className="pro-lower-left">
                    {['101', '102', '103'].map((num) => (
                      <div
                        key={num}
                        className={`pro-sec pro-pink ${
                          isPremium && num === '101'
                            ? 'pro-pink-selected'
                            : ''
                        }`}
                      >
                        {num}
                        {isPremium && num === '101' && (
                          <span className="arena-price-badge">
                            ${ticket.price.toLocaleString()}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="pro-center-zone">
                    <div className="pro-stage">STAGE</div>

                    <div
                      className={`pro-floor ${
                        isVip ? 'pro-vip-selected' : ''
                      }`}
                    >
                      <span>FLOOR VIP</span>
                      {isVip && (
                        <span className="arena-price-badge badge-vip">
                          ${ticket.price.toLocaleString()}
                        </span>
                      )}
                    </div>

                    <div className="pro-mix-row">
                      <div className="pro-mix">MIX</div>
                      <div
                        className={`pro-meet ${
                          isMeet ? 'pro-meet-selected' : ''
                        }`}
                      >
                        M&G
                        {isMeet && (
                          <span className="arena-price-badge badge-gold">
                            ${ticket.price.toLocaleString()}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="pro-lower-right">
                    {['106', '107', '108'].map((num) => (
                      <div
                        key={num}
                        className={`pro-sec pro-pink ${
                          isPremium && num === '106'
                            ? 'pro-pink-selected'
                            : ''
                        }`}
                      >
                        {num}
                        {isPremium && num === '106' && (
                          <span className="arena-price-badge">
                            ${ticket.price.toLocaleString()}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pro-upper-bowl">
                  {['211', '212', '213', '214', '215'].map((num) => (
                    <div
                      key={num}
                      className={`pro-sec pro-blue ${
                        isStandard && num === '213' ? 'pro-blue-selected' : ''
                      }`}
                    >
                      {num}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="vs-section-summary">
              <div>
                <span
                  className="zone-pill blue"
                  style={{ display: 'inline-block', marginBottom: '8px' }}
                >
                  {shortLabel}
                </span>
                <p className="vs-lowest-green">{subtitle}</p>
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
                <span
                  className={`vs-score-pill ${
                    isMeet
                      ? 'score-gold'
                      : isVip
                      ? 'score-purple'
                      : 'score-emerald'
                  }`}
                >
                  {scoreText} {scoreLabel}
                </span>
              </div>
              <p>{t('valueDesc')}</p>
            </div>

            <hr className="vs-divider" />

            <div className="vs-info-row">
              <span className="vs-info-icon">
                <CalendarIcon size={20} />
              </span>
              <div>
                <h3>{event.artist?.name || event.title}</h3>
                <p>{formattedDate}</p>
              </div>
            </div>

            <div className="vs-info-row">
              <span className="vs-info-icon">
                <PinIcon size={20} />
              </span>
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
                    disabled={submitting}
                  />

                  {error && (
                    <div className="checkout-error-box">
                      <strong>Booking could not be completed</strong>
                      <span>{error}</span>
                    </div>
                  )}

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
                      <label className="qty-label">QUANTITY</label>
                      <select
                        value={quantity}
                        onChange={(e) =>
                          setQuantity(Number(e.target.value))
                        }
                        disabled={submitting}
                      >
                        {Array.from({ length: maxQty }, (_, i) => i + 1).map(
                          (n) => (
                            <option key={n} value={n}>
                              {n} {n === 1 ? t('ticket') : t('tickets')} — $
                              {(ticket.price * n).toLocaleString()}
                            </option>
                          )
                        )}
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="pro-primary-btn"
                    disabled={submitting}
                  >
                    {submitting
                      ? 'Processing Booking...'
                      : `${t('confirmBooking')} • $${total.toLocaleString()}`}
                  </button>
                </form>
              ) : (
                <>
                  <div className="vs-bottom-bar">
                    <div className="vs-qty-box">
                      <label className="qty-label">QUANTITY</label>
                      <select
                        value={quantity}
                        onChange={(e) =>
                          setQuantity(Number(e.target.value))
                        }
                      >
                        {Array.from({ length: maxQty }, (_, i) => i + 1).map(
                          (n) => (
                            <option key={n} value={n}>
                              {n} {n === 1 ? t('ticket') : t('tickets')} — $
                              {(ticket.price * n).toLocaleString()}
                            </option>
                          )
                        )}
                      </select>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="pro-primary-btn"
                    onClick={handleCheckoutClick}
                  >
                    {t('checkout')} • ${total.toLocaleString()} →
                  </button>
                </>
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
                <span className="info-label">DATE & TIME</span>
                <strong>{formattedDate}</strong>
              </div>

              <div className="receipt-item">
                <span className="info-label">VENUE</span>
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
                <span className="info-label">TICKET TYPE</span>
                <strong>
                  {quantity} × {tierLabel}
                </strong>
              </div>

              <div className="receipt-item">
                <span className="info-label">UNIT PRICE</span>
                <strong>
                  ${ticket.price.toLocaleString()} {t('ea')}
                </strong>
              </div>

              <div className="receipt-item">
                <span className="info-label">SERVICE FEES</span>
                <strong style={{ color: '#4ade80' }}>Included</strong>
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
                  <span>Copy your Booking ID above</span>
                </div>
                <div className="payment-step">
                  <span className="step-num">2</span>
                  <span>Contact TicketNova Support to complete payment</span>
                </div>
                <div className="payment-step">
                  <span className="step-num">3</span>
                  <span>
                    Once payment is verified, your tickets will be confirmed &
                    sent to your email
                  </span>
                </div>
              </div>

              <div className="support-contact-grid">
                <div className="support-contact-item">
                  <span className="info-label">BOOKING REFERENCE</span>
                  <strong>#{booking._id.slice(-6).toUpperCase()}</strong>
                </div>
              </div>
            </div>

            <div className="need-help-section">
              <h3>Need help with your booking?</h3>
              <p>
                Our support team is online and ready to help you complete
                payment and receive your tickets.
              </p>

              <div className="need-help-actions">
                <button
                  type="button"
                  className="need-help-btn live"
                  onClick={openLiveChat}
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 4V6a2 2 0 0 1 2-2z"
                      fill="currentColor"
                    />
                  </svg>
                  Chat with Live Support
                </button>

                <a
                  href={TELEGRAM_LINK}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="need-help-btn telegram"
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M21.5 3.5L2.8 10.7c-1.1.4-1.1 1.5-.1 1.9l4.8 1.5 1.8 5.5c.3.8 1.2.9 1.8.3l2.7-2.5 4.7 3.5c.7.5 1.6.2 1.8-.7l3.1-15.2c.2-1-.6-1.7-1.9-1.5z"
                      fill="currentColor"
                    />
                  </svg>
                  Contact us on Telegram
                </a>
              </div>
            </div>

            <div className="receipt-actions">
              <Link
                to="/my-bookings"
                className="btn"
                style={{ flex: 1, padding: '14px' }}
              >
                {t('viewMyBookings')}
              </Link>
              <Link
                to="/events"
                className="btn-outline"
                style={{ flex: 1, padding: '14px' }}
              >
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