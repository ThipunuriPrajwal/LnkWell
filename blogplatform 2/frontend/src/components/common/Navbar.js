import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import './Navbar.css';

export default function Navbar() {
  const { user, logout, isAdmin, isAuthor } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [search, setSearch] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Close mobile menu on navigation
  useEffect(() => {
    setMenuOpen(false);
    setDropdownOpen(false);
  }, [location]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (search.trim()) {
      navigate(`/search?q=${encodeURIComponent(search.trim())}`);
      setSearch('');
      setMobileSearchOpen(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        {/* Logo */}
        <Link to="/" className="navbar-logo">
          <span className="logo-icon">✒</span>
          <span className="logo-text">Inkwell</span>
        </Link>

        {/* Desktop Search */}
        <form className="navbar-search" onSubmit={handleSearch}>
          <span className="search-icon">🔍</span>
          <input
            type="text"
            placeholder="Search articles..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="search-input"
          />
        </form>

        {/* Desktop Nav */}
        <div className="navbar-right">
          <button className="theme-toggle" onClick={toggleTheme} title="Toggle theme">
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>

          {user ? (
            <>
              {isAuthor && (
                <Link to="/create" className="btn btn-primary btn-sm">
                  + Write
                </Link>
              )}
              <div className="dropdown" ref={dropdownRef}>
                <button
                  className="avatar-btn"
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                >
                  {user.avatar
                    ? <img src={`http://localhost:5000${user.avatar}`} alt={user.username} className="avatar-img" />
                    : <div className="avatar-placeholder">{user.username[0].toUpperCase()}</div>
                  }
                </button>
                {dropdownOpen && (
                  <div className="dropdown-menu">
                    <div className="dropdown-header">
                      <strong>{user.username}</strong>
                      <span className="role-badge">{user.role}</span>
                    </div>
                    <div className="dropdown-divider" />
                    <Link to={`/profile/${user.username}`} className="dropdown-item">👤 My Profile</Link>
                    <Link to="/saved" className="dropdown-item">🔖 Saved Articles</Link>
                    <Link to="/profile/edit" className="dropdown-item">⚙️ Edit Profile</Link>
                    {isAdmin && <Link to="/admin" className="dropdown-item">🛡️ Admin Panel</Link>}
                    <div className="dropdown-divider" />
                    <button className="dropdown-item dropdown-logout" onClick={handleLogout}>
                      🚪 Sign Out
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="auth-links">
              <Link to="/login" className="btn btn-ghost btn-sm">Sign In</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Get Started</Link>
            </div>
          )}
        </div>

        {/* Mobile controls */}
        <div className="mobile-controls">
          <button className="theme-toggle" onClick={toggleTheme}>{theme === 'dark' ? '☀️' : '🌙'}</button>
          <button className="icon-btn" onClick={() => setMobileSearchOpen(!mobileSearchOpen)}>🔍</button>
          <button className="icon-btn hamburger" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? '✕' : '☰'}
          </button>
        </div>
      </div>

      {/* Mobile search */}
      {mobileSearchOpen && (
        <div className="mobile-search">
          <form onSubmit={handleSearch}>
            <input
              type="text"
              placeholder="Search articles..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="form-input"
              autoFocus
            />
          </form>
        </div>
      )}

      {/* Mobile menu */}
      {menuOpen && (
        <div className="mobile-menu">
          {user ? (
            <>
              <div className="mobile-user">
                <strong>{user.username}</strong>
                <span className="role-badge">{user.role}</span>
              </div>
              <Link to={`/profile/${user.username}`} className="mobile-link">👤 Profile</Link>
              {isAuthor && <Link to="/create" className="mobile-link">✏️ Write Article</Link>}
              <Link to="/saved" className="mobile-link">🔖 Saved</Link>
              <Link to="/profile/edit" className="mobile-link">⚙️ Settings</Link>
              {isAdmin && <Link to="/admin" className="mobile-link">🛡️ Admin</Link>}
              <button className="mobile-link mobile-logout" onClick={handleLogout}>🚪 Sign Out</button>
            </>
          ) : (
            <>
              <Link to="/login" className="mobile-link">Sign In</Link>
              <Link to="/register" className="mobile-link">Get Started</Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
}
