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
    defaultPrice: 500,
  },
  premium: {
    label: 'Premium',
    sectionCode: '106',
    sectionName: 'Lower Level Premium',
    rowName: 'Row 9',
    score: '8.9 Very Good',
    badgeClass: 'score-emerald',
    defaultPrice: 1000,
  },
  vip: {
    label: 'VIP',
    sectionCode: 'VIP',
    sectionName: 'Floor VIP',
    rowName: 'Row A',
    score: '9.5 Excellent',
    badgeClass: 'score-purple',
    defaultPrice: 3200,
  },
  meet_greet: {
    label: 'Meet & Greet',
    sectionCode: 'M&G',
    sectionName: 'Backstage Meet & Greet',
    rowName: 'Official Package',
    score: '9.9 Official VIP',
    badgeClass: 'score-gold',
    defaultPrice: 6200,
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

  const isStandardActive =
    selectedTier === 'all' || selectedTier === 'standard';
  const isPremiumActive = selectedTier === 'premium';
  const isVipActive = selectedTier === 'vip';
  const isMeetActive = selectedTier === 'meet_greet';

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

        {/* Quantity + Zone selector dropdown */}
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
            className={`zone-pill blue ${selectedTier === 'standard' ? 'active' : ''}`}
            onClick={() => setSelectedTier('standard')}
          >
            Standard ${standardPrice.toLocaleString()}
          </button>

          <button
            className={`zone-pill pink ${selectedTier === 'premium' ? 'active' : ''}`}
            onClick={() => setSelectedTier('premium')}
          >
            Premium ${premiumPrice.toLocaleString()}
          </button>

          <button
            className={`zone-pill purple ${selectedTier === 'vip' ? 'active' : ''}`}
            onClick={() => setSelectedTier('vip')}
          >
            VIP ${vipPrice.toLocaleString()}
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

        {/* Dynamic Zone Status Bar */}
        <div className="zone-status-bar">
          <span className="zone-status-label">SELECTED ZONE</span>
          <strong className="zone-status-value">
            {selectedTier === 'all'
              ? `All Zones — From $${lowestPrice.toLocaleString()}`
              : `${
                  ZONE_META[selectedTier]?.label || selectedTier
                } — $${activePrice.toLocaleString()} ea`}
          </strong>
        </div>

        {/* Dynamic Arena Map */}
        <div className="vs-map-box">
          <div className="arena-diagram">
            <div className="arena-row">
              <div className="arena-sec sec-blue">201</div>
              <div className="arena-sec sec-blue">202</div>
              <div className="arena-sec sec-blue">203</div>
              <div className="arena-sec sec-blue">204</div>
              <div className="arena-sec sec-blue">205</div>
            </div>

            <div className="arena-middle">
              <div className="arena-col">
                <div
                  className={`arena-sec ${
                    isPremiumActive ? 'sec-highlighted-pink' : 'sec-pink'
                  }`}
                >
                  106
                  {isPremiumActive && (
                    <span className="arena-price-badge">
                      ${activePrice.toLocaleString()}
                    </span>
                  )}
                </div>
                <div
                  className={`arena-sec ${
                    isPremiumActive ? 'sec-highlighted-pink' : 'sec-pink'
                  }`}
                >
                  107
                </div>
              </div>

              <div className="arena-center">
                <div className="arena-stage-pill">STAGE</div>

                <div
                  className={`arena-floor-box ${
                    isVipActive ? 'sec-highlighted-vip' : ''
                  }`}
                >
                  FLOOR VIP
                  {isVipActive && (
                    <span className="arena-price-badge badge-vip">
                      ${activePrice.toLocaleString()}
                    </span>
                  )}
                </div>

                {hasMeetGreet && (
                  <div
                    className={`arena-meet-box ${
                      isMeetActive ? 'sec-highlighted-gold' : ''
                    }`}
                  >
                    MEET & GREET
                    {isMeetActive && (
                      <span className="arena-price-badge badge-gold">
                        ${activePrice.toLocaleString()}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="arena-col">
                <div
                  className={`arena-sec ${
                    isPremiumActive ? 'sec-highlighted-pink' : 'sec-pink'
                  }`}
                >
                  108
                </div>
                <div
                  className={`arena-sec ${
                    isPremiumActive ? 'sec-highlighted-pink' : 'sec-pink'
                  }`}
                >
                  109
                </div>
              </div>
            </div>

            <div className="arena-row">
              <div className="arena-sec sec-blue">214</div>
              <div className="arena-sec sec-blue">215</div>
              <div
                className={`arena-sec ${
                  isStandardActive ? 'sec-highlighted-blue' : 'sec-blue'
                }`}
              >
                213
                {isStandardActive && (
                  <span className="arena-price-badge">
                    ${activePrice.toLocaleString()}
                  </span>
                )}
              </div>
              <div className="arena-sec sec-blue">216</div>
              <div className="arena-sec sec-blue">217</div>
            </div>

            <div className="arena-legend">
              <span>
                <i className="dot dot-blue" /> Standard $
                {standardPrice.toLocaleString()}
              </span>
              <span>
                <i className="dot dot-pink" /> Premium $
                {premiumPrice.toLocaleString()}
              </span>
              <span>
                <i className="dot dot-purple" /> VIP ${vipPrice.toLocaleString()}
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
              ? ` • ${ZONE_META[selectedTier]?.label}`
              : ''}
          </h2>
          <span className="vs-sort-label">{t('lowestPrice')} ↕</span>
        </div>

        {/* Listings */}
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