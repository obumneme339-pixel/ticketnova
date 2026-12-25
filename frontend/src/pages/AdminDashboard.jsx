import { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

function toLocalInput(dateStr) {
  const d = new Date(dateStr);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState('stats');

  const [stats, setStats] = useState(null);
  const [artists, setArtists] = useState([]);
  const [categories, setCategories] = useState([]);
  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [users, setUsers] = useState([]);
  const [sellers, setSellers] = useState([]);
  const [pool, setPool] = useState([]);

  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const [artistForm, setArtistForm] = useState({
    name: '',
    category: '',
    bio: '',
    imageUrl: '',
  });

  const [eventForm, setEventForm] = useState({
    title: '',
    artist: '',
    category: '',
    date: '',
    venueName: '',
    city: '',
    address: '',
    imageUrl: '',
    featured: false,
    prices: { standard: 500, premium: 1000, vip: 3200, meet_greet: 6200 },
    qty: { standard: 100, premium: 50, vip: 20, meet_greet: 10 },
  });

  const [poolForm, setPoolForm] = useState({
    artist: '',
    date: '',
    title: '',
    venueName: '',
    city: '',
    address: '',
    imageUrl: '',
  });

  const [editingEventId, setEditingEventId] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [editTickets, setEditTickets] = useState([]);

  const loadAll = async () => {
    try {
      const [s, a, c, e, b, u, se, p] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/artists'),
        api.get('/categories'),
        api.get('/events'),
        api.get('/admin/bookings'),
        api.get('/admin/users'),
        api.get('/admin/sellers'),
        api.get('/admin/pool'),
      ]);
      setStats(s.data);
      setArtists(a.data);
      setCategories(c.data);
      setEvents(e.data);
      setBookings(b.data);
      setUsers(u.data);
      setSellers(se.data);
      setPool(p.data);
    } catch (error) {
      setErr(error.response?.data?.message || 'Failed to load admin data');
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') loadAll();
  }, [user]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="container">
        <h1 className="page-title">Admin Dashboard</h1>
        <p style={{ color: '#f87171' }}>
          Admin access only. Please sign in as admin.
        </p>
      </div>
    );
  }

  const handleAddArtist = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await api.post('/artists', artistForm);
      setMsg('Artist added successfully');
      setArtistForm({ name: '', category: '', bio: '', imageUrl: '' });
      loadAll();
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not add artist');
    }
  };

  const handleDeleteArtist = async (id) => {
    try {
      await api.delete(`/artists/${id}`);
      loadAll();
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not delete artist');
    }
  };

  const handleAddEvent = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const tickets = [
        {
          tier: 'standard',
          price: Number(eventForm.prices.standard),
          quantity: Number(eventForm.qty.standard),
          description: 'Standard seating with full event access.',
        },
        {
          tier: 'premium',
          price: Number(eventForm.prices.premium),
          quantity: Number(eventForm.qty.premium),
          description: 'Premium closer seating and faster entry.',
        },
        {
          tier: 'vip',
          price: Number(eventForm.prices.vip),
          quantity: Number(eventForm.qty.vip),
          description: 'VIP front section, priority entry, and lounge access.',
        },
        {
          tier: 'meet_greet',
          price: Number(eventForm.prices.meet_greet),
          quantity: Number(eventForm.qty.meet_greet),
          description: 'Official Meet & Greet package with photo opportunity.',
          isAuthorized: true,
        },
      ];

      await api.post('/events', {
        title: eventForm.title,
        artist: eventForm.artist,
        category: eventForm.category,
        date: eventForm.date,
        venue: {
          name: eventForm.venueName,
          city: eventForm.city,
          address: eventForm.address,
        },
        imageUrl: eventForm.imageUrl,
        featured: eventForm.featured,
        status: 'upcoming',
        tickets,
      });

      setMsg('Event created successfully');
      setEventForm({
        ...eventForm,
        title: '',
        date: '',
        venueName: '',
        city: '',
        address: '',
        imageUrl: '',
        featured: false,
      });
      loadAll();
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not create event');
    }
  };

  const handleDeleteEvent = async (id) => {
    try {
      await api.delete(`/events/${id}`);
      loadAll();
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not delete event');
    }
  };

  const handleStartEdit = async (id) => {
    setErr('');
    setMsg('');
    try {
      const res = await api.get(`/events/${id}`);
      const ev = res.data.event;
      const tickets = res.data.tickets || [];

      setEditingEventId(id);
      setEditForm({
        title: ev.title || '',
        artist: ev.artist?._id || '',
        category: ev.category?._id || '',
        date: toLocalInput(ev.date),
        venueName: ev.venue?.name || '',
        city: ev.venue?.city || '',
        address: ev.venue?.address || '',
        imageUrl: ev.imageUrl || '',
        featured: !!ev.featured,
      });
      setEditTickets(tickets.map((t) => ({ ...t })));
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not load event');
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await api.put(`/events/${editingEventId}`, {
        title: editForm.title,
        artist: editForm.artist,
        category: editForm.category,
        date: editForm.date,
        venue: {
          name: editForm.venueName,
          city: editForm.city,
          address: editForm.address,
        },
        imageUrl: editForm.imageUrl,
        featured: editForm.featured,
      });

      for (const t of editTickets) {
        await api.put(`/tickets/${t._id}`, {
          tier: t.tier,
          price: Number(t.price),
          quantity: Number(t.quantity),
          description: t.description,
          isAuthorized: t.isAuthorized !== false,
        });
      }

      setMsg('Event updated successfully');
      setEditingEventId(null);
      setEditForm(null);
      setEditTickets([]);
      loadAll();
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not update event');
    }
  };

  const handleConfirmBooking = async (id) => {
    setErr('');
    setMsg('');
    try {
      await api.put(`/admin/bookings/${id}/confirm`);
      setMsg('Booking confirmed and payment verified!');
      loadAll();
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not confirm booking');
    }
  };

  const handleRoleChange = async (id, role) => {
    try {
      await api.put(`/admin/users/${id}/role`, { role });
      loadAll();
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not update role');
    }
  };

  const handleApproveSeller = async (id) => {
    try {
      await api.put(`/admin/sellers/${id}/approve`);
      loadAll();
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not approve seller');
    }
  };

  // ============ POOL HANDLERS ============
  const handleAddPoolDate = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await api.post('/admin/pool', poolForm);
      setMsg('Tour date added to pool! Run replenish to promote if needed.');
      setPoolForm({
        artist: '',
        date: '',
        title: '',
        venueName: '',
        city: '',
        address: '',
        imageUrl: '',
      });
      loadAll();
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not add pool date');
    }
  };

  const handleDeletePoolDate = async (id) => {
    try {
      await api.delete(`/admin/pool/${id}`);
      loadAll();
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not delete pool date');
    }
  };

  const handleRunReplenish = async () => {
    setErr('');
    setMsg('');
    try {
      const res = await api.post('/admin/replenish');
      setMsg(res.data.message || 'Replenish complete');
      loadAll();
    } catch (error) {
      setErr(error.response?.data?.message || 'Replenish failed');
    }
  };

  return (
    <div className="container">
      <h1 className="page-title">TicketNova Admin Dashboard</h1>

      {err && <p style={{ color: '#f87171', marginBottom: '10px' }}>{err}</p>}
      {msg && <p style={{ color: '#4ade80', marginBottom: '10px' }}>{msg}</p>}

      <div className="category-bar">
        {['stats', 'artists', 'events', 'pool', 'bookings', 'users', 'sellers'].map(
          (t) => (
            <button
              key={t}
              className={`cat-btn ${tab === t ? 'active' : ''}`}
              onClick={() => setTab(t)}
            >
              {t.toUpperCase()}
            </button>
          )
        )}
      </div>

      {tab === 'stats' && stats && (
        <div className="admin-stats">
          <div className="stat-card">
            <h3>Users</h3>
            <strong>{stats.users}</strong>
          </div>
          <div className="stat-card">
            <h3>Events</h3>
            <strong>{stats.events}</strong>
          </div>
          <div className="stat-card">
            <h3>Artists</h3>
            <strong>{stats.artists}</strong>
          </div>
          <div className="stat-card">
            <h3>Bookings</h3>
            <strong>{stats.bookings}</strong>
          </div>
          <div className="stat-card">
            <h3>Sellers</h3>
            <strong>{stats.sellers}</strong>
          </div>
        </div>
      )}

      {tab === 'artists' && (
        <div>
          <form
            onSubmit={handleAddArtist}
            style={{
              marginBottom: '24px',
              display: 'grid',
              gap: '10px',
              maxWidth: '500px',
            }}
          >
            <h3>Add New Artist</h3>
            <input
              placeholder="Artist name"
              required
              value={artistForm.name}
              onChange={(e) =>
                setArtistForm({ ...artistForm, name: e.target.value })
              }
            />
            <select
              required
              value={artistForm.category}
              onChange={(e) =>
                setArtistForm({ ...artistForm, category: e.target.value })
              }
            >
              <option value="">Select Category</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              placeholder="Image URL (or /matt-rife.jpg)"
              value={artistForm.imageUrl}
              onChange={(e) =>
                setArtistForm({ ...artistForm, imageUrl: e.target.value })
              }
            />
            <textarea
              placeholder="Short bio"
              value={artistForm.bio}
              onChange={(e) =>
                setArtistForm({ ...artistForm, bio: e.target.value })
              }
            />
            <button className="btn" type="submit">
              Add Artist
            </button>
          </form>

          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Category</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {artists.map((a) => (
                <tr key={a._id}>
                  <td>{a.name}</td>
                  <td>{a.category?.name}</td>
                  <td>
                    <button
                      className="btn-outline"
                      onClick={() => handleDeleteArtist(a._id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'events' && (
        <div>
          {!editingEventId && (
            <form
              onSubmit={handleAddEvent}
              style={{
                marginBottom: '26px',
                display: 'grid',
                gap: '10px',
                maxWidth: '600px',
              }}
            >
              <h3>Create New Event</h3>
              <input
                placeholder="Event title"
                required
                value={eventForm.title}
                onChange={(e) =>
                  setEventForm({ ...eventForm, title: e.target.value })
                }
              />
              <select
                required
                value={eventForm.artist}
                onChange={(e) =>
                  setEventForm({ ...eventForm, artist: e.target.value })
                }
              >
                <option value="">Select Artist</option>
                {artists.map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.name}
                  </option>
                ))}
              </select>
              <select
                required
                value={eventForm.category}
                onChange={(e) =>
                  setEventForm({ ...eventForm, category: e.target.value })
                }
              >
                <option value="">Select Category</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                type="datetime-local"
                required
                value={eventForm.date}
                onChange={(e) =>
                  setEventForm({ ...eventForm, date: e.target.value })
                }
              />
              <input
                placeholder="Venue name"
                required
                value={eventForm.venueName}
                onChange={(e) =>
                  setEventForm({ ...eventForm, venueName: e.target.value })
                }
              />
              <input
                placeholder="City"
                required
                value={eventForm.city}
                onChange={(e) =>
                  setEventForm({ ...eventForm, city: e.target.value })
                }
              />
              <input
                placeholder="Address"
                value={eventForm.address}
                onChange={(e) =>
                  setEventForm({ ...eventForm, address: e.target.value })
                }
              />
              <input
                placeholder="Image URL"
                value={eventForm.imageUrl}
                onChange={(e) =>
                  setEventForm({ ...eventForm, imageUrl: e.target.value })
                }
              />

              <label
                style={{ display: 'flex', gap: '8px', alignItems: 'center' }}
              >
                <input
                  type="checkbox"
                  checked={eventForm.featured}
                  onChange={(e) =>
                    setEventForm({ ...eventForm, featured: e.target.checked })
                  }
                />
                Featured on Home
              </label>

              <h4>Ticket Prices & Quantities</h4>
              {['standard', 'premium', 'vip', 'meet_greet'].map((tier) => (
                <div key={tier} style={{ display: 'flex', gap: '10px' }}>
                  <input
                    type="number"
                    placeholder={`${tier} price`}
                    value={eventForm.prices[tier]}
                    onChange={(e) =>
                      setEventForm({
                        ...eventForm,
                        prices: { ...eventForm.prices, [tier]: e.target.value },
                      })
                    }
                  />
                  <input
                    type="number"
                    placeholder={`${tier} quantity`}
                    value={eventForm.qty[tier]}
                    onChange={(e) =>
                      setEventForm({
                        ...eventForm,
                        qty: { ...eventForm.qty, [tier]: e.target.value },
                      })
                    }
                  />
                </div>
              ))}

              <button className="btn" type="submit">
                Create Event
              </button>
            </form>
          )}

          {editingEventId && editForm && (
            <form
              onSubmit={handleSaveEdit}
              style={{
                marginBottom: '26px',
                display: 'grid',
                gap: '10px',
                maxWidth: '600px',
              }}
            >
              <h3>Edit Event</h3>
              <input
                placeholder="Event title"
                required
                value={editForm.title}
                onChange={(e) =>
                  setEditForm({ ...editForm, title: e.target.value })
                }
              />
              <select
                required
                value={editForm.artist}
                onChange={(e) =>
                  setEditForm({ ...editForm, artist: e.target.value })
                }
              >
                <option value="">Select Artist</option>
                {artists.map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.name}
                  </option>
                ))}
              </select>
              <select
                required
                value={editForm.category}
                onChange={(e) =>
                  setEditForm({ ...editForm, category: e.target.value })
                }
              >
                <option value="">Select Category</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                type="datetime-local"
                required
                value={editForm.date}
                onChange={(e) =>
                  setEditForm({ ...editForm, date: e.target.value })
                }
              />
              <input
                placeholder="Venue name"
                required
                value={editForm.venueName}
                onChange={(e) =>
                  setEditForm({ ...editForm, venueName: e.target.value })
                }
              />
              <input
                placeholder="City"
                required
                value={editForm.city}
                onChange={(e) =>
                  setEditForm({ ...editForm, city: e.target.value })
                }
              />
              <input
                placeholder="Address"
                value={editForm.address}
                onChange={(e) =>
                  setEditForm({ ...editForm, address: e.target.value })
                }
              />
              <input
                placeholder="Image URL"
                value={editForm.imageUrl}
                onChange={(e) =>
                  setEditForm({ ...editForm, imageUrl: e.target.value })
                }
              />
              <label
                style={{ display: 'flex', gap: '8px', alignItems: 'center' }}
              >
                <input
                  type="checkbox"
                  checked={editForm.featured}
                  onChange={(e) =>
                    setEditForm({ ...editForm, featured: e.target.checked })
                  }
                />
                Featured on Home
              </label>

              <h4>Tickets</h4>
              {editTickets.map((t, idx) => (
                <div
                  key={t._id}
                  style={{
                    display: 'flex',
                    gap: '10px',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                  }}
                >
                  <span style={{ minWidth: '90px', fontSize: '13px' }}>
                    {t.tier}
                  </span>
                  <input
                    type="number"
                    placeholder="Price"
                    value={t.price}
                    onChange={(e) => {
                      const copy = [...editTickets];
                      copy[idx].price = e.target.value;
                      setEditTickets(copy);
                    }}
                  />
                  <input
                    type="number"
                    placeholder="Quantity"
                    value={t.quantity}
                    onChange={(e) => {
                      const copy = [...editTickets];
                      copy[idx].quantity = e.target.value;
                      setEditTickets(copy);
                    }}
                  />
                </div>
              ))}

              <div style={{ display: 'flex', gap: '10px' }}>
                <button className="btn" type="submit">
                  Save Changes
                </button>
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => {
                    setEditingEventId(null);
                    setEditForm(null);
                    setEditTickets([]);
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <table className="admin-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Artist</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {events.map((ev) => (
                <tr key={ev._id}>
                  <td>{ev.title}</td>
                  <td>{ev.artist?.name}</td>
                  <td>{new Date(ev.date).toLocaleDateString()}</td>
                  <td style={{ display: 'flex', gap: '8px' }}>
                    <button
                      className="btn"
                      style={{ padding: '6px 12px', fontSize: '12px' }}
                      onClick={() => handleStartEdit(ev._id)}
                    >
                      Edit
                    </button>
                    <button
                      className="btn-outline"
                      onClick={() => handleDeleteEvent(ev._id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ================= POOL TAB ================= */}
      {tab === 'pool' && (
        <div>
          <div style={{ marginBottom: '20px' }}>
            <button className="btn" onClick={handleRunReplenish}>
              🔄 Run Auto-Replenish Now (keep 5 upcoming per artist)
            </button>
          </div>

          <form
            onSubmit={handleAddPoolDate}
            style={{
              marginBottom: '26px',
              display: 'grid',
              gap: '10px',
              maxWidth: '600px',
            }}
          >
            <h3>Add Future Tour Date to Pool</h3>
            <select
              required
              value={poolForm.artist}
              onChange={(e) =>
                setPoolForm({ ...poolForm, artist: e.target.value })
              }
            >
              <option value="">Select Artist</option>
              {artists.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.name}
                </option>
              ))}
            </select>
            <input
              placeholder="Event title (e.g. Matt Rife: Stay Golden World Tour)"
              required
              value={poolForm.title}
              onChange={(e) =>
                setPoolForm({ ...poolForm, title: e.target.value })
              }
            />
            <input
              type="datetime-local"
              required
              value={poolForm.date}
              onChange={(e) =>
                setPoolForm({ ...poolForm, date: e.target.value })
              }
            />
            <input
              placeholder="Venue name"
              required
              value={poolForm.venueName}
              onChange={(e) =>
                setPoolForm({ ...poolForm, venueName: e.target.value })
              }
            />
            <input
              placeholder="City"
              required
              value={poolForm.city}
              onChange={(e) =>
                setPoolForm({ ...poolForm, city: e.target.value })
              }
            />
            <input
              placeholder="Address"
              value={poolForm.address}
              onChange={(e) =>
                setPoolForm({ ...poolForm, address: e.target.value })
              }
            />
            <input
              placeholder="Image URL (optional)"
              value={poolForm.imageUrl}
              onChange={(e) =>
                setPoolForm({ ...poolForm, imageUrl: e.target.value })
              }
            />
            <button className="btn" type="submit">
              Add Date to Pool
            </button>
          </form>

          <table className="admin-table">
            <thead>
              <tr>
                <th>Artist</th>
                <th>Date</th>
                <th>Title</th>
                <th>Venue</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pool.map((p) => (
                <tr key={p._id}>
                  <td>{p.artist?.name}</td>
                  <td>{new Date(p.date).toLocaleDateString()}</td>
                  <td>{p.title}</td>
                  <td>
                    {p.venueName}, {p.city}
                  </td>
                  <td>{p.promoted ? 'Promoted' : 'Waiting'}</td>
                  <td>
                    {!p.promoted && (
                      <button
                        className="btn-outline"
                        onClick={() => handleDeletePoolDate(p._id)}
                      >
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'bookings' && (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Event</th>
              <th>Items</th>
              <th>Total</th>
              <th>Status</th>
              <th>Verified</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((b) => (
              <tr key={b._id}>
                <td>
                  {b.user?.name}
                  <br />
                  <span style={{ color: '#94a3b8', fontSize: '12px' }}>
                    {b.user?.email}
                  </span>
                </td>
                <td>{b.event?.title}</td>
                <td>
                  {b.items?.map((it, idx) => (
                    <div key={idx} style={{ fontSize: '12px' }}>
                      {it.quantity}× {it.tier} (${it.price})
                    </div>
                  ))}
                </td>
                <td>${b.totalAmount}</td>
                <td>{b.status}</td>
                <td>{b.paymentVerified ? 'Yes' : 'No'}</td>
                <td>
                  {b.status === 'pending' && (
                    <button
                      className="btn"
                      style={{ padding: '6px 12px', fontSize: '12px' }}
                      onClick={() => handleConfirmBooking(b._id)}
                    >
                      Approve & Confirm
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {tab === 'users' && (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>
                  <select
                    value={u.role}
                    onChange={(e) => handleRoleChange(u._id, e.target.value)}
                  >
                    <option value="customer">customer</option>
                    <option value="seller">seller</option>
                    <option value="admin">admin</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {tab === 'sellers' && (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Business</th>
              <th>User</th>
              <th>Approved</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {sellers.map((s) => (
              <tr key={s._id}>
                <td>{s.businessName}</td>
                <td>
                  {s.user?.name} ({s.user?.email})
                </td>
                <td>{s.approved ? 'Yes' : 'No'}</td>
                <td>
                  {!s.approved && (
                    <button
                      className="btn-outline"
                      onClick={() => handleApproveSeller(s._id)}
                    >
                      Approve
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}