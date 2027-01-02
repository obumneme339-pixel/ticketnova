import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import ArtistCard from '../components/ArtistCard';
import EventCard from '../components/EventCard';
import BrandedLoader from '../components/BrandedLoader';
import { useLanguage } from '../context/LanguageContext';

export default function Home() {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [metaCategories, setMetaCategories] = useState([]);
  const [cities, setCities] = useState([]);
  const [metaLoading, setMetaLoading] = useState(true);

  const [featuredArtists, setFeaturedArtists] = useState([]);
  const [featuredLoading, setFeaturedLoading] = useState(true);

  const [trendingEvents, setTrendingEvents] = useState([]);
  const [trendingLoading, setTrendingLoading] = useState(true);

  const [searchInput, setSearchInput] = useState('');

  useEffect(() => {
    setMetaLoading(true);
    api
      .get('/events/meta/summary')
      .then((res) => {
        setMetaCategories(res.data?.categories || []);
        setCities(res.data?.cities || []);
      })
      .catch(() => {})
      .finally(() => setMetaLoading(false));
  }, []);

  useEffect(() => {
    setFeaturedLoading(true);
    api
      .get('/artists')
      .then((res) => {
        const list = res.data || [];
        const featured = list.filter((a) => a.featured);
        setFeaturedArtists((featured.length > 0 ? featured : list).slice(0, 4));
      })
      .catch(() => {})
      .finally(() => setFeaturedLoading(false));
  }, []);

  useEffect(() => {
    setTrendingLoading(true);
    api
      .get('/events', {
        params: { public: 'true', sort: 'popularity', limit: 4 },
      })
      .then((res) => setTrendingEvents(res.data || []))
      .catch(() => {})
      .finally(() => setTrendingLoading(false));
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchInput.trim();
    navigate(q ? `/events?search=${encodeURIComponent(q)}` : '/events');
  };

  return (
    <div>
      {/* ============ HERO ============ */}
      <section className="hero">
        <div className="hero-content">
          <h1>
            {t('heroTitle1')} <span>{t('heroTitle2')}</span> {t('heroTitle3')}
          </h1>
          <p>{t('heroSub')}</p>

          <form className="hero-search" onSubmit={handleSearch}>
            <input
              type="text"
              placeholder={t('searchPlaceholder')}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <button type="submit" className="btn">
              Search
            </button>
          </form>
        </div>
      </section>

      <div className="container">
        {/* ============ BROWSE BY CATEGORY ============ */}
        <section className="home-section">
          <div className="section-head-row">
            <div>
              <h2 className="section-title">Browse by Category</h2>
              <p className="section-sub">
                Find your next live experience by type
              </p>
            </div>
            <Link to="/events" className="section-link">
              See all →
            </Link>
          </div>

          {metaLoading ? (
            <BrandedLoader text="Loading categories..." />
          ) : metaCategories.length === 0 ? (
            <p className="muted-text">No categories yet.</p>
          ) : (
            <div className="category-cards-grid">
              {metaCategories.map((cat) => (
                <Link
                  key={cat._id}
                  to={`/events?category=${cat.slug}`}
                  className="category-card"
                >
                  {cat.imageUrl ? (
                    <img
                      src={cat.imageUrl}
                      alt={cat.name}
                      className="category-card-img"
                      loading="lazy"
                    />
                  ) : (
                    <div className="category-card-fallback" />
                  )}
                  <div className="category-card-overlay" />
                  <div className="category-card-content">
                    <h3>{cat.name}</h3>
                    <span>
                      {cat.count} {cat.count === 1 ? 'event' : 'events'}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* ============ TRENDING EVENTS ============ */}
        <section className="home-section">
          <div className="section-head-row">
            <div>
              <h2 className="section-title">Trending Events</h2>
              <p className="section-sub">Most popular shows right now</p>
            </div>
            <Link to="/events?sort=popularity" className="section-link">
              See all →
            </Link>
          </div>

          {trendingLoading ? (
            <BrandedLoader text="Loading trending events..." />
          ) : trendingEvents.length === 0 ? (
            <p className="muted-text">No trending events right now.</p>
          ) : (
            <div className="grid">
              {trendingEvents.map((ev) => (
                <EventCard key={ev._id} event={ev} />
              ))}
            </div>
          )}
        </section>

        {/* ============ FEATURED ARTISTS ============ */}
        <section className="home-section">
          <div className="section-head-row">
            <div>
              <h2 className="section-title">Featured Artists</h2>
              <p className="section-sub">Top performers on tour</p>
            </div>
            <Link to="/events?view=artists" className="section-link">
              See all →
            </Link>
          </div>

          {featuredLoading ? (
            <BrandedLoader text="Loading featured artists..." />
          ) : featuredArtists.length === 0 ? (
            <p className="muted-text">{t('noArtists')}</p>
          ) : (
            <div className="grid">
              {featuredArtists.map((artist) => (
                <ArtistCard key={artist._id} artist={artist} />
              ))}
            </div>
          )}
        </section>

        {/* ============ POPULAR CITIES ============ */}
        {cities.length > 0 && (
          <section className="home-section">
            <div className="section-head-row">
              <div>
                <h2 className="section-title">Popular Cities</h2>
                <p className="section-sub">Find events near you</p>
              </div>
            </div>

            <div className="cities-chips-row">
              {cities.slice(0, 8).map((c) => (
                <Link
                  key={c.city}
                  to={`/events?city=${encodeURIComponent(c.city)}`}
                  className="city-chip"
                >
                  <span className="city-chip-name">{c.city}</span>
                  <span className="city-chip-count">{c.count}</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* ============ BOTTOM CTA ============ */}
        <section className="home-cta-band">
          <div>
            <h2>Ready for your next live experience?</h2>
            <p>
              Browse concerts, comedy, sports, theatre, and festivals — all in
              one place.
            </p>
          </div>
          <Link to="/events" className="btn">
            Browse All Events
          </Link>
        </section>
      </div>
    </div>
  );
}