import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function EventDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [selectedTier, setSelectedTier] = useState('all');
  const [quantities, setQuantities] = useState({});
  const [globalQty, setGlobalQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .get(`/events/${id}`)
      .then((res) => {
        setEvent(res.data.event);
        const list = res.data.tickets || [];
        setTickets(list);

        const initial = {};
        list.forEach((t) => {
          const avail = t.quantity - t.sold;
          initial[t._id] = Math.min(globalQty, Math.max(1, avail));
        });
        setQuantities(initial);
      })
      .catch((err) =>
        setError(err.response?.data?.message || 'Could not load event')
      )
      .finally(() => setLoading(false));
  }, [id]);

  const handleGlobalQtyChange = (newQty) => {
    const q = Number(newQty);
    setGlobalQty(q);
    const updated = {};
    tickets.forEach((t) => {
      const avail = t.quantity - t.sold;
      updated[t._id] = Math.min(q, Math.max(1, avail));
    });
    setQuantities(updated);
  };

  const handleCardQtyChange = (ticketId, val, maxAvail) => {
    const num = Math.max(1, Math.min(Number(val) || 1, maxAvail));
    setQuantities((prev) => ({ ...prev, [ticketId]: num }));
  };

  if (loading) {
    return (
      <div className="container">
        <p className="muted-text">Loading event...</p>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="container">
        <p className="error-text">{error || 'Event not found'}</p>
        <Link to="/events" className="btn" style={{ marginTop: '12px' }}>
          Back to Events
        </Link>
      </div>
    );
  }

  const formattedDate = new Date(event.date).toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  const hasMeetGreet = tickets.some((t) => t.tier === 'meet_greet');

  const filteredTickets =
    selectedTier === 'all'
      ? tickets
      : tickets.filter((t) => t.tier === selectedTier);

  return (
    <div className="container">
      <Link to={`/artists/${event.artist?.slug || ''}`} className="back-link">
        ← Back to {event.artist?.name || 'Artist'}
      </Link>

      {/* Top Event Banner + Ticket Selection Form */}
      <div className="booking-form-card">
        <div className="booking-form-top">
          <div>
            <span className="badge">{event.category?.name || 'Live Event'}</span>
            <h1>{event.artist?.name || event.title}</h1>
            <p className="event-subline">{event.title}</p>
          </div>
          <div className="booking-form-price-tag">
            <span className="fees-label">Tickets from</span>
            <strong>
              $
              {tickets.length
                ? Math.min(...tickets.map((t) => t.price)).toLocaleString()
                : '500'}
            </strong>
          </div>
        </div>

        <div className="booking-form-meta">
          <div className="meta-chip">
            <span className="meta-chip-label">DATE & TIME</span>
            <strong>{formattedDate}</strong>
          </div>
          <div className="meta-chip">
            <span className="meta-chip-label">VENUE</span>
            <strong>
              {event.venue?.name} • {event.venue?.city}
            </strong>
          </div>
          {event.venue?.address && (
            <div className="meta-chip">
              <span className="meta-chip-label">ADDRESS</span>
              <strong>{event.venue.address}</strong>
            </div>
          )}
        </div>

        {/* Ticket selection controls at top */}
        <div className="booking-form-controls">
          <div className="form-control-group">
            <label htmlFor="global-qty">Number of Tickets</label>
            <select
              id="global-qty"
              value={globalQty}
              onChange={(e) => handleGlobalQtyChange(e.target.value)}
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'Ticket' : 'Tickets'}
                </option>
              ))}
            </select>
          </div>

          <div className="form-control-group" style={{ flex: 2 }}>
            <label>Ticket Tier Filter</label>
            <div className="filter-row" style={{ margin: 0 }}>
              <button
                className={`cat-btn ${selectedTier === 'all' ? 'active' : ''}`}
                onClick={() => setSelectedTier('all')}
              >
                All Tickets
              </button>
              <button
                className={`cat-btn ${selectedTier === 'standard' ? 'active' : ''}`}
                onClick={() => setSelectedTier('standard')}
              >
                Standard
              </button>
              <button
                className={`cat-btn ${selectedTier === 'premium' ? 'active' : ''}`}
                onClick={() => setSelectedTier('premium')}
              >
                Premium
              </button>
              <button
                className={`cat-btn ${selectedTier === 'vip' ? 'active' : ''}`}
                onClick={() => setSelectedTier('vip')}
              >
                VIP
              </button>
              {hasMeetGreet && (
                <button
                  className={`cat-btn ${
                    selectedTier === 'meet_greet' ? 'active' : ''
                  }`}
                  onClick={() => setSelectedTier('meet_greet')}
                >
                  Meet & Greet
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Listings Header */}
      <div className="listings-header" style={{ marginTop: '24px' }}>
        <div>
          <h2>{filteredTickets.length} verified listings available</h2>
          <p className="muted-text">
            Choose a tier below — quantity is set to {globalQty}
          </p>
        </div>
        <span className="listings-sort">Lowest Price First</span>
      </div>

      {/* Professional Listing Cards */}
      <div className="listing-list">
        {filteredTickets.map((t, idx) => {
          const available = t.quantity - t.sold;
          const selectedQty = Math.min(
            quantities[t._id] || globalQty,
            Math.max(1, available)
          );
          const totalForTier = t.price * selectedQty;

          const sectionName =
            t.tier === 'vip'
              ? 'Floor VIP'
              : t.tier === 'premium'
              ? 'Lower Level Premium'
              : t.tier === 'meet_greet'
              ? 'Backstage Meet & Greet'
              : 'Upper Level Standard';

          const sectionCode =
            t.tier === 'vip'
              ? 'FLOOR'
              : t.tier === 'premium'
              ? 'SEC 106'
              : t.tier === 'meet_greet'
              ? 'VIP PASS'
              : 'SEC 213';

          const rowName =
            t.tier === 'vip'
              ? 'Row A'
              : t.tier === 'premium'
              ? 'Row 12'
              : t.tier === 'meet_greet'
              ? 'Official Package'
              : 'Row 22';

          const score =
            t.tier === 'vip'
              ? '9.4 Excellent'
              : t.tier === 'premium'
              ? '8.8 Great'
              : '8.2 Great';

          const tierClass =
            t.tier === 'vip'
              ? 'tier-vip'
              : t.tier === 'premium'
              ? 'tier-premium'
              : t.tier === 'meet_greet'
              ? 'tier-meet'
              : 'tier-standard';

          return (
            <div key={t._id} className="listing-card-prof">
              <div className="listing-prof-left">
                <div className={`section-tile ${tierClass}`}>
                  <span>{sectionCode}</span>
                </div>

                <div className="listing-prof-info">
                  <div className="listing-badges-row">
                    <span className="score-badge">{score}</span>
                    <span className="lowest-label">
                      {idx === 0
                        ? 'Lowest Price in Section'
                        : 'Verified Resale • Instant Delivery'}
                    </span>
                  </div>

                  <h3>{sectionName}</h3>
                  <p className="listing-row-meta">
                    {rowName} • {available}{' '}
                    {available === 1 ? 'ticket' : 'tickets'} available
                  </p>
                </div>
              </div>

              <div className="listing-prof-right">
                <div className="price-block">
                  <span className="fees-label">Fees Included</span>
                  <div className="listing-price-line">
                    <strong className="listing-price">
                      ${t.price.toLocaleString()}
                    </strong>
                    <span className="ea-label">ea</span>
                  </div>
                  <span className="total-preview">
                    Total: ${totalForTier.toLocaleString()}
                  </span>
                </div>

                <div className="listing-action-group">
                  <div className="card-qty-wrap">
                    <label>Qty</label>
                    <select
                      value={selectedQty}
                      onChange={(e) =>
                        handleCardQtyChange(t._id, e.target.value, available)
                      }
                      disabled={available <= 0}
                    >
                      {Array.from(
                        { length: Math.min(10, Math.max(1, available)) },
                        (_, i) => i + 1
                      ).map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    className="select-listing-btn"
                    onClick={() =>
                      navigate(`/checkout/${t._id}?qty=${selectedQty}`)
                    }
                    disabled={available <= 0}
                  >
                    Select Tickets →
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}