import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../services/api';

/* ------------------------------------------------------------------ */
/* Shared shell + styles (self-contained; no CSS file edits needed)    */
/* ------------------------------------------------------------------ */

const styles = `
.tn-sa-wrap {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;
  background: radial-gradient(circle at top, #2a1e5c 0%, #0f0c29 55%, #080614 100%);
  color: #f4f2ff;
  font-family: inherit;
}
.tn-sa-card {
  width: 100%;
  max-width: 440px;
  background: rgba(18, 15, 42, 0.92);
  border: 1px solid rgba(139, 92, 246, 0.35);
  border-radius: 18px;
  padding: 28px 24px;
  box-shadow: 0 20px 60px rgba(0,0,0,0.45);
}
.tn-sa-badge {
  display: inline-block;
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  padding: 5px 10px;
  border-radius: 999px;
  background: rgba(139, 92, 246, 0.18);
  border: 1px solid rgba(139, 92, 246, 0.45);
  color: #c4b5fd;
  margin-bottom: 12px;
}
.tn-sa-title {
  margin: 0 0 6px;
  font-size: 24px;
  font-weight: 700;
}
.tn-sa-sub {
  margin: 0 0 20px;
  font-size: 14px;
  color: #b9b3d9;
  line-height: 1.5;
}
.tn-sa-label {
  display: block;
  font-size: 13px;
  margin-bottom: 6px;
  color: #d7d2f2;
}
.tn-sa-input {
  width: 100%;
  box-sizing: border-box;
  padding: 12px 14px;
  margin-bottom: 14px;
  border-radius: 10px;
  border: 1px solid rgba(139, 92, 246, 0.35);
  background: #14112b;
  color: #fff;
  font-size: 15px;
  outline: none;
}
.tn-sa-input:focus {
  border-color: #8b5cf6;
  box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.2);
}
.tn-sa-btn {
  width: 100%;
  padding: 12px 16px;
  border: none;
  border-radius: 10px;
  background: linear-gradient(135deg, #8b5cf6, #6d28d9);
  color: #fff;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: opacity 0.2s, transform 0.1s;
}
.tn-sa-btn:hover { opacity: 0.94; }
.tn-sa-btn:active { transform: scale(0.99); }
.tn-sa-btn:disabled { opacity: 0.55; cursor: not-allowed; }
.tn-sa-btn-secondary {
  background: rgba(139, 92, 246, 0.14);
  border: 1px solid rgba(139, 92, 246, 0.45);
  color: #dcd6ff;
}
.tn-sa-msg {
  padding: 11px 13px;
  border-radius: 10px;
  font-size: 14px;
  margin-bottom: 14px;
  line-height: 1.45;
}
.tn-sa-msg-error {
  background: rgba(239, 68, 68, 0.14);
  border: 1px solid rgba(239, 68, 68, 0.45);
  color: #fecaca;
}
.tn-sa-msg-success {
  background: rgba(34, 197, 94, 0.14);
  border: 1px solid rgba(34, 197, 94, 0.45);
  color: #bbf7d0;
}
.tn-sa-links {
  margin-top: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 13.5px;
}
.tn-sa-links a, .tn-sa-link-btn {
  color: #c4b5fd;
  text-decoration: none;
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  font-size: 13.5px;
  text-align: left;
}
.tn-sa-links a:hover, .tn-sa-link-btn:hover { text-decoration: underline; }
.tn-sa-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 18px;
}
.tn-sa-tab {
  flex: 1;
  padding: 9px 8px;
  border-radius: 9px;
  border: 1px solid rgba(139, 92, 246, 0.35);
  background: rgba(139, 92, 246, 0.08);
  color: #cfc8f5;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}
.tn-sa-tab.active {
  background: rgba(139, 92, 246, 0.35);
  color: #fff;
  border-color: #8b5cf6;
}
.tn-sa-hr {
  border: none;
  border-top: 1px solid rgba(139, 92, 246, 0.2);
  margin: 18px 0;
}
`;

function Shell({ children }) {
  return (
    <div className="tn-sa-wrap">
      <style>{styles}</style>
      <div className="tn-sa-card">{children}</div>
    </div>
  );
}

function saveSuperAdminSession(data) {
  if (!data?.token) return;
  localStorage.setItem('tn_token', data.token);
  localStorage.setItem('tn_user', JSON.stringify(data));
}

function errText(err, fallback = 'Something went wrong. Please try again.') {
  return (
    err?.response?.data?.message ||
    err?.message ||
    fallback
  );
}

