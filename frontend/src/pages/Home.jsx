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
  const [categories, setCategories] = useState([]);
  const [cities, setCities] = useState([]);
  const [metaLoading, setMetaLoading] = useState(true);

  const [featuredArtists, setFeaturedArtists] = useState([]);
  const [featuredLoading, setFeaturedLoading] = useState(true);

  const [artists, setArtists] = useState([]);
  const [artistsLoading, setArtistsLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('');

  const [trendingEvents, setTrendingEvents] = useState([]);
  const [trendingLoading, setTrendingLoading] = useState(true);

  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [upcomingLoading, setUpcomingLoading] = useState(true);

  const [recentlyAdded, setRecentlyAdded] = useState([]);
  const [recentlyAddedLoading, setRecentlyAddedLoading] = useState(true);

  const [recentEvents, setRecentEvents] = useState([]);
  const [searchInput, setSearchInput] = useState('');

  // Categories + cities
  useEffect(() => {
    setMetaLoading(true);
    api
      .get('/events/meta/summary')
      .then((res) => {
        const cats = res.data?.categories || [];
        setMetaCategories(cats);
        setCategories(
          cats.map((c) => ({ _id: c._id, name: c.name, slug: c.slug }))
        );
        setCities(res.data?.cities || []);
      })
      .catch(() => {})
      .finally(() => setMetaLoading(false));
  }, []);

  // Featured artists
  useEffect(() => {
    setFeaturedLoading(true);
    api
      .get('/artists')
      .then((res) => {
        const list = res.data || [];
        const featured = list.filter((a) => a.featured);
        setFeaturedArtists(
          (featured.length > 0 ? featured : list).slice(0, 4)
        );
      })
      .catch(() => {})
      .finally(() => setFeaturedLoading(false));
  }, []);

  // All artists (category filtered)
  useEffect(() => {
    setArtistsLoading(true);
    const params = {};
    if (activeCategory) params.category = activeCategory;
    api
      .get('/artists', { params })
      .then((res) => setArtists(res.data || []))
      .catch(() => {})
      .finally(() => setArtistsLoading(false));
  }, [activeCategory]);

  // Trending events
  useEffect(() => {
    setTrendingLoading(true);
    api
      .get('/events', {
        params: { public: 'true', sort: 'popularity', limit: 6 },
      })
      .then((res) => setTrendingEvents(res.data || []))
      .catch(() => {})
      .finally(() => setTrendingLoading(false));
  }, []);

  // Upcoming events
  useEffect(() => {
    setUpcomingLoading(true);
    api
      .get('/events', {
        params: { public: 'true', sort: 'date_asc', limit: 6 },
      })
      .then((res) => setUpcomingEvents(res.data || []))
      .catch(() => {})
      .finally(() => setUpcomingLoading(false));
  }, []);

  // Recently added events
  useEffect(() => {
    setRecentlyAddedLoading(true);
    api
      .get('/events', {
        params: { public: 'true', sort: 'recent', limit: 4 },
      })
      .then((res) => setRecentlyAdded(res.data || []))
      .catch(() => {})
      .finally(() => setRecentlyAddedLoading(false));
  }, []);

  // Recently viewed (local)
  useEffect(() => {
    try {
      const raw = localStorage.getItem('tn_recent_events');
      const list = raw ? JSON.parse(raw) : [];
      if (Array.isArray(list)) setRecentEvents(list.slice(0, 6));
    } catch {
      // ignore
    }
  }, []);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const q = searchInput.trim();
    navigate(q ? `/events?search=${encodeURIComponent(q)}` : '/events');
  };

  return (
    <div>
      <section className="hero">
        <div className="hero-content">
          <h1>
            {t('heroTitle1')} <span>{t('heroTitle2')}</span> {t('heroTitle3')}
          </h1>
          <p>{t('heroSub')}</p>

          <form className="hero-search" onSubmit={handleHeroSearch}>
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

          <div className="hero-cta-row">
            <Link to="/events" className="btn-outline">
              Browse Events
            </Link>
          </div>
        </div>
      </section>

      <div className="container">
        {/* Browse by Category */}
        <section style={{ marginBottom: '40px' }}>
          <div className="section-head-row">
            <h2 className="section-title">Browse by Category</h2>
            <Link to="/events" className="section-link">
              See all events →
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

        {/* Trending Events */}
        <section style={{ marginBottom: '40px' }}>
          <div className="section-head-row">
            <h2 className="section-title">Trending Events</h2>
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

        {/* Featured Artists */}
        <section style={{ marginBottom: '40px' }}>
          <h2 className="section-title">{t('featuredArtists')}</h2>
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

        {/* Popular Cities */}
        {cities.length > 0 && (
          <section style={{ marginBottom: '40px' }}>
            <h2 className="section-title">Popular Cities</h2>
            <div className="cities-chips-row">
              {cities.slice(0, 12).map((c) => (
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

        {/* Upcoming Events */}
        <section style={{ marginBottom: '40px' }}>
          <div className="section-head-row">
            <h2 className="section-title">Upcoming Events</h2>
            <Link to="/events" className="section-link">
              See all →
            </Link>
          </div>

          {upcomingLoading ? (
            <BrandedLoader text="Loading upcoming events..." />
          ) : upcomingEvents.length === 0 ? (
            <p className="muted-text">No upcoming events yet.</p>
          ) : (
            <div className="grid">
              {upcomingEvents.map((ev) => (
                <EventCard key={ev._id} event={ev} />
              ))}
            </div>
          )}
        </section>

        {/* Recently Added Events */}
        {recentlyAdded.length > 0 && (
          <section style={{ marginBottom: '40px' }}>
            <div className="section-head-row">
              <h2 className="section-title">Recently Added</h2>
              <Link to="/events?sort=recent" className="section-link">
                See all →
              </Link>
            </div>

            {recentlyAddedLoading ? (
              <BrandedLoader text="Loading recently added events..." />
            ) : (
              <div className="grid">
                {recentlyAdded.map((ev) => (
                  <EventCard key={ev._id} event={ev} />
                ))}
              </div>
            )}
          </section>
        )}

        {/* Recently Viewed */}
        {recentEvents.length > 0 && (
          <section style={{ marginBottom: '40px' }}>
            <h2 className="section-title">Recently Viewed</h2>
            <div className="grid">
              {recentEvents.map((ev) => (
                <EventCard key={ev._id} event={ev} />
              ))}
            </div>
          </section>
        )}

        {/* Existing artists category pills + Upcoming Artists */}
        <section>
          <h2 className="section-title">
            {activeCategory
              ? categories.find((c) => c.slug === activeCategory)?.name ||
                t('events')
              : t('upcomingArtists')}
          </h2>

          <div className="category-bar">
            <button
              className={`cat-btn ${activeCategory === '' ? 'active' : ''}`}
              onClick={() => setActiveCategory('')}
            >
              {t('allEvents')}
            </button>

            {categories.map((cat) => (
              <button
                key={cat._id}
                className={`cat-btn ${
                  activeCategory === cat.slug ? 'active' : ''
                }`}
                onClick={() => setActiveCategory(cat.slug)}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {artistsLoading ? (
            <BrandedLoader text={t('loadingArtists')} />
          ) : artists.length === 0 ? (
            <p className="muted-text">{t('noArtists')}</p>
          ) : (
            <div className="grid">
              {artists.map((artist) => (
                <ArtistCard key={artist._id} artist={artist} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}