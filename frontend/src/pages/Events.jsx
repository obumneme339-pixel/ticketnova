import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../services/api';
import EventCard from '../components/EventCard';
import ArtistCard from '../components/ArtistCard';
import BrandedLoader from '../components/BrandedLoader';
import { useLanguage } from '../context/LanguageContext';

export default function Events() {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const categoryFromUrl = searchParams.get('category') || '';
  const cityFromUrl = searchParams.get('city') || '';
  const searchFromUrl = searchParams.get('search') || '';
  const sortFromUrl = searchParams.get('sort') || 'date_asc';
  const dateRangeFromUrl = searchParams.get('dateRange') || 'all';
  const priceRangeFromUrl = searchParams.get('priceRange') || 'all';
  const viewFromUrl = searchParams.get('view') || 'events';

  const [searchInput, setSearchInput] = useState(searchFromUrl);
  const [categories, setCategories] = useState([]);
  const [cities, setCities] = useState([]);

  const [events, setEvents] = useState([]);
  const [artists, setArtists] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setSearchInput(searchFromUrl);
  }, [searchFromUrl]);

  useEffect(() => {
    api
      .get('/events/meta/summary')
      .then((res) => {
        const cats = res.data?.categories || [];
        setCategories(
          cats.map((c) => ({ _id: c._id, name: c.name, slug: c.slug }))
        );
        setCities(res.data?.cities || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = {};
    if (categoryFromUrl) params.category = categoryFromUrl;
    if (searchFromUrl.trim()) params.search = searchFromUrl.trim();

    if (viewFromUrl === 'artists') {
      api
        .get('/artists', { params })
        .then((res) => setArtists(res.data || []))
        .catch(() => {})
        .finally(() => setLoading(false));
      return;
    }

    params.public = 'true';
    params.sort = sortFromUrl;
    if (cityFromUrl) params.city = cityFromUrl;

    if (dateRangeFromUrl !== 'all') {
      const now = new Date();
      const end = new Date(now);
      if (dateRangeFromUrl === 'week') end.setDate(end.getDate() + 7);
      else if (dateRangeFromUrl === 'month') end.setDate(end.getDate() + 30);
      else if (dateRangeFromUrl === 'quarter') end.setDate(end.getDate() + 90);
      params.dateTo = end.toISOString();
    }

    if (priceRangeFromUrl !== 'all') {
      if (priceRangeFromUrl === 'under500') params.maxPrice = 499;
      else if (priceRangeFromUrl === '500-1500') {
        params.minPrice = 500;
        params.maxPrice = 1500;
      } else if (priceRangeFromUrl === '1500-3000') {
        params.minPrice = 1500;
        params.maxPrice = 3000;
      } else if (priceRangeFromUrl === 'over3000') params.minPrice = 3000;
    }

    api
      .get('/events', { params })
      .then((res) => setEvents(res.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [
    categoryFromUrl,
    cityFromUrl,
    searchFromUrl,
    sortFromUrl,
    dateRangeFromUrl,
    priceRangeFromUrl,
    viewFromUrl,
  ]);

  const setFilter = (key, value, defaultValue = '') => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === defaultValue) next.delete(key);
    else next.set(key, value);
    setSearchParams(next);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setFilter('search', searchInput.trim());
  };

  const handleCategoryClick = (slug) => {
    setFilter('category', slug);
  };

  const clearFilters = () => {
    const next = new URLSearchParams();
    if (viewFromUrl === 'artists') next.set('view', 'artists');
    setSearchParams(next);
    setSearchInput('');
  };

  const hasFilters =
    categoryFromUrl ||
    cityFromUrl ||
    searchFromUrl ||
    dateRangeFromUrl !== 'all' ||
    priceRangeFromUrl !== 'all' ||
    sortFromUrl !== 'date_asc';

  return (
    <div className="container">
      <div className="events-head-row">
        <div>
          <h1 className="page-title">Discover Events</h1>
          <p className="muted-text">
            Find concerts, comedy, sports, theatre, festivals and more.
          </p>
        </div>

        <div className="events-view-toggle">
          <button
            type="button"
            className={`cat-btn ${viewFromUrl !== 'artists' ? 'active' : ''}`}
            onClick={() => setFilter('view', 'events', 'events')}
          >
            Events
          </button>
          <button
            type="button"
            className={`cat-btn ${viewFromUrl === 'artists' ? 'active' : ''}`}
            onClick={() => setFilter('view', 'artists', 'events')}
          >
            Artists
          </button>
        </div>
      </div>

      <form className="discovery-search-form" onSubmit={handleSearchSubmit}>
        <input
          type="text"
          placeholder="Search artist, event, venue, or city..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <button type="submit" className="btn">
          Search
        </button>
      </form>

      <div className="category-bar">
        <button
          className={`cat-btn ${categoryFromUrl === '' ? 'active' : ''}`}
          onClick={() => handleCategoryClick('')}
        >
          {t('allEvents')}
        </button>

        {categories.map((cat) => (
          <button
            key={cat._id}
            className={`cat-btn ${
              categoryFromUrl === cat.slug ? 'active' : ''
            }`}
            onClick={() => handleCategoryClick(cat.slug)}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {viewFromUrl !== 'artists' && (
        <div className="discovery-filters-row">
          <div className="filter-field">
            <label>City</label>
            <select
              value={cityFromUrl}
              onChange={(e) => setFilter('city', e.target.value)}
            >
              <option value="">All cities</option>
              {cities.map((c) => (
                <option key={c.city} value={c.city}>
                  {c.city} ({c.count})
                </option>
              ))}
            </select>
          </div>

          <div className="filter-field">
            <label>Date</label>
            <select
              value={dateRangeFromUrl}
              onChange={(e) =>
                setFilter('dateRange', e.target.value, 'all')
              }
            >
              <option value="all">Any date</option>
              <option value="week">Next 7 days</option>
              <option value="month">Next 30 days</option>
              <option value="quarter">Next 90 days</option>
            </select>
          </div>

          <div className="filter-field">
            <label>Price</label>
            <select
              value={priceRangeFromUrl}
              onChange={(e) =>
                setFilter('priceRange', e.target.value, 'all')
              }
            >
              <option value="all">Any price</option>
              <option value="under500">Under $500</option>
              <option value="500-1500">$500 – $1,500</option>
              <option value="1500-3000">$1,500 – $3,000</option>
              <option value="over3000">$3,000+</option>
            </select>
          </div>

          <div className="filter-field">
            <label>Sort</label>
            <select
              value={sortFromUrl}
              onChange={(e) =>
                setFilter('sort', e.target.value, 'date_asc')
              }
            >
              <option value="date_asc">Event Date (Soonest)</option>
              <option value="date_desc">Event Date (Latest)</option>
              <option value="price_asc">Price (Low to High)</option>
              <option value="price_desc">Price (High to Low)</option>
              <option value="popularity">Popularity</option>
              <option value="recent">Recently Added</option>
            </select>
          </div>

          {hasFilters && (
            <button
              type="button"
              className="btn-outline clear-filters-btn"
              onClick={clearFilters}
            >
              Clear filters
            </button>
          )}
        </div>
      )}

      {loading ? (
        <BrandedLoader
          text={
            viewFromUrl === 'artists'
              ? t('loadingArtists')
              : 'Loading events...'
          }
        />
      ) : viewFromUrl === 'artists' ? (
        artists.length === 0 ? (
          <div className="empty-box">
            <p>No artists found. Try adjusting your search or filters.</p>
            <button className="btn" onClick={clearFilters}>
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid">
            {artists.map((artist) => (
              <ArtistCard key={artist._id} artist={artist} />
            ))}
          </div>
        )
      ) : events.length === 0 ? (
        <div className="empty-box">
          <p>
            <strong>No events found</strong>
          </p>
          <p>
            Try a different search term, category, city, date or price range.
          </p>
          <button className="btn" onClick={clearFilters}>
            Clear filters
          </button>
        </div>
      ) : (
        <>
          <div className="events-result-meta">
            {events.length} {events.length === 1 ? 'event' : 'events'} found
          </div>
          <div className="grid">
            {events.map((ev) => (
              <EventCard key={ev._id} event={ev} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}