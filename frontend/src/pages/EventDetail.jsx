import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';

const QTY_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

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
        <p className="muted-text">Loading...</p>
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

  const listings = filteredTickets.map((tItem, idx) => {
    const available = Math.max(0, tItem.quantity - tItem.sold);

    const mapMeta =
      tItem.tier === 'vip'
        ? { section: 'Floor VIP', row: 'Row A', code: 'VIP', score: '9.4 Excellent' }
        : tItem.tier === 'premium'
        ? { section: 'Upper Level 201', row: 'Row 9', code: '201', score: '7.8 Very Good' }
        : tItem.tier === 'meet_greet'
        ? { section: 'Backstage Meet & Greet', row: 'Official Package', code: 'M&G', score: '8.5 Great' }
        : idx % 2 === 0
        ? { section: 'Upper Level 213', row: 'Row 22', code: '213', score: '8.2 Great' }
        : { section: 'Upper Level 203', row: 'Row 19', code: '203', score: '7.5 Very Good' };

    return {
      ...tItem,
      available,
      ...mapMeta,
    };
  });

  return (
    <div className="vs-page">
      <div className="vs-notice-bar">{t('resaleNotice')}</div>

      <div className="vs-container">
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
              {event.venue?.name} in {event.venue?.city}
            </p>
            <p className="vs-date-sub">{formattedDate}</p>
          </div>
        </div>

        <div className="vs-date-bar">
          <div className="vs-date-bar-left">
            <strong>{formattedDate}</strong>
          </div>
          <span className="vs-shows-count">1 / 1 {t('shows')}</span>
        </div>

        <div className="vs-filter-row">
          <button className="vs-filter-icon-btn" title="Filters">
            ☰
          </button>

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

        <div className="vs-fans-banner">
          👁 {326 + listings.length * 41} {t('fansShopping')}
        </div>

        {/* Arena Map */}
        <div className="vs-map-box">
          <div className="vs-map-inner">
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

            <div className="vs-center-arena">
              <div className="vs-stage-circle">
                <span>STAGE</span>
              </div>
              <div className="vs-floor-box">FLOOR</div>
              <div className="vs-mix-box">MIX</div>
            </div>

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
              <div className="vs-sec highlighted-wrap">
                <span className="vs-price-bubble">
                  ${lowestPrice.toLocaleString()}
                </span>
                <div className="vs-sec pink-active">213</div>
              </div>
            </div>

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

        <div className="vs-listings-top">
          <h2>
            {listings.length} {t('listings')}
          </h2>
          <span className="vs-sort-label">{t('lowestPrice')} ↕</span>
        </div>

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
                {idx === 0 && (
                  <span className="vs-viewed-tag">{t('viewed')}</span>
                )}
                <div className="vs-thumb-mini">
                  <span className="vs-mini-stage" />
                  <span className="vs-mini-highlight" />
                </div>
              </div>

              <div className="vs-listing-mid">
                <h3>{item.section}</h3>
                <p className="vs-row-line">
                  {item.row} | {item.available}{' '}
                  {item.available === 1 ? t('ticket') : t('tickets')}{' '}
                  <span className="vs-verified-check">✔</span>
                </p>
                <p className="vs-lowest-green">{t('lowestInSection')}</p>
              </div>

              <div className="vs-listing-right">
                <div className="vs-score-row">
                  <span className="vs-score-pill">{item.score}</span>
                </div>
                <span className="vs-fees-text">{t('feesIncl')}</span>
                <strong className="vs-price-big">
                  ${item.price.toLocaleString()}
                </strong>
                <span className="vs-ea-text">{t('ea')}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}