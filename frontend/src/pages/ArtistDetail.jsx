import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';

export default function ArtistDetail() {
  const { slug } = useParams();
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
        <p style={{ color: '#94a3b8' }}>Loading artist...</p>
      </div>
    );
  }

  if (error || !artist) {
    return (
      <div className="container">
        <p style={{ color: '#f87171' }}>{error || 'Artist not found'}</p>
        <Link
          to="/events"
          className="btn"
          style={{ marginTop: '12px', display: 'inline-block' }}
        >
          Browse Artists
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div
        className="artist-banner"
        style={{ backgroundImage: `url(${artist.imageUrl})` }}
      >
        <div className="artist-banner-overlay">
          <span className="badge">{artist.category?.name}</span>
          <h1>{artist.name} Tickets</h1>
          <p className="artist-tour-sub">{artist.bio}</p>
        </div>
      </div>

      <div className="container">
        <div className="date-pill">
          📅 {events.length} Upcoming {events.length === 1 ? 'Show' : 'Shows'}
        </div>

        <h2 className="section-title">{artist.name} Tour Dates</h2>

        {events.length === 0 ? (
          <p style={{ color: '#94a3b8' }}>
            No upcoming shows listed for {artist.name} right now.
          </p>
        ) : (
          <div className="tour-list">
            {events.map((ev) => {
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
              });

              return (
                <Link
                  key={ev._id}
                  to={`/events/${ev._id}`}
                  className="tour-row"
                >
                  <div className="tour-date">
                    <span className="tour-day">{dayName}</span>
                    <span className="tour-month">
                      {monthName} {dayNum}
                    </span>
                    <span className="tour-year">{year}</span>
                    <span className="tour-time">{time}</span>
                  </div>

                  <div className="tour-info">
                    <span className="deal-pill">💰 Deals Available</span>
                    <h3>{ev.title}</h3>
                    <p>
                      {ev.venue?.name} • {ev.venue?.city}
                    </p>
                  </div>

                  <div className="tour-action">
                    <span className="btn card-btn">View Tickets</span>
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