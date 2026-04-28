import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';
import './AuthPages.css';

export function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/';

  const handleChange = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(form.email, form.password);
      toast.success('Welcome back!');
      navigate(from, { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="auth-logo">✒</span>
          <h1>Inkwell</h1>
        </div>
        <h2 className="auth-title">Welcome back</h2>
        <p className="auth-subtitle">Sign in to your account to continue</p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input
              type="email" name="email"
              className="form-input"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              required autoFocus
            />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password" name="password"
              className="form-input"
              placeholder="••••••••"
              value={form.password}
              onChange={handleChange}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary auth-submit" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="auth-switch">
          Don't have an account? <Link to="/register">Get started</Link>
        </p>

        <div className="demo-creds">
          <p className="demo-title">Demo Accounts</p>
          <div className="demo-list">
            <span><strong>Admin:</strong> admin@demo.com / admin123</span>
            <span><strong>Author:</strong> author@demo.com / author123</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const [form, setForm] = useState({ username: '', email: '', password: '', role: 'user', authorReason: '' });
  const [loading, setLoading] = useState(false);
  const [pendingApproval, setPendingApproval] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    if (form.role === 'author' && !form.authorReason.trim()) {
      toast.error('Please tell us why you want to become an author'); return;
    }
    setLoading(true);
    try {
      const res = await register(form);
      if (res.authorRequest?.status === 'pending') {
        setPendingApproval(true);
      } else {
        toast.success('Account created! Welcome to Inkwell 🎉');
        navigate('/');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  // ── Pending approval screen ──
  if (pendingApproval) {
    return (
      <div className="auth-page">
        <div className="auth-card pending-card">
          <div className="pending-icon">⏳</div>
          <h2 className="auth-title">Request Submitted!</h2>
          <p className="auth-subtitle">
            Your author request is <strong>pending admin review</strong>.<br />
            You'll be notified once your request is approved.
          </p>
          <div className="pending-info">
            <div className="pending-step">
              <span className="step-dot done">✓</span>
              <span>Account created</span>
            </div>
            <div className="pending-step">
              <span className="step-dot active">⋯</span>
              <span>Waiting for admin approval</span>
            </div>
            <div className="pending-step">
              <span className="step-dot">3</span>
              <span>Start writing articles</span>
            </div>
          </div>
          <p className="pending-note">
            In the meantime, you can browse articles and interact as a reader.
          </p>
          <button className="btn btn-primary auth-submit" onClick={() => navigate('/')}>
            Browse Articles →
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="auth-logo">✒</span>
          <h1>Inkwell</h1>
        </div>
        <h2 className="auth-title">Create your account</h2>
        <p className="auth-subtitle">Join thousands of writers and readers</p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Username</label>
            <input type="text" name="username" className="form-input" placeholder="yourname"
              value={form.username} onChange={handleChange} required minLength={3} autoFocus />
          </div>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input type="email" name="email" className="form-input" placeholder="you@example.com"
              value={form.email} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input type="password" name="password" className="form-input" placeholder="At least 6 characters"
              value={form.password} onChange={handleChange} required minLength={6} />
          </div>

          {/* Role selector — styled cards */}
          <div className="form-group">
            <label className="form-label">I want to</label>
            <div className="role-selector">
              <label className={`role-option ${form.role === 'user' ? 'selected' : ''}`}>
                <input type="radio" name="role" value="user" checked={form.role === 'user'} onChange={handleChange} />
                <span className="role-icon">👤</span>
                <div>
                  <strong>Reader</strong>
                  <p>Read, save and comment on articles</p>
                </div>
              </label>
              <label className={`role-option ${form.role === 'author' ? 'selected' : ''}`}>
                <input type="radio" name="role" value="author" checked={form.role === 'author'} onChange={handleChange} />
                <span className="role-icon">✍️</span>
                <div>
                  <strong>Author</strong>
                  <p>Write and publish articles <span className="approval-tag">Requires approval</span></p>
                </div>
              </label>
            </div>
          </div>

          {/* Author reason — only shown when author selected */}
          {form.role === 'author' && (
            <div className="form-group author-reason-wrap">
              <label className="form-label">Why do you want to write on Inkwell?</label>
              <textarea
                name="authorReason"
                className="form-input"
                rows={3}
                placeholder="Tell us about your writing background, topics you want to cover, and what you'll bring to the platform..."
                value={form.authorReason}
                onChange={handleChange}
                required
              />
              <p className="form-hint">
                ℹ️ Your request will be reviewed by an admin. You'll be notified once approved.
              </p>
            </div>
          )}

          <button type="submit" className="btn btn-primary auth-submit" disabled={loading}>
            {loading
              ? 'Creating account…'
              : form.role === 'author'
                ? '✍️ Submit Author Request'
                : 'Create Account'}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}

export default LoginPage;
