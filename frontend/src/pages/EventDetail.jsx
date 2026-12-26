import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';

const QTY_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

const ZONE_META = {
  standard: {
    label: 'Standard',
    shortLabel: 'Upper Level',
    sectionCode: '213',
    sectionName: 'Upper Level Standard',
    rowName: 'Row 22',
    score: '8.4 Great Value',
    badgeClass: 'score-emerald',
    defaultPrice: 500,
  },
  premium: {
    label: 'Premium',
    shortLabel: 'Lower Level',
    sectionCode: '106',
    sectionName: 'Lower Level Premium',
    rowName: 'Row 9',
    score: '8.9 Very Good',
    badgeClass: 'score-emerald',
    defaultPrice: 1000,
  },
  vip: {
    label: 'VIP',
    shortLabel: 'Floor VIP',
    sectionCode: 'VIP',
    sectionName: 'Floor VIP Pit',
    rowName: 'Row A',
    score: '9.5 Excellent',
    badgeClass: 'score-purple',
    defaultPrice: 3200,
  },
  meet_greet: {
    label: 'Meet & Greet',
    shortLabel: 'Backstage',
    sectionCode: 'M&G',
    sectionName: 'Backstage Meet & Greet',
    rowName: 'Official Package',
    score: '9.9 Official VIP',
    badgeClass: 'score-gold',
    defaultPrice: 6200,
  },
};

// Professional Mini-Arena SVG Thumbnail
function MiniArenaThumb({ tier }) {
  const highlightColor =
    tier === 'vip'
      ? '#7c3aed'
      : tier === 'premium'
      ? '#ec4899'
      : tier === 'meet_greet'
      ? '#f59e0b'
      : '#3b82f6';

  const activeIndex =
    tier === 'vip' ? 1 : tier === 'meet_greet' ? 3 : tier === 'premium' ? 2 : 0;

  const blocks = [
    { x: 8, y: 8, w: 22, h: 8, fill: '#bfdbfe' }, // upper left
    { x: 34, y: 4, w: 26, h: 10, fill: '#0b1430' }, // stage
    { x: 64, y: 8, w: 22, h: 8, fill: '#bfdbfe' }, // upper right
    { x: 12, y: 22, w: 18, h: 10, fill: '#fbcfe8' }, // premium left
    { x: 34, y: 20, w: 26, h: 14, fill: '#fde68a' }, // floor
    { x: 64, y: 22, w: 18, h: 10, fill: '#fbcfe8' }, // premium right
    { x: 8, y: 38, w: 22, h: 8, fill: '#bfdbfe' }, // lower left
    { x: 34, y: 40, w: 26, h: 8, fill: '#e9d5ff' }, // meet/back
    { x: 64, y: 38, w: 22, h: 8, fill: '#bfdbfe' }, // lower right
  ];

  return (
    <svg viewBox="0 0 96 56" width="82" height="58" aria-hidden="true">
      <rect x="0" y="0" width="96" height="56" rx="8" fill="#e2e8f0" />
      {blocks.map((b, i) => (
        <rect
          key={i}
          x={b.x}
          y={b.y}
          width={b.w}
          height={b.h}
          rx="2.5"
          fill={i === activeIndex ? highlightColor : b.fill}
          stroke={i === activeIndex ? '#0b1430' : 'rgba(15,23,42,0.15)'}
          strokeWidth={i === activeIndex ? '1.5' : '0.8'}
        />
      ))}
    </svg>
  );
}

