import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function EventDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [selectedTier, setSelectedTier] = useState('all');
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

  return (
    <div className="container">
      <Link
        to={`/artists/${event.artist?.slug || ''}`}
        className="back-link"
      >
        ← Back to {event.artist?.name || 'Artist'}
      </Link>

      <div className="event-top-header">
        <h1>{event.artist?.name || event.title}</h1>
        <p className="event-subline">
          {event.venue?.name} • {event.venue?.city}
        </p>
        <div className="event-date-row">
          <span className="show-count-pill">
            {formattedDate} • Official Resale
          </span>
        </div>
      </div>

      <div className="filter-row">
        <button
          className={`cat-btn ${selectedTier === 'all' ? 'active' : ''}`}
          onClick={() => setSelectedTier('all')}
        >
          All Listings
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

      <div className="fans-bar">
        Fans are actively shopping for these tickets — prices update with demand.
      </div>

      {/* Professional Arena Map */}
      <div className="arena-map">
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

          <div className="arena-zone upper">205</div>
          <div className="arena-zone upper">206</div>
          <div className="arena-zone upper">207</div>
          <div className="arena-zone upper">208</div>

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
          <span>
            <i className="legend-dot dot-standard" /> Standard
          </span>
          <span>
            <i className="legend-dot dot-premium" /> Premium
          </span>
          <span>
            <i className="legend-dot dot-vip" /> VIP
          </span>
          {hasMeetGreet && (
            <span>
              <i className="legend-dot dot-meet" /> Meet & Greet
            </span>
          )}
          <span>
            <i className="legend-dot dot-selected" /> Selected Section
          </span>
        </div>
      </div>

      <div className="listings-header">
        <h2>{filteredTickets.length} listings available</h2>
        <span className="listings-sort">Lowest Price</span>
      </div>

      <div className="listing-list">
        {filteredTickets.map((t, idx) => {
          const available = t.quantity - t.sold;
          const sectionName =
            t.tier === 'vip'
              ? 'Floor VIP'
              : t.tier === 'premium'
              ? 'Lower Level Premium'
              : t.tier === 'meet_greet'
              ? 'Backstage Meet & Greet'
              : 'Upper Level Standard';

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

          return (
            <div
              key={t._id}
              className="listing-card"
              onClick={() => navigate(`/checkout/${t._id}`)}
            >
              <div className="listing-left">
                <div className="mini-map">
                  <span>{idx + 1}</span>
                </div>
                <div>
                  <h3>{sectionName}</h3>
                  <p className="listing-row-meta">
                    {rowName} • {available}{' '}
                    {available === 1 ? 'ticket' : 'tickets'} available
                  </p>
                  <span className="lowest-label">
                    {idx === 0
                      ? 'Lowest Price in Section'
                      : 'Verified Resale • Instant Delivery'}
                  </span>
                </div>
              </div>

              <div className="listing-right">
                <span className="score-badge">{score}</span>
                <span className="fees-label">Fees Included</span>
                <div className="listing-price-line">
                  <strong className="listing-price">
                    ${t.price.toLocaleString()}
                  </strong>
                  <span className="ea-label">ea</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}