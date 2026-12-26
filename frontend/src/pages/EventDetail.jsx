import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';

const QTY_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

const ZONE_META = {
  standard: {
    label: 'Standard',
    sectionCode: '213',
    sectionName: 'Upper Level Standard',
    rowName: 'Row 22',
    score: '8.4 Great Value',
    badgeClass: 'score-emerald',
    price: 500,
    highlightClass: 'zone-standard',
  },
  premium: {
    label: 'Premium',
    sectionCode: '106',
    sectionName: 'Lower Level Premium',
    rowName: 'Row 9',
    score: '8.9 Very Good',
    badgeClass: 'score-emerald',
    price: 1000,
    highlightClass: 'zone-premium',
  },
  vip: {
    label: 'VIP',
    sectionCode: 'VIP',
    sectionName: 'Floor VIP',
    rowName: 'Row A',
    score: '9.5 Excellent',
    badgeClass: 'score-purple',
    price: 3200,
    highlightClass: 'zone-vip',
  },
  meet_greet: {
    label: 'Meet & Greet',
    sectionCode: 'M&G',
    sectionName: 'Backstage Meet & Greet',
    rowName: 'Official Package',
    score: '9.9 Official VIP',
    badgeClass: 'score-gold',
    price: 6200,
    highlightClass: 'zone-meet',
  },
};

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

  const filteredTickets =
    selectedTier === 'all'
      ? tickets
      : tickets.filter((t) => t.tier === selectedTier);

  const lowestPrice = tickets.length
    ? Math.min(...tickets.map((t) => t.price))
    : 500;

  // Price shown on map changes with selected zone
  const activeTierKey =
    selectedTier !== 'all' ? selectedTier : 'standard';

  const activeTicketForZone = tickets.find(
    (t) => t.tier === activeTierKey
  );

  const activePrice =
    selectedTier === 'all'
      ? lowestPrice
      : activeTicketForZone?.price ||
        ZONE_META[selectedTier]?.price ||
        lowestPrice;

  const listings = filteredTickets.map((tItem) => {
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

  const isStandardHighlighted =
    selectedTier === 'all' || selectedTier === 'standard';
  const isPremiumHighlighted = selectedTier === 'premium';
  const isVipHighlighted = selectedTier === 'vip';
  const isMeetHighlighted = selectedTier === 'meet_greet';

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

        {/* Filters */}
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
              <option value="all">{t('zones')}</option>
              <option value="standard">{t('standard')}</option>
              <option value="premium">{t('premium')}</option>
              <option value="vip">{t('vip')}</option>
              {hasMeetGreet && (
                <option value="meet_greet">{t('meetGreet')}</option>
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

        {/* Fans banner */}
        <div className="vs-fans-banner">
          👁 {326 + listings.length * 41} {t('fansShopping')}
        </div>

        {/* Dynamic Zone Status Bar */}
        <div className="zone-status-bar">
          <span className="zone-status-label">ACTIVE ZONE</span>
          <strong className="zone-status-value">
            {selectedTier === 'all'
              ? `All Zones — From $${activePrice.toLocaleString()}`
              : `${ZONE_META[selectedTier]?.label || selectedTier} — $${activePrice.toLocaleString()} ea`}
          </strong>
        </div>

        {/* Clean Interactive Arena Map */}
        <div className="vs-map-box">
          <div className="arena-diagram">
            {/* Top Standard Ring */}
            <div className="arena-row">
              <div
                className={`arena-sec ${
                  isStandardHighlighted ? 'sec-highlighted-blue' : 'sec-blue'
                }`}
              >
                201
              </div>
              <div className="arena-sec sec-blue">202</div>
              <div className="arena-sec sec-blue">203</div>
              <div className="arena-sec sec-blue">204</div>
              <div className="arena-sec sec-blue">205</div>
            </div>

            {/* Middle Stage + Premium + Floor VIP */}
            <div className="arena-middle">
              {/* Premium Left */}
              <div className="arena-col">
                <div
                  className={`arena-sec ${
                    isPremiumHighlighted ? 'sec-highlighted-pink' : 'sec-pink'
                  }`}
                >
                  106
                  {isPremiumHighlighted && (
                    <span className="arena-price-badge">
                      ${activePrice.toLocaleString()}
                    </span>
                  )}
                </div>
                <div
                  className={`arena-sec ${
                    isPremiumHighlighted ? 'sec-highlighted-pink' : 'sec-pink'
                  }`}
                >
                  107
                </div>
              </div>

              {/* Center Floor */}
              <div className="arena-center">
                <div className="arena-stage-pill">STAGE</div>

                <div
                  className={`arena-floor-box ${
                    isVipHighlighted ? 'sec-highlighted-vip' : ''
                  }`}
                >
                  FLOOR VIP
                  {isVipHighlighted && (
                    <span className="arena-price-badge badge-vip">
                      ${activePrice.toLocaleString()}
                    </span>
                  )}
                </div>

                <div
                  className={`arena-meet-box ${
                    isMeetHighlighted ? 'sec-highlighted-gold' : ''
                  }`}
                >
                  MEET & GREET
                  {isMeetHighlighted && (
                    <span className="arena-price-badge badge-gold">
                      ${activePrice.toLocaleString()}
                    </span>
                  )}
                </div>
              </div>

              {/* Premium Right */}
              <div className="arena-col">
                <div
                  className={`arena-sec ${
                    isPremiumHighlighted ? 'sec-highlighted-pink' : 'sec-pink'
                  }`}
                >
                  108
                </div>
                <div
                  className={`arena-sec ${
                    isPremiumHighlighted ? 'sec-highlighted-pink' : 'sec-pink'
                  }`}
                >
                  109
                </div>
              </div>
            </div>

            {/* Bottom Standard Ring */}
            <div className="arena-row">
              <div className="arena-sec sec-blue">214</div>
              <div className="arena-sec sec-blue">215</div>
              <div
                className={`arena-sec ${
                  isStandardHighlighted
                    ? 'sec-highlighted-blue'
                    : 'sec-blue'
                }`}
              >
                213
                {isStandardHighlighted && (
                  <span className="arena-price-badge">
                    ${activePrice.toLocaleString()}
                  </span>
                )}
              </div>
              <div className="arena-sec sec-blue">216</div>
              <div className="arena-sec sec-blue">217</div>
            </div>

            {/* Legend */}
            <div className="arena-legend">
              <span>
                <i className="dot dot-blue" /> Standard ${ZONE_META.standard.price}
              </span>
              <span>
                <i className="dot dot-pink" /> Premium ${ZONE_META.premium.price}
              </span>
              <span>
                <i className="dot dot-purple" /> VIP ${ZONE_META.vip.price}
              </span>
              {hasMeetGreet && (
                <span>
                  <i className="dot dot-gold" /> Meet & Greet ${ZONE_META.meet_greet.price}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Listings Header */}
        <div className="vs-listings-top">
          <h2>
            {listings.length} {listings.length === 1 ? 'listing' : t('listings')}
          </h2>
          <span className="vs-sort-label">{t('lowestPrice')} ↕</span>
        </div>

        {/* Listings */}
        <div className="vs-listings">
          {listings.map((item, idx) => (
            <div
              key={item._id}
              className="vs-listing-row"
              onClick={() =>
                navigate(`/checkout/${item._id}?qty=${globalQty}`)
              }
            >
              <div className="vs-thumb-box">
                <div className="vs-thumb-mini">
                  <span className="vs-mini-stage" />
                  <span className="vs-mini-highlight" />
                </div>
                <span className="vs-code-tag">{item.code}</span>
              </div>

              <div className="vs-listing-mid">
                <h3>{item.section}</h3>
                <p className="vs-row-line">
                  {item.row} • {item.available}{' '}
                  {item.available === 1 ? t('ticket') : t('tickets')}{' '}
                  <span className="vs-verified-check">✔</span>
                </p>
                <p
                  className={
                    idx === 0 && selectedTier === 'all'
                      ? 'vs-lowest-green'
                      : 'vs-verified-sub'
                  }
                >
                  {idx === 0 && selectedTier === 'all'
                    ? t('lowestInSection')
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
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}