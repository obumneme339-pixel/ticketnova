import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import ArtistCard from '../components/ArtistCard';

export default function Home() {
  const [artists, setArtists] = useState([]);
  const [featuredArtists, setFeaturedArtists] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/categories')
      .then((res) => setCategories(res.data))
      .catch((err) => console.error(err));
  }, []);

  useEffect(() => {
    api
      .get('/artists')
      .then((res) => {
        const list = res.data || [];
        setFeaturedArtists(list.filter((a) => a.featured).slice(0, 4));
      })
      .catch((err) => console.error(err));
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (activeCategory) params.append('category', activeCategory);
    if (search.trim()) params.append('search', search.trim());

    api
      .get(`/artists?${params.toString()}`)
      .then((res) => setArtists(res.data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [activeCategory, search]);

  return (
    <div>
      <section className="hero">
        <div className="hero-content">
          <h1>
            Find Your Next <span>Unforgettable</span> Live Experience
          </h1>
          <p>
            Concerts, comedy nights, sports, theatre, and festivals — all in one
            place.
          </p>

          <div className="hero-search">
            <input
              type="text"
              placeholder="Search Matt Rife, André Rieu, festivals..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Link to="/events" className="btn">
              Browse All
            </Link>
          </div>
        </div>
      </section>

      <div className="container">
        <div className="category-bar">
          <button
            className={`cat-btn ${activeCategory === '' ? 'active' : ''}`}
            onClick={() => setActiveCategory('')}
          >
            All Events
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

        {!activeCategory && !search && featuredArtists.length > 0 && (
          <section style={{ marginBottom: '44px' }}>
            <h2 className="section-title">Featured Artists</h2>
            <div className="grid">
              {featuredArtists.map((artist) => (
                <ArtistCard key={artist._id} artist={artist} />
              ))}
            </div>
          </section>
        )}

        <section>
          <h2 className="section-title">
            {activeCategory
              ? categories.find((c) => c.slug === activeCategory)?.name ||
                'Artists'
              : search
              ? `Search results for "${search}"`
              : 'Upcoming Artists'}
          </h2>

          {loading ? (
            <p style={{ color: '#94a3b8' }}>Loading artists...</p>
          ) : artists.length === 0 ? (
            <p style={{ color: '#94a3b8' }}>
              No artists found. Try another category or search term.
            </p>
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