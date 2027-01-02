import { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import BrandedLoader from '../components/BrandedLoader';
import { TrendChart } from '../components/admin/Charts';
import AdminLoginGate from '../components/admin/AdminLoginGate';

function toLocalInput(dateStr) {
  const d = new Date(dateStr);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export default function AdminDashboard() {
  const { user, logout, refreshUser } = useAuth();
  const [tab, setTab] = useState('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [overview, setOverview] = useState(null);
  const [range, setRange] = useState('daily');
  const [artists, setArtists] = useState([]);
  const [categories, setCategories] = useState([]);
  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [bookingStatusFilter, setBookingStatusFilter] = useState('all');
  const [bookingSearch, setBookingSearch] = useState('');
  const [customers, setCustomers] = useState([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerStatusFilter, setCustomerStatusFilter] = useState('');
  const [users, setUsers] = useState([]);
  const [sellers, setSellers] = useState([]);
  const [pool, setPool] = useState([]);
  const [settings, setSettings] = useState({
    announcement: '',
    supportEmail: '',
    supportTelegram: '',
    terms: '',
    faq: [],
    emailSubject: '',
    emailBody: '',
  });
  const [activityLogs, setActivityLogs] = useState([]);

  // Modals
  const [selectedCustomerDetails, setSelectedCustomerDetails] = useState(null);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [customerEditForm, setCustomerEditForm] = useState({
    name: '',
    email: '',
    password: '',
  });
  const [deleteCustomerTarget, setDeleteCustomerTarget] = useState(null);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);
  const [tabLoading, setTabLoading] = useState(false);

  // Forms
  const [artistForm, setArtistForm] = useState({
    name: '',
    category: '',
    bio: '',
    imageUrl: '',
  });
  const [categoryForm, setCategoryForm] = useState({ name: '' });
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
    prices: { standard: 500, premium: 1000, vip: 2300, meet_greet: 4600 },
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
  const [profileForm, setProfileForm] = useState({
    name: '',
    email: '',
    currentPassword: '',
    newPassword: '',
  });

  // Super Admin one-time recovery codes
  const [recoveryCodes, setRecoveryCodes] = useState([]);
  const [recoveryCodesMsg, setRecoveryCodesMsg] = useState('');

  const loadOverview = async (selectedRange = range) => {
    try {
      const res = await api.get('/admin/overview', {
        params: { range: selectedRange },
      });
      setOverview(res.data);
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not load overview');
    }
  };

  const loadCustomers = async (
    search = customerSearch,
    status = customerStatusFilter
  ) => {
    setTabLoading(true);
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (status) params.status = status;
      const res = await api.get('/admin/customers', { params });
      setCustomers(res.data || []);
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not load customers');
    } finally {
      setTabLoading(false);
    }
  };

  const loadBookings = async (
    search = bookingSearch,
    status = bookingStatusFilter
  ) => {
    setTabLoading(true);
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (status && status !== 'all') params.status = status;
      const res = await api.get('/admin/bookings', { params });
      setBookings(res.data || []);
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not load bookings');
    } finally {
      setTabLoading(false);
    }
  };

  const loadAll = async () => {
    try {
      setLoading(true);
      const [ov, a, c, e, p, u, se, st, logs] = await Promise.all([
        api.get('/admin/overview', { params: { range } }),
        api.get('/artists'),
        api.get('/categories'),
        api.get('/events'),
        api.get('/admin/pool'),
        api.get('/admin/users'),
        api.get('/admin/sellers'),
        api.get('/admin/settings'),
        api.get('/admin/activity'),
      ]);
      setOverview(ov.data);
      setArtists(a.data || []);
      setCategories(c.data || []);
      setEvents(e.data || []);
      setPool(p.data || []);
      setUsers(u.data || []);
      setSellers(se.data || []);
      setSettings(st.data || {});
      setActivityLogs(logs.data || []);
    } catch (error) {
      setErr(error.response?.data?.message || 'Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  // Refresh role/adminLevel from the database on dashboard load
  useEffect(() => {
    if (refreshUser) refreshUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (user?.role === 'admin') {
      loadAll();
      setProfileForm({
        name: user.name || '',
        email: user.email || '',
        currentPassword: '',
        newPassword: '',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    if (user?.role === 'admin' && tab === 'customers') {
      loadCustomers();
    }
    if (user?.role === 'admin' && tab === 'bookings') {
      loadBookings();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  if (!user || user.role !== 'admin') {
    return <AdminLoginGate />;
  }

  if (loading) {
    return (
      <div className="container" style={{ padding: '60px 20px' }}>
        <BrandedLoader text="Loading Admin Dashboard..." />
      </div>
    );
  }

  const isSuperAdmin =
    !!user &&
    user.role === 'admin' &&
    (!user.adminLevel || user.adminLevel === 'super');

  // ================= HANDLERS =================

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
    if (!window.confirm('Delete this artist?')) return;
    try {
      await api.delete(`/artists/${id}`);
      loadAll();
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not delete artist');
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await api.post('/admin/categories', categoryForm);
      setMsg('Category added');
      setCategoryForm({ name: '' });
      loadAll();
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not add category');
    }
  };

  const handleDeleteCategory = async (id) => {
    if (!window.confirm('Delete this category?')) return;
    try {
      await api.delete(`/admin/categories/${id}`);
      loadAll();
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not delete category');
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
        published: true,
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
    if (!window.confirm('Delete this event and its tickets?')) return;
    try {
      await api.delete(`/events/${id}`);
      loadAll();
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not delete event');
    }
  };

  const handleTogglePublish = async (ev) => {
    try {
      await api.put(`/admin/events/${ev._id}/publish`, {
        published: !(ev.published !== false),
      });
      loadAll();
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not update publish state');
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
      const res = await api.put(`/admin/bookings/${id}/confirm`);
      setMsg(
        res.data?.emailSent
          ? 'Booking confirmed. Confirmation email sent.'
          : 'Booking confirmed and payment verified!'
      );
      loadBookings();
      loadOverview();
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not confirm booking');
    }
  };

  const handleBookingStatusChange = async (id, status) => {
    if (
      !window.confirm(`Change booking status to ${status.toUpperCase()}?`)
    )
      return;
    try {
      await api.put(`/admin/bookings/${id}/status`, { status });
      setMsg(`Booking marked as ${status}`);
      loadBookings();
      loadOverview();
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not update booking');
    }
  };

  const handleApproveRefund = async (id) => {
    if (
      !window.confirm(
        'Approve this refund? Tickets will be released back to inventory.'
      )
    )
      return;
    setErr('');
    setMsg('');
    try {
      await api.put(`/admin/bookings/${id}/refund/approve`);
      setMsg('Refund approved');
      loadBookings();
      loadOverview();
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not approve refund');
    }
  };

  const handleRejectRefund = async (id) => {
    const note = window.prompt(
      'Reason for rejecting this refund request (optional):'
    );
    if (note === null) return;
    setErr('');
    setMsg('');
    try {
      await api.put(`/admin/bookings/${id}/refund/reject`, { note });
      setMsg('Refund request rejected');
      loadBookings();
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not reject refund');
    }
  };

  const handleSendEmail = async (id) => {
    setErr('');
    setMsg('');
    try {
      const res = await api.post(
        `/admin/bookings/${id}/send-confirmation-email`
      );
      setMsg(res.data?.message || 'Confirmation email sent');
    } catch (error) {
      const reason =
        error.response?.data?.message ||
        error.message ||
        'Could not send confirmation email';
      setErr(reason);
    }
  };

  const handleExportBookings = async () => {
    try {
      const res = await api.get('/admin/bookings/export', {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ticketnova-bookings.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (error) {
      setErr('Could not export bookings');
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

  const handleAdminLevelChange = async (id, adminLevel) => {
    try {
      await api.put(`/admin/users/${id}/admin-level`, { adminLevel });
      loadAll();
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not update admin level');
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

  const handleAddPoolDate = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await api.post('/admin/pool', poolForm);
      setMsg('Tour date added to pool!');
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

  // Customer handlers

  const handleViewCustomer = async (id) => {
    try {
      const res = await api.get(`/admin/customers/${id}`);
      setSelectedCustomerDetails(res.data);
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not load customer');
    }
  };

  const handleOpenEditCustomer = (customer) => {
    setEditingCustomer(customer);
    setCustomerEditForm({
      name: customer.name || '',
      email: customer.email || '',
      password: '',
    });
  };

  const handleSaveCustomerEdit = async (e) => {
    e.preventDefault();
    if (!editingCustomer) return;
    setErr('');
    setMsg('');
    try {
      const payload = {
        name: customerEditForm.name,
        email: customerEditForm.email,
      };
      if (customerEditForm.password.trim()) {
        payload.password = customerEditForm.password;
      }
      await api.put(`/admin/customers/${editingCustomer._id}`, payload);
      setMsg('Customer updated successfully');
      setEditingCustomer(null);
      loadCustomers();
      loadAll();
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not update customer');
    }
  };

  const handleToggleCustomerStatus = async (customer) => {
    const next =
      customer.accountStatus === 'suspended' ? 'active' : 'suspended';
    if (
      !window.confirm(`Set ${customer.email} status to ${next.toUpperCase()}?`)
    )
      return;
    try {
      await api.put(`/admin/customers/${customer._id}/status`, {
        accountStatus: next,
      });
      setMsg(`Customer ${next}`);
      loadCustomers();
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not update status');
    }
  };

  const handleConfirmDeleteCustomer = async () => {
    if (!deleteCustomerTarget) return;
    setErr('');
    setMsg('');
    try {
      await api.delete(`/admin/customers/${deleteCustomerTarget._id}`);
      setMsg('Customer account deleted');
      setDeleteCustomerTarget(null);
      loadCustomers();
      loadAll();
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not delete customer');
    }
  };

  // Settings save
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const res = await api.put('/admin/settings', settings);
      setSettings(res.data);
      setMsg('Settings saved successfully');
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not save settings');
    }
  };

  // Profile save
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const res = await api.put('/admin/profile', profileForm);
      setMsg('Profile updated successfully');
      const stored = JSON.parse(localStorage.getItem('tn_user') || '{}');
      localStorage.setItem(
        'tn_user',
        JSON.stringify({
          ...stored,
          name: res.data.user.name,
          email: res.data.user.email,
        })
      );
      setProfileForm((p) => ({
        ...p,
        currentPassword: '',
        newPassword: '',
      }));
      loadAll();
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not update profile');
    }
  };

  // Generate one-time recovery codes (Super Admin only)
  const handleGenerateRecoveryCodes = async () => {
    if (
      !window.confirm(
        'Generate new one-time recovery codes? All previous codes will stop working.'
      )
    )
      return;
    setErr('');
    setMsg('');
    try {
      const res = await api.post('/auth/super-admin/recovery-codes/regenerate');
      setRecoveryCodes(res.data?.codes || []);
      setRecoveryCodesMsg(
        res.data?.message ||
          'Recovery codes generated. Save them now — they will not be shown again.'
      );
    } catch (error) {
      setErr(
        error.response?.data?.message || 'Could not generate recovery codes'
      );
    }
  };

  const navItems = [
    { id: 'overview', label: 'Overview', icon: '📊' },
    { id: 'bookings', label: 'Bookings', icon: '🎟' },
    { id: 'customers', label: 'Customers', icon: '👥' },
    { id: 'events', label: 'Events', icon: '📅' },
    { id: 'artists', label: 'Artists', icon: '🎤' },
    { id: 'categories', label: 'Categories', icon: '🏷' },
    { id: 'pool', label: 'Tour Pool', icon: '🗓' },
    { id: 'users', label: 'Users', icon: '👤' },
    { id: 'sellers', label: 'Sellers', icon: '🏪' },
    { id: 'content', label: 'Content & Support', icon: '📣' },
    { id: 'activity', label: 'Activity Log', icon: '🛡' },
    { id: 'profile', label: 'Admin Profile', icon: '⚙' },
  ];

  const selectTab = (id) => {
    setTab(id);
    setMobileMenuOpen(false);
    setMsg('');
    setErr('');
  };

  const stats = overview?.stats || {};

  return (
    <div className="admin-layout">
      {mobileMenuOpen && (
        <div
          className="admin-mobile-overlay"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <aside
        className={`admin-sidebar ${
          sidebarCollapsed ? 'collapsed' : ''
        } ${mobileMenuOpen ? 'mobile-open' : ''}`}
      >
        <div className="admin-sidebar-head">
          <a
            href="/"
            className="admin-brand"
            title="Back to TicketNova website"
          >
            TICKET<span>NOVA</span>
          </a>
          <button
            type="button"
            className="admin-collapse-btn"
            onClick={() => setSidebarCollapsed((v) => !v)}
            title="Collapse sidebar"
          >
            {sidebarCollapsed ? '»' : '«'}
          </button>
        </div>

        <nav className="admin-nav">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`admin-nav-item ${tab === item.id ? 'active' : ''}`}
              onClick={() => selectTab(item.id)}
            >
              <span className="admin-nav-icon">{item.icon}</span>
              {!sidebarCollapsed && (
                <span className="admin-nav-label">{item.label}</span>
              )}
            </button>
          ))}
        </nav>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <button
            type="button"
            className="admin-mobile-menu-btn"
            onClick={() => setMobileMenuOpen((v) => !v)}
          >
            ☰
          </button>

          <div className="admin-topbar-search">
            <input
              type="text"
              placeholder="Search bookings, customers, events..."
              value={globalSearch}
              onChange={(e) => {
                setGlobalSearch(e.target.value);
                if (tab === 'bookings') setBookingSearch(e.target.value);
                if (tab === 'customers') setCustomerSearch(e.target.value);
              }}
            />
          </div>

          <div className="admin-topbar-right">
            <div className="admin-profile-wrap">
              <button
                type="button"
                className="admin-profile-btn"
                onClick={() => setProfileMenuOpen((v) => !v)}
              >
                <span className="admin-avatar">
                  {(user.name || 'A').charAt(0).toUpperCase()}
                </span>
                <span className="admin-profile-name">{user.name}</span>
                <span className="admin-caret">▾</span>
              </button>

              {profileMenuOpen && (
                <div
                  className="admin-profile-menu"
                  onMouseLeave={() => setProfileMenuOpen(false)}
                >
                  <div className="admin-profile-email">{user.email}</div>
                  <button
                    type="button"
                    onClick={() => {
                      selectTab('profile');
                      setProfileMenuOpen(false);
                    }}
                  >
                    Admin Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      selectTab('activity');
                      setProfileMenuOpen(false);
                    }}
                  >
                    Activity Log
                  </button>
                  <button
                    type="button"
                    className="danger"
                    onClick={logout}
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="admin-content">
          {err && <div className="checkout-error-box">{err}</div>}
          {msg && <div className="admin-success-box">{msg}</div>}

          {/* ================= OVERVIEW ================= */}
          {tab === 'overview' && (
            <div>
              <div className="admin-page-head">
                <h1>Dashboard Overview</h1>
                <div className="admin-range-tabs">
                  {['daily', 'weekly', 'monthly'].map((r) => (
                    <button
                      key={r}
                      type="button"
                      className={`cat-btn ${range === r ? 'active' : ''}`}
                      onClick={() => {
                        setRange(r);
                        loadOverview(r);
                      }}
                    >
                      {r.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="admin-stats-grid">
                <div className="admin-stat-card highlight">
                  <span className="stat-label">Total Revenue</span>
                  <strong>
                    ${Number(stats.totalRevenue || 0).toLocaleString()}
                  </strong>
                  <span className="stat-sub">Confirmed bookings</span>
                </div>

                <div className="admin-stat-card">
                  <span className="stat-label">Total Bookings</span>
                  <strong>{stats.bookings ?? 0}</strong>
                  <span className="stat-sub">
                    {stats.pendingBookings ?? 0} pending •{' '}
                    {stats.confirmedBookings ?? 0} confirmed
                  </span>
                </div>

                <div className="admin-stat-card">
                  <span className="stat-label">Customers</span>
                  <strong>{stats.users ?? 0}</strong>
                  <span className="stat-sub">Registered accounts</span>
                </div>

                <div className="admin-stat-card">
                  <span className="stat-label">Events</span>
                  <strong>{stats.events ?? 0}</strong>
                  <span className="stat-sub">{stats.artists ?? 0} artists</span>
                </div>

                <div className="admin-stat-card">
                  <span className="stat-label">Available Tickets</span>
                  <strong>{stats.availableTickets ?? 0}</strong>
                  <span className="stat-sub">Across all events</span>
                </div>

                <div className="admin-stat-card">
                  <span className="stat-label">Cancelled</span>
                  <strong>{stats.cancelledBookings ?? 0}</strong>
                  <span className="stat-sub">Cancelled bookings</span>
                </div>
              </div>

              <div className="admin-overview-grid">
                <div className="admin-panel">
                  <h3>Revenue &amp; Booking Trends</h3>
                  <TrendChart data={overview?.trend || []} />
                </div>
                <div className="admin-panel">
                  <h3>Recent Activity</h3>
                  {(overview?.recentActivity || []).length === 0 ? (
                    <p className="muted-text">No activity yet.</p>
                  ) : (
                    <ul className="admin-activity-list">
                      {overview.recentActivity.map((a) => (
                        <li key={a._id}>
                          <strong>{a.action}</strong>
                          <span>{a.details}</span>
                          <small>
                            {new Date(a.createdAt).toLocaleString()}
                          </small>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className="admin-overview-grid">
                <div className="admin-panel">
                  <h3>Recent Bookings</h3>
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Customer</th>
                        <th>Event</th>
                        <th>Total</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(overview?.recentBookings || []).map((b) => (
                        <tr key={b._id}>
                          <td>{b.user?.name || '—'}</td>
                          <td>{b.event?.title || '—'}</td>
                          <td>
                            ${Number(b.totalAmount || 0).toLocaleString()}
                          </td>
                          <td>
                            <span className={`status-badge status-${b.status}`}>
                              {String(b.status || '').toUpperCase()}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="admin-panel">
                  <h3>Recent Customers</h3>
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Joined</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(overview?.recentCustomers || []).map((c) => (
                        <tr key={c._id}>
                          <td>{c.name}</td>
                          <td>{c.email}</td>
                          <td>
                            {new Date(c.createdAt).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= BOOKINGS ================= */}
          {tab === 'bookings' && (
            <div>
              <div className="admin-page-head">
                <h1>Bookings &amp; Orders</h1>
                <button className="btn" onClick={handleExportBookings}>
                  Export CSV
                </button>
              </div>

              <div className="admin-search-row">
                <input
                  placeholder="Search booking ID, customer name, email..."
                  value={bookingSearch}
                  onChange={(e) => setBookingSearch(e.target.value)}
                />
                <select
                  value={bookingStatusFilter}
                  onChange={(e) => setBookingStatusFilter(e.target.value)}
                >
                  <option value="all">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="refunded">Refunded</option>
                </select>
                <button
                  className="btn"
                  type="button"
                  onClick={() => loadBookings()}
                >
                  Filter
                </button>
              </div>

              {tabLoading ? (
                <BrandedLoader text="Loading bookings..." />
              ) : (
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Booking ID</th>
                      <th>Customer</th>
                      <th>Event</th>
                      <th>Total</th>
                      <th>Status</th>
                      <th>Refund</th>
                      <th>Verified</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.length === 0 ? (
                      <tr>
                        <td colSpan="8">No bookings found.</td>
                      </tr>
                    ) : (
                      bookings.map((b) => (
                        <tr key={b._id}>
                          <td>
                            <code>{String(b._id).slice(-8)}</code>
                          </td>
                          <td>
                            {b.user?.name}
                            <br />
                            <small>{b.user?.email}</small>
                          </td>
                          <td>{b.event?.title}</td>
                          <td>
                            ${Number(b.totalAmount || 0).toLocaleString()}
                          </td>
                          <td>
                            <span className={`status-badge status-${b.status}`}>
                              {String(b.status || '').toUpperCase()}
                            </span>
                          </td>
                          <td>
                            {b.refundStatus && b.refundStatus !== 'none' ? (
                              <span
                                className={`status-badge ${
                                  b.refundStatus === 'approved'
                                    ? 'status-refunded'
                                    : b.refundStatus === 'rejected'
                                    ? 'status-cancelled'
                                    : 'status-pending'
                                }`}
                              >
                                {String(b.refundStatus).toUpperCase()}
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td>{b.paymentVerified ? 'Yes' : 'No'}</td>
                          <td className="admin-actions-cell">
                            <button
                              className="btn-outline"
                              onClick={() => setSelectedBooking(b)}
                            >
                              View
                            </button>
                            {b.status === 'pending' && (
                              <button
                                className="btn"
                                onClick={() => handleConfirmBooking(b._id)}
                              >
                                Confirm
                              </button>
                            )}
                            {b.status === 'confirmed' && (
                              <button
                                className="btn-outline"
                                onClick={() => handleSendEmail(b._id)}
                              >
                                Send Email
                              </button>
                            )}
                            {b.status === 'confirmed' &&
                              isSuperAdmin &&
                              b.refundStatus === 'requested' && (
                                <>
                                  <button
                                    className="btn"
                                    onClick={() => handleApproveRefund(b._id)}
                                  >
                                    Approve Refund
                                  </button>
                                  <button
                                    className="btn-danger"
                                    onClick={() => handleRejectRefund(b._id)}
                                  >
                                    Reject Refund
                                  </button>
                                </>
                              )}
                            {b.status !== 'cancelled' &&
                              b.status !== 'refunded' && (
                                <button
                                  className="btn-danger"
                                  onClick={() =>
                                    handleBookingStatusChange(b._id, 'cancelled')
                                  }
                                >
                                  Cancel
                                </button>
                              )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              )}

              {selectedBooking && (
                <div
                  className="modal-backdrop"
                  onClick={() => setSelectedBooking(null)}
                >
                  <div
                    className="modal"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <h2>Booking Details</h2>
                    <div className="customer-detail-grid">
                      <div>
                        <span className="info-label">BOOKING ID</span>
                        <strong>{selectedBooking._id}</strong>
                      </div>
                      <div>
                        <span className="info-label">STATUS</span>
                        <strong>{selectedBooking.status}</strong>
                      </div>
                      <div>
                        <span className="info-label">CUSTOMER</span>
                        <strong>
                          {selectedBooking.user?.name} (
                          {selectedBooking.user?.email})
                        </strong>
                      </div>
                      <div>
                        <span className="info-label">DELIVERY EMAIL</span>
                        <strong>{selectedBooking.contactEmail || '—'}</strong>
                      </div>
                      <div>
                        <span className="info-label">EVENT</span>
                        <strong>{selectedBooking.event?.title}</strong>
                      </div>
                      <div>
                        <span className="info-label">TOTAL</span>
                        <strong>
                          $
                          {Number(
                            selectedBooking.totalAmount || 0
                          ).toLocaleString()}
                        </strong>
                      </div>
                      {selectedBooking.refundStatus &&
                        selectedBooking.refundStatus !== 'none' && (
                          <>
                            <div>
                              <span className="info-label">REFUND STATUS</span>
                              <strong>{selectedBooking.refundStatus}</strong>
                            </div>
                            <div>
                              <span className="info-label">REFUND REASON</span>
                              <strong>
                                {selectedBooking.refundReason || '—'}
                              </strong>
                            </div>
                            {selectedBooking.refundNote && (
                              <div>
                                <span className="info-label">ADMIN NOTE</span>
                                <strong>{selectedBooking.refundNote}</strong>
                              </div>
                            )}
                          </>
                        )}
                    </div>
                    <div>
                      <span className="info-label">ITEMS</span>
                      {(selectedBooking.items || []).map((it, i) => (
                        <p key={i} style={{ fontSize: '13px' }}>
                          {it.quantity} × {it.tier} (${it.price} ea)
                        </p>
                      ))}
                    </div>
                    <button
                      className="btn"
                      onClick={() => setSelectedBooking(null)}
                    >
                      Close
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= CUSTOMERS ================= */}
          {tab === 'customers' && (
            <div>
              <div className="admin-page-head">
                <h1>Customer Management</h1>
              </div>

              <div className="admin-search-row">
                <input
                  placeholder="Search customers by name or email..."
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                />
                <select
                  value={customerStatusFilter}
                  onChange={(e) => setCustomerStatusFilter(e.target.value)}
                >
                  <option value="">All Accounts</option>
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                </select>
                <button
                  className="btn"
                  type="button"
                  onClick={() => loadCustomers()}
                >
                  Search
                </button>
              </div>

              {tabLoading ? (
                <BrandedLoader text="Loading customers..." />
              ) : (
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Status</th>
                      <th>Joined</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customers.length === 0 ? (
                      <tr>
                        <td colSpan="5">No customers found.</td>
                      </tr>
                    ) : (
                      customers.map((c) => (
                        <tr key={c._id}>
                          <td>{c.name}</td>
                          <td>{c.email}</td>
                          <td>
                            <span
                              className={`status-badge ${
                                c.accountStatus === 'suspended'
                                  ? 'status-cancelled'
                                  : 'status-confirmed'
                              }`}
                            >
                              {(c.accountStatus || 'active').toUpperCase()}
                            </span>
                          </td>
                          <td>{new Date(c.createdAt).toLocaleDateString()}</td>
                          <td className="admin-actions-cell">
                            <button
                              className="btn-outline"
                              onClick={() => handleViewCustomer(c._id)}
                            >
                              View
                            </button>
                            {isSuperAdmin && (
                              <>
                                <button
                                  className="btn"
                                  onClick={() => handleOpenEditCustomer(c)}
                                >
                                  Edit
                                </button>
                                <button
                                  className="btn-outline"
                                  onClick={() => handleToggleCustomerStatus(c)}
                                >
                                  {c.accountStatus === 'suspended'
                                    ? 'Activate'
                                    : 'Suspend'}
                                </button>
                                <button
                                  className="btn-danger"
                                  onClick={() => setDeleteCustomerTarget(c)}
                                >
                                  Delete
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              )}

              {/* View Customer */}
              {selectedCustomerDetails && (
                <div
                  className="modal-backdrop"
                  onClick={() => setSelectedCustomerDetails(null)}
                >
                  <div
                    className="modal"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <h2>Customer Profile</h2>
                    <div className="customer-detail-grid">
                      <div>
                        <span className="info-label">NAME</span>
                        <strong>{selectedCustomerDetails.customer?.name}</strong>
                      </div>
                      <div>
                        <span className="info-label">EMAIL</span>
                        <strong>
                          {selectedCustomerDetails.customer?.email}
                        </strong>
                      </div>
                      <div>
                        <span className="info-label">STATUS</span>
                        <strong>
                          {selectedCustomerDetails.customer?.accountStatus}
                        </strong>
                      </div>
                      <div>
                        <span className="info-label">BOOKINGS</span>
                        <strong>
                          {selectedCustomerDetails.stats?.bookingsCount ?? 0}
                        </strong>
                      </div>
                      <div>
                        <span className="info-label">CONFIRMED SPEND</span>
                        <strong>
                          $
                          {Number(
                            selectedCustomerDetails.stats?.totalSpent ?? 0
                          ).toLocaleString()}
                        </strong>
                      </div>
                    </div>
                    <h3 style={{ fontSize: '15px' }}>Booking History</h3>
                    {(selectedCustomerDetails.bookings || []).length === 0 ? (
                      <p className="muted-text">No bookings.</p>
                    ) : (
                      <ul className="admin-activity-list">
                        {selectedCustomerDetails.bookings.map((bk) => (
                          <li key={bk._id}>
                            <strong>{bk.event?.title || 'Event'}</strong>
                            <span>
                              ${bk.totalAmount} — {bk.status}
                            </span>
                            <small>
                              {new Date(bk.createdAt).toLocaleString()}
                            </small>
                          </li>
                        ))}
                      </ul>
                    )}
                    <button
                      className="btn"
                      onClick={() => setSelectedCustomerDetails(null)}
                    >
                      Close
                    </button>
                  </div>
                </div>
              )}

              {/* Edit Customer */}
              {editingCustomer && (
                <div
                  className="modal-backdrop"
                  onClick={() => setEditingCustomer(null)}
                >
                  <div
                    className="modal"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <h2>Edit Customer</h2>
                    <form
                      onSubmit={handleSaveCustomerEdit}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px',
                      }}
                    >
                      <div className="form-group">
                        <label>Full Name</label>
                        <input
                          required
                          value={customerEditForm.name}
                          onChange={(e) =>
                            setCustomerEditForm({
                              ...customerEditForm,
                              name: e.target.value,
                            })
                          }
                        />
                      </div>
                      <div className="form-group">
                        <label>Email</label>
                        <input
                          type="email"
                          required
                          value={customerEditForm.email}
                          onChange={(e) =>
                            setCustomerEditForm({
                              ...customerEditForm,
                              email: e.target.value,
                            })
                          }
                        />
                      </div>
                      <div className="form-group">
                        <label>New Password (optional)</label>
                        <input
                          type="password"
                          value={customerEditForm.password}
                          onChange={(e) =>
                            setCustomerEditForm({
                              ...customerEditForm,
                              password: e.target.value,
                            })
                          }
                        />
                      </div>
                      <div style={{ display: 'flex', gap: '10px' }}>
                        <button className="btn" type="submit" style={{ flex: 1 }}>
                          Save Changes
                        </button>
                        <button
                          type="button"
                          className="btn-outline"
                          style={{ flex: 1 }}
                          onClick={() => setEditingCustomer(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {/* Delete Confirmation */}
              {deleteCustomerTarget && (
                <div
                  className="modal-backdrop"
                  onClick={() => setDeleteCustomerTarget(null)}
                >
                  <div
                    className="modal"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <h2>Delete Customer?</h2>
                    <p style={{ fontSize: '14px', color: '#cbd5e1' }}>
                      Permanently delete{' '}
                      <strong>{deleteCustomerTarget.name}</strong> (
                      {deleteCustomerTarget.email}) and all their
                      bookings/orders?
                    </p>
                    <div style={{ display: 'flex', gap: '10px' }}>
                      <button
                        className="btn-danger"
                        style={{ flex: 1 }}
                        onClick={handleConfirmDeleteCustomer}
                      >
                        Yes, Delete
                      </button>
                      <button
                        className="btn-outline"
                        style={{ flex: 1 }}
                        onClick={() => setDeleteCustomerTarget(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= EVENTS ================= */}
          {tab === 'events' && (
            <div>
              <div className="admin-page-head">
                <h1>Event Management</h1>
              </div>

              {!editingEventId ? (
                <form className="admin-form-box" onSubmit={handleAddEvent}>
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
                  <label className="admin-checkbox">
                    <input
                      type="checkbox"
                      checked={eventForm.featured}
                      onChange={(e) =>
                        setEventForm({
                          ...eventForm,
                          featured: e.target.checked,
                        })
                      }
                    />
                    Featured on Home
                  </label>
                  <h4>Ticket Prices &amp; Quantities</h4>
                  {['standard', 'premium', 'vip', 'meet_greet'].map((tier) => (
                    <div key={tier} className="admin-ticket-row">
                      <span style={{ width: '90px' }}>{tier}</span>
                      <input
                        type="number"
                        placeholder="Price"
                        value={eventForm.prices[tier]}
                        onChange={(e) =>
                          setEventForm({
                            ...eventForm,
                            prices: {
                              ...eventForm.prices,
                              [tier]: e.target.value,
                            },
                          })
                        }
                      />
                      <input
                        type="number"
                        placeholder="Quantity"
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
              ) : (
                <form className="admin-form-box" onSubmit={handleSaveEdit}>
                  <h3>Edit Event</h3>
                  <input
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
                  <label className="admin-checkbox">
                    <input
                      type="checkbox"
                      checked={editForm.featured}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          featured: e.target.checked,
                        })
                      }
                    />
                    Featured on Home
                  </label>
                  <h4>Tickets</h4>
                  {editTickets.map((t, idx) => (
                    <div key={t._id} className="admin-ticket-row">
                      <span style={{ width: '90px' }}>{t.tier}</span>
                      <input
                        type="number"
                        value={t.price}
                        onChange={(e) => {
                          const copy = [...editTickets];
                          copy[idx].price = e.target.value;
                          setEditTickets(copy);
                        }}
                      />
                      <input
                        type="number"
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
                    <th>Published</th>
                    <th>Featured</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((ev) => (
                    <tr key={ev._id}>
                      <td>{ev.title}</td>
                      <td>{ev.artist?.name}</td>
                      <td>{new Date(ev.date).toLocaleDateString()}</td>
                      <td>{ev.published === false ? 'Hidden' : 'Live'}</td>
                      <td>{ev.featured ? 'Yes' : 'No'}</td>
                      <td className="admin-actions-cell">
                        <button
                          className="btn"
                          onClick={() => handleStartEdit(ev._id)}
                        >
                          Edit
                        </button>
                        <button
                          className="btn-outline"
                          onClick={() => handleTogglePublish(ev)}
                        >
                          {ev.published === false ? 'Publish' : 'Unpublish'}
                        </button>
                        <button
                          className="btn-danger"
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

          {/* ================= ARTISTS ================= */}
          {tab === 'artists' && (
            <div>
              <div className="admin-page-head">
                <h1>Artists</h1>
              </div>
              <form className="admin-form-box" onSubmit={handleAddArtist}>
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
                          className="btn-danger"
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

          {/* ================= CATEGORIES ================= */}
          {tab === 'categories' && (
            <div>
              <div className="admin-page-head">
                <h1>Event Categories</h1>
              </div>
              <form className="admin-form-box" onSubmit={handleAddCategory}>
                <h3>Add Category</h3>
                <input
                  placeholder="Category name (e.g. Comedy)"
                  required
                  value={categoryForm.name}
                  onChange={(e) =>
                    setCategoryForm({ name: e.target.value })
                  }
                />
                <button
                  className="btn"
                  type="submit"
                  disabled={!isSuperAdmin}
                >
                  Add Category
                </button>
              </form>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Slug</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((c) => (
                    <tr key={c._id}>
                      <td>{c.name}</td>
                      <td>{c.slug}</td>
                      <td>
                        {isSuperAdmin && (
                          <button
                            className="btn-danger"
                            onClick={() => handleDeleteCategory(c._id)}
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

          {/* ================= POOL ================= */}
          {tab === 'pool' && (
            <div>
              <div className="admin-page-head">
                <h1>Tour Date Pool</h1>
                <button className="btn" onClick={handleRunReplenish}>
                  🔄 Run Auto-Replenish Now
                </button>
              </div>
              <form className="admin-form-box" onSubmit={handleAddPoolDate}>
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
                  placeholder="Event title"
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
                  placeholder="Image URL"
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
                            className="btn-danger"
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

          {/* ================= USERS ================= */}
          {tab === 'users' && (
            <div>
              <div className="admin-page-head">
                <h1>All Users &amp; Roles</h1>
              </div>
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
                          disabled={!isSuperAdmin}
                          onChange={(e) =>
                            handleRoleChange(u._id, e.target.value)
                          }
                        >
                          <option value="customer">customer</option>
                          <option value="seller">seller</option>
                          <option value="admin">admin</option>
                        </select>
                        {u.role === 'admin' && (
                          <select
                            value={u.adminLevel || 'support'}
                            disabled={!isSuperAdmin}
                            onChange={(e) =>
                              handleAdminLevelChange(u._id, e.target.value)
                            }
                            style={{ marginTop: '6px' }}
                          >
                            <option value="super">Super Admin</option>
                            <option value="support">Support Staff</option>
                          </select>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ================= SELLERS ================= */}
          {tab === 'sellers' && (
            <div>
              <div className="admin-page-head">
                <h1>Sellers</h1>
              </div>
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
                        {!s.approved && isSuperAdmin && (
                          <button
                            className="btn"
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
            </div>
          )}

          {/* ================= CONTENT & SUPPORT ================= */}
          {tab === 'content' && (
            <div>
              <div className="admin-page-head">
                <h1>Content &amp; Support Settings</h1>
              </div>
              <form className="admin-form-box" onSubmit={handleSaveSettings}>
                <label className="info-label">HOME ANNOUNCEMENT</label>
                <textarea
                  rows={3}
                  placeholder="e.g. New Matt Rife dates added!"
                  value={settings.announcement || ''}
                  onChange={(e) =>
                    setSettings({ ...settings, announcement: e.target.value })
                  }
                />
                <label className="info-label">SUPPORT EMAIL</label>
                <input
                  value={settings.supportEmail || ''}
                  onChange={(e) =>
                    setSettings({ ...settings, supportEmail: e.target.value })
                  }
                />
                <label className="info-label">SUPPORT TELEGRAM LINK</label>
                <input
                  value={settings.supportTelegram || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      supportTelegram: e.target.value,
                    })
                  }
                />
                <label className="info-label">TERMS &amp; CONDITIONS</label>
                <textarea
                  rows={4}
                  value={settings.terms || ''}
                  onChange={(e) =>
                    setSettings({ ...settings, terms: e.target.value })
                  }
                />
                <label className="info-label">
                  FAQ (JSON array of {'{'}question, answer{'}'} objects)
                </label>
                <textarea
                  rows={4}
                  value={JSON.stringify(settings.faq || [], null, 2)}
                  onChange={(e) => {
                    try {
                      const parsed = JSON.parse(e.target.value);
                      setSettings({ ...settings, faq: parsed });
                    } catch {
                      // keep typing without crashing
                    }
                  }}
                />
                <label className="info-label">
                  EMAIL CONFIRMATION SUBJECT
                </label>
                <input
                  value={settings.emailSubject || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      emailSubject: e.target.value,
                    })
                  }
                  placeholder="Your TicketNova Booking Confirmation"
                />
                <label className="info-label">
                  EMAIL CONFIRMATION BODY (placeholders: {'{{name}}'},{' '}
                  {'{{bookingId}}'}, {'{{event}}'}, {'{{date}}'},{' '}
                  {'{{venue}}'}, {'{{items}}'}, {'{{total}}'}, {'{{status}}'},{' '}
                  {'{{ticketUrl}}'})
                </label>
                <textarea
                  rows={8}
                  value={settings.emailBody || ''}
                  onChange={(e) =>
                    setSettings({ ...settings, emailBody: e.target.value })
                  }
                />
                {!isSuperAdmin && (
                  <p className="muted-text">
                    Only a Super Admin can update these settings.
                  </p>
                )}
                <button
                  className="btn"
                  type="submit"
                  disabled={!isSuperAdmin}
                >
                  Save Settings
                </button>
              </form>
            </div>
          )}

          {/* ================= ACTIVITY ================= */}
          {tab === 'activity' && (
            <div>
              <div className="admin-page-head">
                <h1>Administrative Activity &amp; Login Log</h1>
              </div>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Admin</th>
                    <th>Action</th>
                    <th>Details</th>
                    <th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {activityLogs.length === 0 ? (
                    <tr>
                      <td colSpan="4">No activity recorded yet.</td>
                    </tr>
                  ) : (
                    activityLogs.map((log) => (
                      <tr key={log._id}>
                        <td>{log.adminName}</td>
                        <td>{log.action}</td>
                        <td>{log.details}</td>
                        <td>{new Date(log.createdAt).toLocaleString()}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* ================= PROFILE ================= */}
          {tab === 'profile' && (
            <div>
              <div className="admin-page-head">
                <h1>Administrator Profile &amp; Security</h1>
              </div>
              <form className="admin-form-box" onSubmit={handleSaveProfile}>
                <label className="info-label">NAME</label>
                <input
                  value={profileForm.name}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, name: e.target.value })
                  }
                />
                <label className="info-label">EMAIL</label>
                <input
                  type="email"
                  value={profileForm.email}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, email: e.target.value })
                  }
                />
                <h4 style={{ marginTop: '8px' }}>Change Password</h4>
                <label className="info-label">CURRENT PASSWORD</label>
                <input
                  type="password"
                  value={profileForm.currentPassword}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      currentPassword: e.target.value,
                    })
                  }
                />
                <label className="info-label">NEW PASSWORD</label>
                <input
                  type="password"
                  value={profileForm.newPassword}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      newPassword: e.target.value,
                    })
                  }
                />
                <button className="btn" type="submit">
                  Save Profile
                </button>
              </form>

              {isSuperAdmin && (
                <div className="admin-form-box">
                  <h3>Super Admin Recovery Codes</h3>
                  <p className="muted-text">
                    Generate 8 one-time recovery codes. Each code can be used
                    once to restore Super Admin access if your account is
                    accidentally changed to Support Staff. Codes are shown only
                    once — store them somewhere safe.
                  </p>

                  <button
                    className="btn"
                    type="button"
                    onClick={handleGenerateRecoveryCodes}
                  >
                    Generate Recovery Codes
                  </button>

                  {recoveryCodes.length > 0 && (
                    <div>
                      <p className="admin-success-box">{recoveryCodesMsg}</p>
                      <div className="recovery-codes-grid">
                        {recoveryCodes.map((c, i) => (
                          <code key={i} className="recovery-code-chip">
                            {c}
                          </code>
                        ))}
                      </div>
                      <button
                        className="btn-outline"
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(
                            recoveryCodes.join('\n')
                          );
                          setMsg('Recovery codes copied to clipboard');
                        }}
                      >
                        Copy All Codes
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}