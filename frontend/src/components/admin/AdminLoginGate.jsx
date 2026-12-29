import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import BrandedLoader from '../BrandedLoader';

export default function AdminLoginGate() {
  const { user, login, logout } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user && user.role !== 'admin') {
    return (
      <div className="admin-gate-wrap">
        <div className="admin-gate-card">
          <div className="admin-gate-logo">
            TICKET<span>NOVA</span>
          </div>
          <div className="admin-gate-badge denied">ACCESS RESTRICTED</div>
          <h1>Administrator Access Only</h1>
          <p className="admin-gate-sub">
            Your account <strong>{user.email}</strong> does not have
            administrator privileges. Sign out and sign in with an authorised
            admin account to continue.
          </p>
          <div className="admin-gate-actions">
            <button className="btn" onClick={logout}>
              Sign Out & Switch Account
            </button>
            <Link to="/" className="btn-outline">
              Back to Homepage
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (user && user.role === 'admin') {
    return null;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const loggedIn = await login(email, password);
      if (loggedIn?.role !== 'admin') {
        logout();
        setError('This account is not an administrator account.');
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Invalid credentials. Please check your email and password.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-gate-wrap">
      {loading && (
        <BrandedLoader
          overlay
          text="Verifying administrator credentials..."
        />
      )}

      <form className="admin-gate-card" onSubmit={handleSubmit}>
        <div className="admin-gate-logo">
          TICKET<span>NOVA</span>
        </div>

        <div className="admin-gate-badge">SECURE ADMIN ACCESS</div>

        <h1>Administrator Sign In</h1>
        <p className="admin-gate-sub">
          Authorised TicketNova staff only. All actions are logged for security.
        </p>

        {error && <div className="checkout-error-box">{error}</div>}

        <div className="form-group">
          <label>Admin Email</label>
          <input
            type="email"
            required
            placeholder="admin@ticketnova.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </div>

        <div className="form-group">
          <label>Password</label>
          <div className="password-wrap">
            <input
              type={showPassword ? 'text' : 'password'}
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
            <button
              type="button"
              className="password-eye"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? '🙈' : '👁'}
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="btn"
          style={{ width: '100%', padding: '14px', marginTop: '6px' }}
          disabled={loading}
        >
          {loading ? 'Signing In...' : 'Sign In to Admin Dashboard'}
        </button>

        <Link
          to="/"
          style={{
            textAlign: 'center',
            fontSize: '13px',
            color: '#93c5fd',
            marginTop: '4px',
          }}
        >
          ← Return to TicketNova Homepage
        </Link>
      </form>
    </div>
  );
}