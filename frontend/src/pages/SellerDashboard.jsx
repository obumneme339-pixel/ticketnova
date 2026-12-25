import { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function SellerDashboard() {
  const { user } = useAuth();
  const [artists, setArtists] = useState([]);
  const [categories, setCategories] = useState([]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const [form, setForm] = useState({
    title: '',
    artist: '',
    category: '',
    date: '',
    venueName: '',
    city: '',
    address: '',
    imageUrl: '',
    prices: { standard: 500, premium: 1000, vip: 3200 },
    qty: { standard: 100, premium: 50, vip: 20 },
  });

  useEffect(() => {
    Promise.all([api.get('/artists'), api.get('/categories')])
      .then(([a, c]) => {
        setArtists(a.data);
        setCategories(c.data);
      })
      .catch(() => {});
  }, []);

  if (!user || (user.role !== 'seller' && user.role !== 'admin')) {
    return (
      <div className="container">
        <h1 className="page-title">Seller Dashboard</h1>
        <p style={{ color: '#f87171' }}>
          Please sign in with a seller account to list events.
        </p>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const tickets = [
        {
          tier: 'standard',
          price: Number(form.prices.standard),
          quantity: Number(form.qty.standard),
          description: 'Standard seating with full event access.',
        },
        {
          tier: 'premium',
          price: Number(form.prices.premium),
          quantity: Number(form.qty.premium),
          description: 'Premium closer seating and faster entry.',
        },
        {
          tier: 'vip',
          price: Number(form.prices.vip),
          quantity: Number(form.qty.vip),
          description: 'VIP front section, priority entry, and lounge access.',
        },
      ];

      await api.post('/events', {
        title: form.title,
        artist: form.artist,
        category: form.category,
        date: form.date,
        venue: {
          name: form.venueName,
          city: form.city,
          address: form.address,
        },
        imageUrl: form.imageUrl,
        status: 'upcoming',
        featured: false,
        tickets,
      });

      setMsg('Event listed successfully!');
      setForm({
        ...form,
        title: '',
        date: '',
        venueName: '',
        city: '',
        address: '',
        imageUrl: '',
      });
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not list event');
    }
  };

  return (
    <div className="container">
      <h1 className="page-title">Seller Event Listing</h1>

      {err && <p style={{ color: '#f87171', marginBottom: '10px' }}>{err}</p>}
      {msg && <p style={{ color: '#4ade80', marginBottom: '10px' }}>{msg}</p>}

      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '12px', maxWidth: '600px' }}>
        <input
          placeholder="Event title"
          required
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />

        <select
          required
          value={form.artist}
          onChange={(e) => setForm({ ...form, artist: e.target.value })}
        >
          <option value="">Select Artist</option>
          {artists.map((a) => (
            <option key={a._id} value={a._id}>{a.name}</option>
          ))}
        </select>

        <select
          required
          value={form.category}
          onChange={(e) => setForm({ ...form, category: e.target.value })}
        >
          <option value="">Select Category</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>{c.name}</option>
          ))}
        </select>

        <input
          type="datetime-local"
          required
          value={form.date}
          onChange={(e) => setForm({ ...form, date: e.target.value })}
        />
        <input
          placeholder="Venue name"
          required
          value={form.venueName}
          onChange={(e) => setForm({ ...form, venueName: e.target.value })}
        />
        <input
          placeholder="City"
          required
          value={form.city}
          onChange={(e) => setForm({ ...form, city: e.target.value })}
        />
        <input
          placeholder="Address"
          value={form.address}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
        />
        <input
          placeholder="Event photograph URL"
          value={form.imageUrl}
          onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
        />

        <h4>Ticket Tiers</h4>
        {['standard', 'premium', 'vip'].map((tier) => (
          <div key={tier} style={{ display: 'flex', gap: '10px' }}>
            <input
              type="number"
              placeholder={`${tier} price`}
              value={form.prices[tier]}
              onChange={(e) =>
                setForm({ ...form, prices: { ...form.prices, [tier]: e.target.value } })
              }
            />
            <input
              type="number"
              placeholder={`${tier} quantity`}
              value={form.qty[tier]}
              onChange={(e) =>
                setForm({ ...form, qty: { ...form.qty, [tier]: e.target.value } })
              }
            />
          </div>
        ))}

        <button className="btn" type="submit">List Event</button>
      </form>
    </div>
  );
}