export default function EventDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useLanguage();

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
        const list = [...(res.data.tickets || [])].sort(
          (a, b) => a.price - b.price
        );
        setTickets(list);
      })
      .catch((err) =>
        setError(err.response?.data?.message || 'Could not load event')
      )
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="container">
        <p className="muted-text">{t('loading')}</p>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="container">
        <p className="error-text">{error || 'Event not found'}</p>
        <Link to="/events" className="btn" style={{ marginTop: '12px' }}>
          {t('backToEvents')}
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

  const getTicketForTier = (tierKey) =>
    tickets.find((t) => t.tier === tierKey);

  const standardTicket = getTicketForTier('standard');
  const premiumTicket = getTicketForTier('premium');
  const vipTicket = getTicketForTier('vip');
  const meetTicket = getTicketForTier('meet_greet');

  const standardPrice = standardTicket?.price || 500;
  const premiumPrice = premiumTicket?.price || 1000;
  const vipPrice = vipTicket?.price || 3200;
  const meetPrice = meetTicket?.price || 6200;

  const lowestPrice = tickets.length
    ? Math.min(...tickets.map((t) => t.price))
    : standardPrice;

  const activePrice =
    selectedTier === 'standard'
      ? standardPrice
      : selectedTier === 'premium'
      ? premiumPrice
      : selectedTier === 'vip'
      ? vipPrice
      : selectedTier === 'meet_greet'
      ? meetPrice
      : lowestPrice;

  const filteredTickets =
    selectedTier === 'all'
      ? tickets
      : tickets.filter((t) => t.tier === selectedTier);

  // Logical price order: Standard (500) -> Premium (1000) -> VIP (3200) -> Meet & Greet (6200)
  const listings = [...filteredTickets]
    .sort((a, b) => a.price - b.price)
    .map((tItem) => {
      const available = Math.max(0, tItem.quantity - tItem.sold);
      const meta = ZONE_META[tItem.tier] || ZONE_META.standard;
      return {
        ...tItem,
        available,
        section: meta.sectionName,
        row: meta.rowName,
        code: meta.sectionCode,
        score: meta.score,
        badgeClass: meta.badgeClass,
      };
    });

  const isAll = selectedTier === 'all';
  const isStandardActive = isAll || selectedTier === 'standard';
  const isPremiumActive = isAll || selectedTier === 'premium';
  const isVipActive = isAll || selectedTier === 'vip';
  const isMeetActive = isAll || selectedTier === 'meet_greet';

  return (
    <div className="vs-page">
      <div className="vs-notice-bar">{t('resaleNotice')}</div>

      <div className="vs-container">
        {/* Header */}
        <div className="vs-event-header">
          <button
            className="vs-back-circle"
            onClick={() => navigate(-1)}
            aria-label={t('back')}
          >
            ‹
          </button>
          <div>
            <h1>{event.artist?.name || event.title}</h1>
            <p className="vs-venue-sub">
              {event.venue?.name} • {event.venue?.city}
            </p>
            <p className="vs-date-sub">{formattedDate}</p>
          </div>
        </div>

        {/* Date bar */}
        <div className="vs-date-bar">
          <div className="vs-date-bar-left">
            <strong>{formattedDate}</strong>
          </div>
          <span className="vs-shows-count">1 / 1 {t('shows')}</span>
        </div>

        {/* Controls */}
        <div className="vs-filter-row">
          <div className="vs-select-wrap active-cyan">
            <select
              value={globalQty}
              onChange={(e) => setGlobalQty(Number(e.target.value))}
            >
              {QTY_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? t('ticket') : t('tickets')}
                </option>
              ))}
            </select>
          </div>

          <div className="vs-select-wrap">
            <select
              value={selectedTier}
              onChange={(e) => setSelectedTier(e.target.value)}
            >
              <option value="all">{t('zones')} — All</option>
              <option value="standard">
                Standard — ${standardPrice.toLocaleString()}
              </option>
              <option value="premium">
                Premium — ${premiumPrice.toLocaleString()}
              </option>
              <option value="vip">VIP — ${vipPrice.toLocaleString()}</option>
              {hasMeetGreet && (
                <option value="meet_greet">
                  Meet & Greet — ${meetPrice.toLocaleString()}
                </option>
              )}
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
              {t('clear')}
            </button>
          )}
        </div>

        {/* Separate Clickable Zone Pills */}
        <div className="zone-pills-row">
          <button
            className={`zone-pill ${selectedTier === 'all' ? 'active' : ''}`}
            onClick={() => setSelectedTier('all')}
          >
            All Zones • From ${lowestPrice.toLocaleString()}
          </button>

          <button
            className={`zone-pill blue ${
              selectedTier === 'standard' ? 'active' : ''
            }`}
            onClick={() => setSelectedTier('standard')}
          >
            Upper Standard ${standardPrice.toLocaleString()}
          </button>

          <button
            className={`zone-pill pink ${
              selectedTier === 'premium' ? 'active' : ''
            }`}
            onClick={() => setSelectedTier('premium')}
          >
            Lower Premium ${premiumPrice.toLocaleString()}
          </button>

          <button
            className={`zone-pill purple ${
              selectedTier === 'vip' ? 'active' : ''
            }`}
            onClick={() => setSelectedTier('vip')}
          >
            Floor VIP ${vipPrice.toLocaleString()}
          </button>

          {hasMeetGreet && (
            <button
              className={`zone-pill gold ${
                selectedTier === 'meet_greet' ? 'active' : ''
              }`}
              onClick={() => setSelectedTier('meet_greet')}
            >
              Meet & Greet ${meetPrice.toLocaleString()}
            </button>
          )}
        </div>

        {/* Fans banner */}
        <div className="vs-fans-banner">
          👁 {326 + listings.length * 41} {t('fansShopping')}
        </div>

        {/* Selected Zone Summary Bar */}
        <div className="zone-status-bar">
          <span className="zone-status-label">SELECTED ZONE</span>
          <strong className="zone-status-value">
            {selectedTier === 'all'
              ? `All Zones — From $${lowestPrice.toLocaleString()}`
              : `${
                  ZONE_META[selectedTier]?.sectionName || selectedTier
                } — $${activePrice.toLocaleString()} ea`}
          </strong>
        </div>

        {/* Professional Arena Floorplan Map */}
        <div className="vs-map-box">
          <div className="pro-arena">
            {/* Upper Bowl Top Row */}
            <div className="pro-upper-bowl">
              {['201', '202', '203', '204', '205', '206'].map((num) => (
                <div
                  key={num}
                  className={`pro-sec pro-blue ${
                    isStandardActive ? 'pro-standard-ring' : ''
                  }`}
                >
                  {num}
                </div>
              ))}
            </div>

            {/* Middle: Lower Level + Stage/Floor + Lower Level */}
            <div className="pro-middle">
              <div className="pro-lower-left">
                {['101', '102', '103', '104', '105'].map((num) => (
                  <div
                    key={num}
                    className={`pro-sec pro-pink ${
                      isPremiumActive ? 'pro-premium-ring' : ''
                    }`}
                  >
                    {num}
                  </div>
                ))}
              </div>

              <div className="pro-center-zone">
                <div className="pro-stage">STAGE</div>

                <div
                  className={`pro-floor ${
                    selectedTier === 'vip'
                      ? 'pro-vip-selected'
                      : isVipActive
                      ? 'pro-vip-ring'
                      : ''
                  }`}
                >
                  <span>FLOOR VIP</span>
                  {selectedTier === 'vip' && (
                    <span className="arena-price-badge badge-vip">
                      ${activePrice.toLocaleString()}
                    </span>
                  )}
                </div>

                <div className="pro-mix-row">
                  <div className="pro-mix">MIX DESK</div>
                  {hasMeetGreet && (
                    <div
                      className={`pro-meet ${
                        selectedTier === 'meet_greet'
                          ? 'pro-meet-selected'
                          : ''
                      }`}
                    >
                      M&G
                      {selectedTier === 'meet_greet' && (
                        <span className="arena-price-badge badge-gold">
                          ${activePrice.toLocaleString()}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="pro-lower-right">
                {['106', '107', '108', '109'].map((num) => (
                  <div
                    key={num}
                    className={`pro-sec pro-pink ${
                      isPremiumActive ? 'pro-premium-ring' : ''
                    } ${
                      num === '106' && selectedTier === 'premium'
                        ? 'pro-pink-selected'
                        : ''
                    }`}
                  >
                    {num}
                    {num === '106' && selectedTier === 'premium' && (
                      <span className="arena-price-badge">
                        ${activePrice.toLocaleString()}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Upper Bowl Bottom Row */}
            <div className="pro-upper-bowl">
              {['210', '211', '212', '213', '214', '215'].map((num) => (
                <div
                  key={num}
                  className={`pro-sec pro-blue ${
                    isStandardActive ? 'pro-standard-ring' : ''
                  } ${
                    num === '213' && selectedTier === 'standard'
                      ? 'pro-blue-selected'
                      : ''
                  } ${
                    num === '213' && selectedTier === 'all'
                      ? 'pro-blue-selected'
                      : ''
                  }`}
                >
                  {num}
                  {num === '213' &&
                    (selectedTier === 'standard' || selectedTier === 'all') && (
                      <span className="arena-price-badge">
                        ${activePrice.toLocaleString()}
                      </span>
                    )}
                </div>
              ))}
            </div>

            {/* Legend */}
            <div className="arena-legend">
              <span>
                <i className="dot dot-blue" /> Upper Level $
                {standardPrice.toLocaleString()}
              </span>
              <span>
                <i className="dot dot-pink" /> Lower Level $
                {premiumPrice.toLocaleString()}
              </span>
              <span>
                <i className="dot dot-purple" /> Floor VIP $
                {vipPrice.toLocaleString()}
              </span>
              {hasMeetGreet && (
                <span>
                  <i className="dot dot-gold" /> Meet & Greet $
                  {meetPrice.toLocaleString()}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Listings Header */}
        <div className="vs-listings-top">
          <h2>
            {listings.length}{' '}
            {listings.length === 1 ? 'listing' : t('listings')}
            {selectedTier !== 'all'
              ? ` • ${ZONE_META[selectedTier]?.shortLabel}`
              : ''}
          </h2>
          <span className="vs-sort-label">{t('lowestPrice')} ↕</span>
        </div>

        {/* Professional Listing Cards */}
        <div className="vs-listings">
          {listings.length === 0 ? (
            <div className="empty-box">
              No tickets currently available in this zone.
            </div>
          ) : (
            listings.map((item, idx) => {
              const isTrueLowest = idx === 0 && selectedTier === 'all';

              return (
                <div
                  key={item._id}
                  className="vs-listing-row"
                  onClick={() =>
                    navigate(`/checkout/${item._id}?qty=${globalQty}`)
                  }
                >
                  <div className="vs-thumb-box-pro">
                    <MiniArenaThumb tier={item.tier} />
                    <span className="vs-code-tag">{item.code}</span>
                  </div>

                  <div className="vs-listing-mid">
                    <div className="vs-tier-kicker">
                      {ZONE_META[item.tier]?.shortLabel || 'Live Ticket'}
                    </div>
                    <h3>{item.section}</h3>
                    <p className="vs-row-line">
                      {item.row} • {item.available}{' '}
                      {item.available === 1 ? t('ticket') : t('tickets')}{' '}
                      <span className="vs-verified-check">✔</span>
                    </p>
                    <p
                      className={
                        isTrueLowest ? 'vs-lowest-green' : 'vs-verified-sub'
                      }
                    >
                      {isTrueLowest
                        ? 'Lowest Price Available'
                        : item.tier === 'meet_greet'
                        ? 'Official VIP Package • Instant Confirmation'
                        : 'Verified Resale • Instant Delivery'}
                    </p>
                  </div>

                  <div className="vs-listing-right">
                    <div className="vs-score-row">
                      <span className={`vs-score-pill ${item.badgeClass}`}>
                        {item.score}
                      </span>
                    </div>
                    <span className="vs-fees-text">{t('feesIncl')}</span>
                    <div className="vs-price-line">
                      <strong className="vs-price-big">
                        ${item.price.toLocaleString()}
                      </strong>
                      <span className="vs-ea-text">{t('ea')}</span>
                    </div>
                    <span className="vs-select-cta">Select Tickets →</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}