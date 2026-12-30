import { Link } from 'react-router-dom';
import { CalendarIcon, PinIcon } from './Icons';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1585699324551-f6c309eedeca?auto=format&fit=crop&w=1200&q=80';

export default function EventCard({ event }) {
  const formattedDate = new Date(event.date).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="card">
      <div className="card-img-wrap">
        <img
          src={event.imageUrl || FALLBACK_IMAGE}
          alt={event.title}
          className="card-img"
          loading="lazy"
          onError={(e) => {
            e.target.onerror = null;
            e.target.src = FALLBACK_IMAGE;
          }}
        />
        <div className="card-overlay" />
        {event.category && (
          <span className="card-badge">{event.category.name}</span>
        )}
      </div>

      <div className="card-body">
        <h3 className="card-title">{event.title}</h3>

        {event.artist && (
          <Link
            to={`/artists/${event.artist.slug}`}
            className="card-artist"
            style={{ textDecoration: 'underline' }}
          >
            {event.artist.name}
          </Link>
        )}

        <p className="card-meta meta-icon-row">
          <CalendarIcon size={14} />
          <span>{formattedDate}</span>
        </p>

        <p className="card-meta meta-icon-row">
          <PinIcon size={14} />
          <span>
            {event.venue?.name}
            {event.venue?.city ? `, ${event.venue.city}` : ''}
          </span>
        </p>

        <div className="card-footer">
          {event.startingPrice != null ? (
            <span className="card-price">
              From ${Number(event.startingPrice).toLocaleString()}
            </span>
          ) : (
            <span />
          )}

          <Link to={`/events/${event._id}`} className="btn card-btn">
            View Tickets
          </Link>
        </div>
      </div>
    </div>
  );
}