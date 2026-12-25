import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../services/api';
import ArtistCard from '../components/ArtistCard';

export default function Events() {
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryFromUrl = searchParams.get('category') || '';

  const [artists, setArtists] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/categories')
      .then((res) => setCategories(res.data))
      .catch((err) => console.error(err));
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (categoryFromUrl) params.append('category', categoryFromUrl);
    if (search.trim()) params.append('search', search.trim());

    api
      .get(`/artists?${params.toString()}`)
      .then((res) => setArtists(res.data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [categoryFromUrl, search]);

  const handleCategoryClick = (slug) => {
    if (slug) {
      setSearchParams({ category: slug });
    } else {
      setSearchParams({});
    }
  };

  return (
    <div className="container">
      <h1 className="page-title">Browse Artists & Shows</h1>

      <div style={{ marginBottom: '20px', maxWidth: '420px' }}>
        <input
          type="text"
          placeholder="Search artists..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: '100%' }}
        />
      </div>

      <div className="category-bar">
        <button
          className={`cat-btn ${categoryFromUrl === '' ? 'active' : ''}`}
          onClick={() => handleCategoryClick('')}
        >
          All Events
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

      {loading ? (
        <p style={{ color: '#94a3b8' }}>Loading artists...</p>
      ) : artists.length === 0 ? (
        <p style={{ color: '#94a3b8' }}>
          No artists found. Try another category or search.
        </p>
      ) : (
        <div className="grid">
          {artists.map((artist) => (
            <ArtistCard key={artist._id} artist={artist} />
          ))}
        </div>
      )}
    </div>
  );
}