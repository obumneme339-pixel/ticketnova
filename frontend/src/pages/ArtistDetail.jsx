import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function ArtistDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [artist, setArtist] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .get(`/artists/${slug}`)
      .then((res) => {
        setArtist(res.data.artist);
        setEvents(res.data.events || []);
      })
      .catch((err) =>
        setError(err.response?.data?.message || 'Artist not found')
      )
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="container">
        <p className="muted-text">Loading tour dates...</p>
      </div>
    );
  }

  if (error || !artist) {
    return (
      <div className="container">
        <p className="error-text">{error || 'Artist not found'}</p>
        <Link to="/events" className="btn" style={{ marginTop: '12px' }}>
          Browse Artists
        </Link>
      </div>
    );
  }

  // Use first event's title as tour subtitle if it contains a tour name
  const firstTitle = events[0]?.title || '';
  const tourSubtitle = firstTitle.includes(':')
    ? firstTitle.split(':').slice(1).join(':').trim()
    : artist.category?.name || 'Live Tour 2026/2027';

  return (
    <div className="vs-page">
      {/* Top resale notice bar */}
      <div className="vs-notice-bar">
        All resale ticket prices may be above or below face value.
      </div>

      {/* Artist Banner Photo */}
      <div className="artist-hero-banner">
        <img
          src={artist.imageUrl}
          alt={artist.name}
          className="artist-hero-img"
        />
      </div>

      {/* Artist Title Block */}
      <div className="artist-title-block">
        <h1>{artist.name} Tickets</h1>
        <p className="artist-tour-subtitle">{tourSubtitle}</p>

        <button
          type="button"
          className="vs-date-pill-btn"
          onClick={() => {
            const el = document.getElementById('tour-dates-list');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }}
        >
          <span>📅</span> Date
        </button>
      </div>

      <div className="artist-dates-wrap" id="tour-dates-list">
        <h2 className="artist-dates-heading">
          {artist.name} Tour Dates
        </h2>

        {events.length === 0 ? (
          <div className="empty-box">
            <p>No upcoming shows listed for {artist.name} right now.</p>
          </div>
        ) : (
          <div className="vs-tour-list">
            {events.map((ev, idx) => {
              const d = new Date(ev.date);
              const dayName = d
                .toLocaleDateString('en-US', { weekday: 'short' })
                .toUpperCase();
              const monthName = d.toLocaleDateString('en-US', {
                month: 'short',
              });
              const dayNum = d.getDate();
              const year = d.getFullYear();
              const time = d
                .toLocaleTimeString('en-US', {
                  hour: 'numeric',
                  minute: '2-digit',
                })
                .toLowerCase()
                .replace(' ', '');

              return (
                <Link
                  key={ev._id}
                  to={`/events/${ev._id}`}
                  className="vs-tour-row"
                >
                  <div className="vs-tour-date-col">
                    <span className="vs-t-day">{dayName}</span>
                    <span className="vs-t-month">
                      {monthName} {dayNum}
                    </span>
                    <span className="vs-t-year">{year}</span>
                    <span className="vs-t-time">{time}</span>
                  </div>

                  <div className="vs-tour-info-col">
                    {idx < 2 && (
                      <span className="vs-deals-pill">
                        💰 Deals Available
                      </span>
                    )}
                    <h3>{artist.name}</h3>
                    <p className="vs-t-venue">
                      {ev.venue?.name} • {ev.venue?.city}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}