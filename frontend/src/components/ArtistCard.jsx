import { Link } from 'react-router-dom';

export default function ArtistCard({ artist }) {
  const nextDate = artist.nextEventDate
    ? new Date(artist.nextEventDate).toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'New dates coming soon';

  return (
    <div className="card artist-card">
      <div className="card-img-wrap">
        <img
          src={artist.imageUrl}
          alt={artist.name}
          className="card-img"
          loading="lazy"
        />
        <div className="card-overlay" />
        {artist.category && (
          <span className="card-badge">{artist.category.name}</span>
        )}
      </div>

      <div className="card-body">
        <h3 className="card-title">{artist.name}</h3>

        <p
          style={{
            color: '#94a3b8',
            fontSize: '13px',
            lineHeight: 1.4,
          }}
        >
          {artist.bio
            ? artist.bio.slice(0, 95) + (artist.bio.length > 95 ? '...' : '')
            : ''}
        </p>

        <p className="card-meta">
          🎤 {artist.showCount} Upcoming{' '}
          {artist.showCount === 1 ? 'Show' : 'Shows'}
        </p>

        {artist.nextEventDate && (
          <p className="card-meta">📅 Next: {nextDate}</p>
        )}

        {artist.nextVenue && <p className="card-meta">📍 {artist.nextVenue}</p>}

        <div className="card-footer">
          <Link
            to={`/artists/${artist.slug}`}
            className="btn card-btn"
            style={{ width: '100%', textAlign: 'center' }}
          >
            View Shows
          </Link>
        </div>
      </div>
    </div>
  );
}