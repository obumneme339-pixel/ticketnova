import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function EventDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [selectedTier, setSelectedTier] = useState('all');
  const [globalQty, setGlobalQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .get(`/events/${id}`)
      .then((res) => {
        setEvent(res.data.event);
        setTickets(res.data.tickets || []);
      })
      .catch((err) =>
        setError(err.response?.data?.message || 'Could not load event')
      )
      .finally(() => setLoading(false));
  }, [id]);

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

  const lowestPrice = tickets.length
    ? Math.min(...tickets.map((t) => t.price))
    : 500;

  // Build listing rows from tickets (with Vivid-style section data)
  const listings = filteredTickets.map((t, idx) => {
    const available = Math.max(0, t.quantity - t.sold);

    const mapMeta =
      t.tier === 'vip'
        ? { section: 'Floor VIP', row: 'Row A', code: 'VIP', score: '9.4 Excellent' }
        : t.tier === 'premium'
        ? { section: 'Upper Level 201', row: 'Row 9', code: '201', score: '7.8 Very Good' }
        : t.tier === 'meet_greet'
        ? { section: 'Backstage Meet & Greet', row: 'Official Package', code: 'M&G', score: '8.5 Great' }
        : idx % 2 === 0
        ? { section: 'Upper Level 213', row: 'Row 22', code: '213', score: '8.2 Great' }
        : { section: 'Upper Level 203', row: 'Row 19', code: '203', score: '7.5 Very Good' };

    return {
      ...t,
      available,
      ...mapMeta,
    };
  });

  const lowestTicket = listings[0];

  return (
    <div className="vs-page">
      {/* Top notice bar */}
      <div className="vs-notice-bar">
        All resale ticket prices may be above or below face value.
      </div>

      <div className="vs-container">
        {/* Event Header */}
        <div className="vs-event-header">
          <button
            className="vs-back-circle"
            onClick={() => navigate(-1)}
            aria-label="Back"
          >
            ‹
          </button>
          <div>
            <h1>{event.artist?.name || event.title}</h1>
            <p className="vs-venue-sub">
              {event.venue?.name} in {event.venue?.city}
            </p>
            <p className="vs-date-sub">{formattedDate}</p>
          </div>
        </div>

        {/* Date / Show selector bar */}
        <div className="vs-date-bar">
          <div className="vs-date-bar-left">
            <span className="vs-cal-icon">📅</span>
            <strong>{formattedDate}</strong>
          </div>
          <span className="vs-shows-count">1 of 1 Shows</span>
        </div>

        {/* Filter controls */}
        <div className="vs-filter-row">
          <button className="vs-filter-icon-btn" title="Filters">
            ☰
          </button>

          <div className="vs-select-wrap active-cyan">
            <select
              value={globalQty}
              onChange={(e) => setGlobalQty(Number(e.target.value))}
            >
              {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'Ticket' : 'Tickets'}
                </option>
              ))}
            </select>
          </div>

          <div className="vs-select-wrap">
            <select
              value={selectedTier}
              onChange={(e) => setSelectedTier(e.target.value)}
            >
              <option value="all">Zones</option>
              <option value="standard">Standard</option>
              <option value="premium">Premium</option>
              <option value="vip">VIP</option>
              {hasMeetGreet && <option value="meet_greet">Meet & Greet</option>}
            </select>
          </div>

          {(selectedTier !== 'all' || globalQty !== 1) && (
            <button
              className="vs-clear-btn"
              onClick={() => {
                setSelectedTier('all');
                setGlobalQty(1);
              }}
            >
              Clear
            </button>
          )}
        </div>

        {/* Fans shopping banner */}
        <div className="vs-fans-banner">
          👁 {326 + listings.length * 41} fans shopping for these tickets
        </div>

        {/* Arena Map */}
        <div className="vs-map-box">
          <div className="vs-map-inner">
            {/* Left side sections */}
            <div className="vs-ring-left">
              <div className="vs-sec blue">201</div>
              <div className="vs-sec blue">202</div>
              <div className="vs-sec blue">103</div>
              <div className="vs-sec blue">102</div>
              <div className="vs-sec blue">101</div>
              <div className="vs-sec blue">126</div>
              <div className="vs-sec blue">125</div>
              <div className="vs-sec blue">124</div>
            </div>

            {/* Center stage + floor */}
            <div className="vs-center-arena">
              <div className="vs-stage-circle">
                <span>STAGE</span>
              </div>
              <div className="vs-floor-box">FLOOR</div>
              <div className="vs-mix-box">MIX</div>
            </div>

            {/* Top / Right sections */}
            <div className="vs-ring-right">
              <div className="vs-sec blue">203</div>
              <div className="vs-sec blue">204</div>
              <div className="vs-sec blue">205</div>
              <div className="vs-sec blue">206</div>
              <div className="vs-sec pink">107</div>
              <div className="vs-sec pink">108</div>
              <div className="vs-sec pink">109</div>
              <div className="vs-sec blue">208</div>
              <div className="vs-sec blue">209</div>
              <div className="vs-sec blue">210</div>
              <div className="vs-sec blue">211</div>
              <div className="vs-sec pink">112</div>
              <div className="vs-sec pink">113</div>
              <div className="vs-sec blue">214</div>
              <div className="vs-sec blue">215</div>

              {/* Highlighted section with floating price tag */}
              <div className="vs-sec highlighted-wrap">
                <span className="vs-price-bubble">
                  ${lowestPrice.toLocaleString()}
                </span>
                <div className="vs-sec pink-active">213</div>
              </div>
            </div>

            {/* Bottom sections */}
            <div className="vs-ring-bottom">
              <div className="vs-sec blue">224</div>
              <div className="vs-sec blue">223</div>
              <div className="vs-sec blue">222</div>
              <div className="vs-sec blue">221</div>
              <div className="vs-sec pink">120</div>
              <div className="vs-sec pink">119</div>
              <div className="vs-sec pink">118</div>
              <div className="vs-sec blue">218</div>
              <div className="vs-sec blue">217</div>
              <div className="vs-sec blue">216</div>
            </div>
          </div>
        </div>

        {/* Listings header */}
        <div className="vs-listings-top">
          <h2>{listings.length} listings</h2>
          <span className="vs-sort-label">Lowest Price ↕</span>
        </div>

        {/* Listing rows */}
        <div className="vs-listings">
          {listings.map((item, idx) => (
            <div
              key={item._id}
              className="vs-listing-row"
              onClick={() =>
                navigate(`/checkout/${item._id}?qty=${globalQty}`)
              }
            >
              {/* Left thumbnail */}
              <div className="vs-thumb-box">
                {idx === 0 && <span className="vs-viewed-tag">Viewed</span>}
                <div className="vs-thumb-mini">
                  <span className="vs-mini-stage" />
                  <span className="vs-mini-highlight" />
                </div>
              </div>

              {/* Middle info */}
              <div className="vs-listing-mid">
                <h3>{item.section}</h3>
                <p className="vs-row-line">
                  {item.row} | {item.available}{' '}
                  {item.available === 1 ? 'ticket' : 'tickets'}{' '}
                  <span className="vs-verified-check">✔</span>
                </p>
                <p className="vs-lowest-green">
                  Lowest Price in Section
                </p>
              </div>

              {/* Right price & score */}
              <div className="vs-listing-right">
                <div className="vs-score-row">
                  <span className="vs-score-pill">{item.score}</span>
                </div>
                <span className="vs-fees-text">Fees Incl.</span>
                <strong className="vs-price-big">
                  ${item.price.toLocaleString()}
                </strong>
                <span className="vs-ea-text">ea</span>
              </div>
            </div>
          ))}
        </div>

        {lowestTicket && (
          <div className="vs-bottom-hint">
            Tap any listing above to open the section map and checkout.
          </div>
        )}
      </div>
    </div>
  );
}