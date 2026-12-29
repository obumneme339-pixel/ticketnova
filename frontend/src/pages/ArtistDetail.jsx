import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../services/api';
import ArtistCard from '../components/ArtistCard';
import BrandedLoader from '../components/BrandedLoader';
import { useLanguage } from '../context/LanguageContext';

export default function Events() {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryFromUrl = searchParams.get('category') || '';

  const [artists, setArtists] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/categories')
      .then((res) => setCategories(res.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (categoryFromUrl) params.append('category', categoryFromUrl);
    if (search.trim()) params.append('search', search.trim());

    api
      .get(`/artists?${params.toString()}`)
      .then((res) => setArtists(res.data || []))
      .catch(() => {})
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
      <h1 className="page-title">{t('browseArtists')}</h1>

      {/* Search */}
      <div style={{ marginBottom: '18px', maxWidth: '420px' }}>
        <input
          type="text"
          placeholder={t('searchArtists')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: '100%' }}
        />
      </div>

      {/* Category Filters */}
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

      {/* Grid */}
      {loading ? (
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
    </div>
  );
}