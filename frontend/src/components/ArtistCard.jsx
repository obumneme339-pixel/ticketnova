import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

export default function ArtistCard({ artist }) {
  const { t } = useLanguage();

  const nextDate = artist.nextEventDate
    ? new Date(artist.nextEventDate).toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : '';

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

        <p style={{ color: '#64748b', fontSize: '13px', lineHeight: 1.4 }}>
          {artist.bio ? artist.bio.slice(0, 85) + (artist.bio.length > 85 ? '...' : '') : ''}
        </p>

        <p className="card-meta">
          🎤 {artist.showCount} {artist.showCount === 1 ? t('show') : t('shows')}
        </p>

        {nextDate && <p className="card-meta">📅 {nextDate}</p>}

        {artist.nextVenue && <p className="card-meta">📍 {artist.nextVenue}</p>}

        <div className="card-footer">
          <Link
            to={`/artists/${artist.slug}`}
            className="btn card-btn"
            style={{ width: '100%', textAlign: 'center' }}
          >
            {t('viewShows')}
          </Link>
        </div>
      </div>
    </div>
  );
}