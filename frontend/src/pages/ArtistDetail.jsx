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
        <p className="muted-text">Loading artist...</p>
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
        <div className="artist-page-top">
          <div className="date-pill">
            <span className="date-pill-dot" />
            {events.length} Upcoming {events.length === 1 ? 'Show' : 'Shows'}
          </div>
          <Link to="/events" className="back-link">
            ← Browse all artists
          </Link>
        </div>

        <h2 className="section-title">{artist.name} Tour Dates</h2>

        {events.length === 0 ? (
          <div className="empty-box">
            <p>No upcoming shows listed for {artist.name} right now.</p>
          </div>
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
                    <div className="tour-badges">
                      <span className="deal-pill">Deals Available</span>
                      <span className="verified-pill">Official Listing</span>
                    </div>
                    <h3>{ev.title}</h3>
                    <p className="tour-venue-line">
                      {ev.venue?.name} • {ev.venue?.city}
                    </p>
                    {ev.venue?.address && (
                      <p className="tour-address-line">{ev.venue.address}</p>
                    )}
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