/* ------------------------------------------------------------------ */
/* 1. Dedicated Super Admin Login                                      */
/* ------------------------------------------------------------------ */

export function SuperAdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [needsRecovery, setNeedsRecovery] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNeedsRecovery(false);
    setLoading(true);
    try {
      const res = await api.post('/auth/super-admin/login', { email, password });
      saveSuperAdminSession(res.data);
      // Full navigation so AuthProvider reloads tn_user cleanly
      window.location.href = '/admin';
    } catch (err) {
      const msg = errText(err, 'Invalid email or password');
      setError(msg);
      if (err?.response?.data?.needsRecovery) {
        setNeedsRecovery(true);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Shell>
      <span className="tn-sa-badge">Authorized Personnel Only</span>
      <h1 className="tn-sa-title">Super Admin Sign In</h1>
      <p className="tn-sa-sub">
        Dedicated sign-in for TicketNova Super Administrators.
      </p>

      {error && <div className="tn-sa-msg tn-sa-msg-error">{error}</div>}
      {needsRecovery && (
        <div style={{ marginBottom: 14 }}>
          <Link
            to="/super-admin/emergency-recovery"
            className="tn-sa-btn tn-sa-btn-secondary"
            style={{ display: 'block', textAlign: 'center', textDecoration: 'none' }}
          >
            Restore Super Admin Access
          </Link>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <label className="tn-sa-label">Email</label>
        <input
          className="tn-sa-input"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="sommynfts@gmail.com"
          required
        />

        <label className="tn-sa-label">Password</label>
        <input
          className="tn-sa-input"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          required
        />

        <button className="tn-sa-btn" type="submit" disabled={loading}>
          {loading ? 'Signing in…' : 'Sign In as Super Admin'}
        </button>
      </form>

      <div className="tn-sa-links">
        <Link to="/super-admin/forgot-password">Forgot password?</Link>
        <Link to="/super-admin/emergency-recovery">
          Account accidentally changed to Support Staff? Emergency recovery
        </Link>
        <Link to="/admin">← Back to regular Admin sign in</Link>
      </div>
    </Shell>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Forgot Password                                                  */
/* ------------------------------------------------------------------ */

export function SuperAdminForgot() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const res = await api.post('/auth/super-admin/forgot-password', { email });
      setMessage(
        res.data?.message ||
          'If that email belongs to an authorized Super Admin, a password reset link has been sent.'
      );
    } catch (err) {
      setError(errText(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Shell>
      <span className="tn-sa-badge">Super Admin Recovery</span>
      <h1 className="tn-sa-title">Forgot Password</h1>
      <p className="tn-sa-sub">
        Enter your Super Admin email and we&apos;ll send a one-time reset link
        valid for 30 minutes.
      </p>

      {error && <div className="tn-sa-msg tn-sa-msg-error">{error}</div>}
      {message && <div className="tn-sa-msg tn-sa-msg-success">{message}</div>}

      <form onSubmit={handleSubmit}>
        <label className="tn-sa-label">Super Admin Email</label>
        <input
          className="tn-sa-input"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          required
        />
        <button className="tn-sa-btn" type="submit" disabled={loading}>
          {loading ? 'Sending…' : 'Send Reset Link'}
        </button>
      </form>

      <div className="tn-sa-links">
        <Link to="/super-admin/login">← Back to Super Admin sign in</Link>
      </div>
    </Shell>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Reset Password (from email link)                                 */
/* ------------------------------------------------------------------ */

export function SuperAdminResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!token) {
      setError('Reset token is missing from the link.');
      return;
    }
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/auth/super-admin/reset-password', {
        token,
        newPassword,
      });
      setMessage(res.data?.message || 'Password reset successful.');
      setNewPassword('');
      setConfirm('');
    } catch (err) {
      setError(errText(err, 'Invalid or expired reset link'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Shell>
      <span className="tn-sa-badge">Super Admin Recovery</span>
      <h1 className="tn-sa-title">Reset Password</h1>
      <p className="tn-sa-sub">
        Choose a new password for your Super Admin account. Minimum 8
        characters.
      </p>

      {error && <div className="tn-sa-msg tn-sa-msg-error">{error}</div>}
      {message && <div className="tn-sa-msg tn-sa-msg-success">{message}</div>}

      {!message && (
        <form onSubmit={handleSubmit}>
          <label className="tn-sa-label">New Password</label>
          <input
            className="tn-sa-input"
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="At least 8 characters"
            required
          />

          <label className="tn-sa-label">Confirm New Password</label>
          <input
            className="tn-sa-input"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Repeat password"
            required
          />

          <button className="tn-sa-btn" type="submit" disabled={loading}>
            {loading ? 'Saving…' : 'Set New Password'}
          </button>
        </form>
      )}

      <div className="tn-sa-links">
        <Link to="/super-admin/login">Go to Super Admin sign in</Link>
      </div>
    </Shell>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Emergency Recovery + One-Time Recovery Codes                     */
/* ------------------------------------------------------------------ */

export function SuperAdminEmergencyRecovery() {
  const [searchParams] = useSearchParams();
  const urlToken = searchParams.get('token') || '';

  const [mode, setMode] = useState('request'); // 'request' | 'code'
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [confirmingToken, setConfirmingToken] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // If the user clicked the emergency link in email, immediately confirm it
  useEffect(() => {
    if (!urlToken) return;
    let cancelled = false;
    (async () => {
      setConfirmingToken(true);
      setError('');
      try {
        const res = await api.post(
          '/auth/super-admin/emergency-recovery/confirm',
          { token: urlToken }
        );
        if (cancelled) return;
        saveSuperAdminSession(res.data);
        window.location.href = '/admin';
      } catch (err) {
        if (cancelled) return;
        setError(
          errText(
            err,
            'Invalid or expired recovery link. Request a new one below.'
          )
        );
      } finally {
        if (!cancelled) setConfirmingToken(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [urlToken]);

  const handleRequest = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const res = await api.post(
        '/auth/super-admin/emergency-recovery/request',
        { email }
      );
      setMessage(
        res.data?.message ||
          'If that email belongs to an authorized Super Admin, an emergency recovery link has been sent.'
      );
    } catch (err) {
      setError(errText(err));
    } finally {
      setLoading(false);
    }
  };

  const handleUseCode = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const res = await api.post('/auth/super-admin/recovery-codes/use', {
        email,
        code,
      });
      saveSuperAdminSession(res.data);
      window.location.href = '/admin';
    } catch (err) {
      setError(errText(err, 'Invalid email or recovery code'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Shell>
      <span className="tn-sa-badge">Emergency Access</span>
      <h1 className="tn-sa-title">Super Admin Emergency Recovery</h1>
      <p className="tn-sa-sub">
        Use this if your account was accidentally changed to Support Staff. Only
        emails authorized by TicketNova can complete this.
      </p>

      {confirmingToken && (
        <div className="tn-sa-msg tn-sa-msg-success">
          Verifying recovery link…
        </div>
      )}

      {error && <div className="tn-sa-msg tn-sa-msg-error">{error}</div>}
      {message && <div className="tn-sa-msg tn-sa-msg-success">{message}</div>}

      {!confirmingToken && (
        <>
          <div className="tn-sa-tabs">
            <button
              type="button"
              className={`tn-sa-tab ${mode === 'request' ? 'active' : ''}`}
              onClick={() => {
                setMode('request');
                setError('');
                setMessage('');
              }}
            >
              Email Recovery Link
            </button>
            <button
              type="button"
              className={`tn-sa-tab ${mode === 'code' ? 'active' : ''}`}
              onClick={() => {
                setMode('code');
                setError('');
                setMessage('');
              }}
            >
              Use Recovery Code
            </button>
          </div>

          {mode === 'request' && (
            <form onSubmit={handleRequest}>
              <label className="tn-sa-label">Your Super Admin Email</label>
              <input
                className="tn-sa-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
              <button className="tn-sa-btn" type="submit" disabled={loading}>
                {loading ? 'Sending…' : 'Send Emergency Recovery Link'}
              </button>
            </form>
          )}

          {mode === 'code' && (
            <form onSubmit={handleUseCode}>
              <label className="tn-sa-label">Super Admin Email</label>
              <input
                className="tn-sa-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />

              <label className="tn-sa-label">One-Time Recovery Code</label>
              <input
                className="tn-sa-input"
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="XXXX-XXXX-XXXX"
                required
              />

              <button className="tn-sa-btn" type="submit" disabled={loading}>
                {loading ? 'Verifying…' : 'Restore Super Admin Access'}
              </button>
            </form>
          )}
        </>
      )}

      <div className="tn-sa-links">
        <Link to="/super-admin/login">← Back to Super Admin sign in</Link>
        <Link to="/super-admin/forgot-password">Reset password instead</Link>
      </div>
    </Shell>
  );
}