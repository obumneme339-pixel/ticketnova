import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import ArtistCard from '../components/ArtistCard';
import BrandedLoader from '../components/BrandedLoader';
import { useLanguage } from '../context/LanguageContext';

export default function Home() {
  const { t } = useLanguage();

  const [artists, setArtists] = useState([]);
  const [featuredArtists, setFeaturedArtists] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [featuredLoading, setFeaturedLoading] = useState(true);

  useEffect(() => {
    api
      .get('/categories')
      .then((res) => setCategories(res.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setFeaturedLoading(true);
    api
      .get('/artists')
      .then((res) => {
        const list = res.data || [];
        setFeaturedArtists(list.filter((a) => a.featured).slice(0, 4));
      })
      .catch(() => {})
      .finally(() => setFeaturedLoading(false));
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (activeCategory) params.append('category', activeCategory);
    if (search.trim()) params.append('search', search.trim());

    api
      .get(`/artists?${params.toString()}`)
      .then((res) => setArtists(res.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [activeCategory, search]);

  const showFeatured = !activeCategory && !search;

  return (
    <div>
      {/* Hero */}
      <section className="hero">
        <div className="hero-content">
          <h1>
            {t('heroTitle1')} <span>{t('heroTitle2')}</span> {t('heroTitle3')}
          </h1>
          <p>{t('heroSub')}</p>

          <div className="hero-search">
            <input
              type="text"
              placeholder={t('searchPlaceholder')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Link to="/events" className="btn">
              {t('browseAll')}
            </Link>
          </div>
        </div>
      </section>

      <div className="container">
        {/* Category Pills */}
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

        {/* Featured Artists */}
        {showFeatured && (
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
        )}

        {/* All / Filtered Artists */}
        <section>
          <h2 className="section-title">
            {activeCategory
              ? categories.find((c) => c.slug === activeCategory)?.name ||
                t('events')
              : search
              ? `${t('events')}: "${search}"`
              : t('upcomingArtists')}
          </h2>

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
        </section>
      </div>
    </div>
  );
}