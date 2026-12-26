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

  return (
    <div className="tour-page">
      {/* Compact Artist Top Header (Vivid style) */}
      <div className="tour-top-bar">
        <button
          className="vs-square-back"
          onClick={() => navigate(-1)}
          aria-label="Back"
        >
          ←
        </button>
        <div className="tour-top-info">
          <h1>{artist.name}</h1>
          <p>{artist.category?.name || 'Live Tour'} • {events.length} Upcoming {events.length === 1 ? 'Show' : 'Shows'}</p>
        </div>
      </div>

      <div className="container" style={{ paddingTop: '10px' }}>
        <h2 className="section-title">{artist.name} Tour Dates</h2>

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
              const time = d.toLocaleTimeString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
              }).toLowerCase().replace(' ', '');

              const showArtistName =
                ev.title?.toLowerCase().includes(artist.name.toLowerCase())
                  ? artist.name
                  : ev.title || artist.name;

              return (
                <Link
                  key={ev._id}
                  to={`/events/${ev._id}`}
                  className="vs-tour-row"
                >
                  {/* Left date column */}
                  <div className="vs-tour-date-col">
                    <span className="vs-t-day">{dayName}</span>
                    <span className="vs-t-month">
                      {monthName} {dayNum}
                    </span>
                    <span className="vs-t-year">{year}</span>
                    <span className="vs-t-time">{time}</span>
                  </div>

                  {/* Right info column */}
                  <div className="vs-tour-info-col">
                    {idx < 2 && (
                      <span className="vs-deals-pill">💰 Deals Available</span>
                    )}
                    <h3>{showArtistName}</h3>
                    <p className="vs-t-venue">
                      {ev.venue?.name} • {ev.venue?.city}
                    </p>
                  </div>

                  <div className="vs-tour-arrow">›</div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}