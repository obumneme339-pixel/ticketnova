import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function CustomerDashboard() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    api
      .get('/bookings/my')
      .then((res) => setBookings(res.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) {
    return (
      <div className="container">
        <h1 className="page-title">Customer Dashboard</h1>
        <p style={{ color: '#94a3b8' }}>
          Please sign in to view your dashboard.
        </p>
      </div>
    );
  }

  const pending = bookings.filter((b) => b.status === 'pending').length;
  const confirmed = bookings.filter((b) => b.status === 'confirmed').length;
  const cancelled = bookings.filter((b) => b.status === 'cancelled').length;

  return (
    <div className="container">
      <h1 className="page-title">Welcome, {user.name} 👋</h1>

      <div className="admin-stats">
        <div className="stat-card">
          <h3>Total Bookings</h3>
          <strong>{bookings.length}</strong>
        </div>
        <div className="stat-card">
          <h3>Pending</h3>
          <strong style={{ color: '#fbbf24' }}>{pending}</strong>
        </div>
        <div className="stat-card">
          <h3>Confirmed</h3>
          <strong style={{ color: '#4ade80' }}>{confirmed}</strong>
        </div>
        <div className="stat-card">
          <h3>Cancelled</h3>
          <strong style={{ color: '#f87171' }}>{cancelled}</strong>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          gap: '12px',
          flexWrap: 'wrap',
          marginBottom: '28px',
        }}
      >
        <Link to="/events" className="btn">
          Browse Events
        </Link>
        <Link to="/my-bookings" className="btn-outline">
          View My Bookings
        </Link>
      </div>

      <div className="booking-card">
        <h3 style={{ marginBottom: '10px' }}>Account Details</h3>
        <p style={{ color: '#cbd5e1', fontSize: '14px' }}>
          <strong>Name:</strong> {user.name}
        </p>
        <p style={{ color: '#cbd5e1', fontSize: '14px', marginTop: '4px' }}>
          <strong>Email:</strong> {user.email}
        </p>
        <p style={{ color: '#cbd5e1', fontSize: '14px', marginTop: '4px' }}>
          <strong>Role:</strong> {user.role}
        </p>
      </div>

      {loading && (
        <p style={{ color: '#94a3b8', marginTop: '20px' }}>
          Loading summary...
        </p>
      )}
    </div>
  );
}