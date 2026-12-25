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

        // Default each listing to the currently selected globalQty if available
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

      {/* Event Header */}
      <div className="event-top-header">
        <div>
          <span className="badge">{event.category?.name || 'Live Event'}</span>
          <h1>{event.artist?.name || event.title}</h1>
          <p className="event-subline">
            {event.title} • {event.venue?.name}, {event.venue?.city}
          </p>
          <div className="event-date-row">
            <span className="show-count-pill">{formattedDate}</span>
            <span className="show-count-pill">Verified Resale Marketplace</span>
          </div>
        </div>
      </div>

      {/* Filters + Global Quantity Selector */}
      <div className="listing-toolbar">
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

        <div className="qty-toolbar-box">
          <label htmlFor="global-qty">Tickets:</label>
          <select
            id="global-qty"
            className="toolbar-qty-select"
            value={globalQty}
            onChange={(e) => handleGlobalQtyChange(e.target.value)}
          >
            {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
              <option key={n} value={n}>
                {n} {n === 1 ? 'Ticket' : 'Tickets'}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Professional Arena Map */}
      <div className="arena-map">
        <div className="arena-map-top">
          <span className="arena-map-label">{event.venue?.name}</span>
          <span className="arena-map-city">{event.venue?.city}</span>
        </div>

        <div className="arena-stage">STAGE</div>

        <div className="arena-floor-row">
          <div className="arena-floor-pit">FLOOR • VIP PIT</div>
          <div className="arena-floor-side">MIX DESK</div>
        </div>

        <div className="arena-bowl-grid">
          <div className="arena-zone upper">201</div>
          <div className="arena-zone upper">202</div>
          <div className="arena-zone upper">203</div>
          <div className="arena-zone upper">204</div>

          <div className="arena-zone premium">105</div>
          <div className="arena-zone premium">106</div>
          <div className="arena-zone premium">107</div>
          <div className="arena-zone premium">108</div>

          <div className="arena-zone vip">VIP 1</div>
          <div className="arena-zone standard highlighted">213</div>
          <div className="arena-zone standard">214</div>
          <div className="arena-zone standard">215</div>

          <div className="arena-zone upper">209</div>
          <div className="arena-zone upper">210</div>
          <div className="arena-zone upper">211</div>
          <div className="arena-zone upper">212</div>

          {hasMeetGreet && (
            <div className="arena-zone meetgreet">MEET & GREET</div>
          )}
        </div>

        <div className="arena-legend">
          <span><i className="legend-dot dot-standard" /> Standard</span>
          <span><i className="legend-dot dot-premium" /> Premium</span>
          <span><i className="legend-dot dot-vip" /> VIP</span>
          {hasMeetGreet && (
            <span><i className="legend-dot dot-meet" /> Meet & Greet</span>
          )}
          <span><i className="legend-dot dot-selected" /> Best Available</span>
        </div>
      </div>

      {/* Listings Header */}
      <div className="listings-header">
        <div>
          <h2>{filteredTickets.length} verified listings</h2>
          <p className="muted-text">
            Select your quantity and choose a section below
          </p>
        </div>
        <span className="listings-sort">Lowest Price First</span>
      </div>

      {/* Professional Listing Cards */}
      <div className="listing-list">
        {filteredTickets.map((t, idx) => {
          const available = t.quantity - t.sold;
          const selectedQty = Math.min(
            quantities[t._id] || 1,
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
              {/* Left: Section info */}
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
                    {available === 1 ? 'ticket' : 'tickets'} left
                  </p>
                </div>
              </div>

              {/* Right: Quantity + Price + Select */}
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