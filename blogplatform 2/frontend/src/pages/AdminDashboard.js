import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { adminAPI, userAPI, blogAPI, categoryAPI } from '../api';
import { formatDistanceToNow } from 'date-fns';
import './AdminDashboard.css';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [blogs, setBlogs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [authorRequests, setAuthorRequests] = useState([]);
  const [requestFilter, setRequestFilter] = useState('pending');
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [reviewModal, setReviewModal] = useState(null); // { user, action: 'approve'|'reject' }
  const [adminNote, setAdminNote] = useState('');
  const [reviewing, setReviewing] = useState(false);

  // Category form
  const [catForm, setCatForm] = useState({ name: '', description: '', color: '#6366f1', icon: '📝' });
  const [savingCat, setSavingCat] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [statsRes, usersRes, blogsRes, catsRes] = await Promise.all([
          adminAPI.getStats(),
          userAPI.getAll({ limit: 50 }),
          blogAPI.getAll({ limit: 50 }),
          categoryAPI.getAll(),
        ]);
        setStats(statsRes.data);
        setUsers(usersRes.data.data);
        setBlogs(blogsRes.data.data);
        setCategories(catsRes.data.data);
      } catch (err) {
        console.error(err);
      } finally { setLoading(false); }
    };
    fetchData();
  }, []);

  // Load author requests when that tab is active
  useEffect(() => {
    if (tab === 'author-requests') {
      adminAPI.getAuthorRequests(requestFilter)
        .then(res => setAuthorRequests(res.data.data))
        .catch(() => {});
    }
  }, [tab, requestFilter]);

  const openReviewModal = (user, action) => {
    setReviewModal({ user, action });
    setAdminNote('');
  };

  const handleReview = async () => {
    if (!reviewModal) return;
    setReviewing(true);
    try {
      const fn = reviewModal.action === 'approve'
        ? adminAPI.approveAuthorRequest
        : adminAPI.rejectAuthorRequest;
      const res = await fn(reviewModal.user._id, adminNote);
      toast.success(res.data.message);
      setAuthorRequests(prev => prev.filter(u => u._id !== reviewModal.user._id));
      // Update pending count in stats
      setStats(prev => prev ? {
        ...prev,
        stats: {
          ...prev.stats,
          pendingAuthorRequests: Math.max(0, (prev.stats.pendingAuthorRequests || 1) - 1)
        }
      } : prev);
      setReviewModal(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    } finally {
      setReviewing(false);
    }
  };

  const handleRoleChange = async (userId, role) => {
    try {
      await userAPI.updateRole(userId, role);
      setUsers(prev => prev.map(u => u._id === userId ? { ...u, role } : u));
      toast.success('Role updated');
    } catch { toast.error('Failed to update role'); }
  };

  const handleToggleUser = async (userId) => {
    try {
      const res = await userAPI.toggleStatus(userId);
      setUsers(prev => prev.map(u => u._id === userId ? { ...u, isActive: res.data.isActive } : u));
      toast.success(res.data.message);
    } catch { toast.error('Failed to toggle status'); }
  };

  const handleDeleteBlog = async (blogId) => {
    if (!window.confirm('Delete this blog permanently?')) return;
    try {
      await blogAPI.delete(blogId);
      setBlogs(prev => prev.filter(b => b._id !== blogId));
      toast.success('Blog deleted');
    } catch { toast.error('Failed to delete blog'); }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    setSavingCat(true);
    try {
      const res = await categoryAPI.create(catForm);
      setCategories(prev => [...prev, res.data.data]);
      setCatForm({ name: '', description: '', color: '#6366f1', icon: '📝' });
      toast.success('Category created!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create category');
    } finally { setSavingCat(false); }
  };

  const handleDeleteCategory = async (catId) => {
    if (!window.confirm('Delete this category?')) return;
    try {
      await categoryAPI.delete(catId);
      setCategories(prev => prev.filter(c => c._id !== catId));
      toast.success('Category deleted');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete category');
    }
  };

  if (loading) return <div className="loading-page"><div className="spinner" /></div>;

  const pendingCount = stats?.stats?.pendingAuthorRequests || 0;

  return (
    <div className="admin-page">
      <div className="admin-header">
        <div className="container">
          <h1>🛡️ Admin Dashboard</h1>
        </div>
      </div>

      <div className="container">
        {/* Tabs */}
        <div className="admin-tabs">
          {['overview', 'author-requests', 'users', 'blogs', 'categories'].map(t => (
            <button key={t} className={`admin-tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
              {t === 'author-requests' ? 'Author Requests' : t.charAt(0).toUpperCase() + t.slice(1)}
              {t === 'author-requests' && pendingCount > 0 && (
                <span className="tab-badge">{pendingCount}</span>
              )}
            </button>
          ))}
        </div>

        {/* ── OVERVIEW TAB ── */}
        {tab === 'overview' && stats && (
          <div className="overview-tab">
            <div className="stats-grid">
              <div className="stat-card"><span className="stat-icon">👥</span><strong>{stats.stats.totalUsers}</strong><span>Users</span></div>
              <div className="stat-card"><span className="stat-icon">📝</span><strong>{stats.stats.totalBlogs}</strong><span>Total Blogs</span></div>
              <div className="stat-card"><span className="stat-icon">🚀</span><strong>{stats.stats.publishedBlogs}</strong><span>Published</span></div>
              <div className="stat-card"><span className="stat-icon">📋</span><strong>{stats.stats.draftBlogs}</strong><span>Drafts</span></div>
              <div className="stat-card"><span className="stat-icon">🗂️</span><strong>{stats.stats.totalCategories}</strong><span>Categories</span></div>
              <div className="stat-card"><span className="stat-icon">💬</span><strong>{stats.stats.totalComments}</strong><span>Comments</span></div>
              {pendingCount > 0 && (
                <div className="stat-card pending-stat" onClick={() => setTab('author-requests')} style={{ cursor: 'pointer' }}>
                  <span className="stat-icon">⏳</span>
                  <strong>{pendingCount}</strong>
                  <span>Pending Authors</span>
                </div>
              )}
            </div>

            {pendingCount > 0 && (
              <div className="pending-alert" onClick={() => setTab('author-requests')}>
                <span>⚠️</span>
                <div>
                  <strong>{pendingCount} author request{pendingCount > 1 ? 's' : ''} awaiting review</strong>
                  <p>Click to review pending author applications</p>
                </div>
                <span className="pending-alert-arrow">→</span>
              </div>
            )}

            <div className="overview-grid">
              <div className="admin-card">
                <h3>Recent Articles</h3>
                <table className="admin-table">
                  <thead><tr><th>Title</th><th>Author</th><th>Status</th></tr></thead>
                  <tbody>
                    {stats.recentBlogs.map(b => (
                      <tr key={b._id}>
                        <td><Link to={`/blog/${b.slug}`}>{b.title.substring(0, 40)}…</Link></td>
                        <td>{b.author?.username}</td>
                        <td><span className={`status-badge ${b.status}`}>{b.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="admin-card">
                <h3>Top Articles by Views</h3>
                <table className="admin-table">
                  <thead><tr><th>Title</th><th>Views</th></tr></thead>
                  <tbody>
                    {stats.topBlogs.map(b => (
                      <tr key={b._id}>
                        <td><Link to={`/blog/${b.slug}`}>{b.title.substring(0, 35)}…</Link></td>
                        <td>👁 {b.views}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ── AUTHOR REQUESTS TAB ── */}
        {tab === 'author-requests' && (
          <div>
            {/* Filter tabs */}
            <div className="request-filter-tabs">
              {['pending', 'approved', 'rejected'].map(s => (
                <button
                  key={s}
                  className={`request-filter-tab ${requestFilter === s ? 'active' : ''}`}
                  onClick={() => setRequestFilter(s)}
                >
                  {s === 'pending' ? '⏳' : s === 'approved' ? '✅' : '❌'} {s.charAt(0).toUpperCase() + s.slice(1)}
                  {s === 'pending' && pendingCount > 0 && <span className="tab-badge">{pendingCount}</span>}
                </button>
              ))}
            </div>

            {authorRequests.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">
                  {requestFilter === 'pending' ? '🎉' : requestFilter === 'approved' ? '✅' : '📭'}
                </div>
                <h3>
                  {requestFilter === 'pending'
                    ? 'No pending requests — all clear!'
                    : `No ${requestFilter} requests`}
                </h3>
              </div>
            ) : (
              <div className="request-list">
                {authorRequests.map(u => (
                  <div key={u._id} className="request-card">
                    <div className="request-card-header">
                      <div className="request-user">
                        <div className="request-avatar">{u.username[0].toUpperCase()}</div>
                        <div>
                          <strong>{u.username}</strong>
                          <p>{u.email}</p>
                        </div>
                      </div>
                      <div className="request-meta">
                        <span className={`request-status ${u.authorRequest.status}`}>
                          {u.authorRequest.status === 'pending' ? '⏳ Pending'
                            : u.authorRequest.status === 'approved' ? '✅ Approved'
                            : '❌ Rejected'}
                        </span>
                        <span className="request-date">
                          {u.authorRequest.requestedAt
                            ? formatDistanceToNow(new Date(u.authorRequest.requestedAt), { addSuffix: true })
                            : ''}
                        </span>
                      </div>
                    </div>

                    <div className="request-reason">
                      <label>Why they want to write:</label>
                      <p>{u.authorRequest.reason || <em>No reason provided</em>}</p>
                    </div>

                    {u.authorRequest.adminNote && (
                      <div className="request-admin-note">
                        <label>Admin note:</label>
                        <p>{u.authorRequest.adminNote}</p>
                      </div>
                    )}

                    {u.authorRequest.reviewedBy && (
                      <p className="request-reviewed-by">
                        Reviewed by <strong>{u.authorRequest.reviewedBy.username}</strong>
                        {u.authorRequest.reviewedAt &&
                          ` · ${formatDistanceToNow(new Date(u.authorRequest.reviewedAt), { addSuffix: true })}`}
                      </p>
                    )}

                    {u.authorRequest.status === 'pending' && (
                      <div className="request-actions">
                        <button
                          className="btn btn-sm btn-approve"
                          onClick={() => openReviewModal(u, 'approve')}
                        >
                          ✅ Approve
                        </button>
                        <button
                          className="btn btn-sm btn-reject"
                          onClick={() => openReviewModal(u, 'reject')}
                        >
                          ❌ Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── USERS TAB ── */}
        {tab === 'users' && (
          <div className="admin-card">
            <h3>All Users ({users.length})</h3>
            <table className="admin-table">
              <thead>
                <tr><th>User</th><th>Email</th><th>Role</th><th>Author Request</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="table-avatar">{u.username[0].toUpperCase()}</div>
                        {u.username}
                      </div>
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{u.email}</td>
                    <td>
                      <select className="role-select" value={u.role}
                        onChange={e => handleRoleChange(u._id, e.target.value)}>
                        <option value="user">User</option>
                        <option value="author">Author</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td>
                      {u.authorRequest?.status && u.authorRequest.status !== 'none' ? (
                        <span className={`status-badge ar-${u.authorRequest.status}`}>
                          {u.authorRequest.status}
                        </span>
                      ) : '—'}
                    </td>
                    <td>
                      <span className={`status-badge ${u.isActive ? 'published' : 'draft'}`}>
                        {u.isActive ? 'Active' : 'Banned'}
                      </span>
                    </td>
                    <td>
                      <button className="btn btn-sm btn-secondary" onClick={() => handleToggleUser(u._id)}>
                        {u.isActive ? '🚫 Ban' : '✓ Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ── BLOGS TAB ── */}
        {tab === 'blogs' && (
          <div className="admin-card">
            <h3>All Articles ({blogs.length})</h3>
            <table className="admin-table">
              <thead>
                <tr><th>Title</th><th>Author</th><th>Category</th><th>Status</th><th>Views</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {blogs.map(b => (
                  <tr key={b._id}>
                    <td style={{ maxWidth: 220 }}>
                      <Link to={`/blog/${b.slug}`} style={{ color: 'var(--accent)' }}>
                        {b.title.substring(0, 40)}{b.title.length > 40 ? '…' : ''}
                      </Link>
                    </td>
                    <td>{b.author?.username}</td>
                    <td>{b.category?.name || '—'}</td>
                    <td><span className={`status-badge ${b.status}`}>{b.status}</span></td>
                    <td>{b.views}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <Link to={`/edit/${b._id}`} className="btn btn-sm btn-secondary">Edit</Link>
                        <button className="btn btn-sm btn-danger" onClick={() => handleDeleteBlog(b._id)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ── CATEGORIES TAB ── */}
        {tab === 'categories' && (
          <div className="categories-admin">
            <div className="admin-card">
              <h3>Create Category</h3>
              <form onSubmit={handleCreateCategory} className="cat-form">
                <div className="form-row-3">
                  <div className="form-group">
                    <label className="form-label">Name</label>
                    <input type="text" className="form-input" value={catForm.name}
                      onChange={e => setCatForm(f => ({ ...f, name: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Icon (emoji)</label>
                    <input type="text" className="form-input" value={catForm.icon}
                      onChange={e => setCatForm(f => ({ ...f, icon: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Color</label>
                    <input type="color" className="form-input color-input" value={catForm.color}
                      onChange={e => setCatForm(f => ({ ...f, color: e.target.value }))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <input type="text" className="form-input" value={catForm.description}
                    onChange={e => setCatForm(f => ({ ...f, description: e.target.value }))} />
                </div>
                <button type="submit" className="btn btn-primary" disabled={savingCat}>
                  {savingCat ? 'Creating…' : '+ Create Category'}
                </button>
              </form>
            </div>

            <div className="admin-card">
              <h3>All Categories ({categories.length})</h3>
              <div className="categories-list">
                {categories.map(c => (
                  <div key={c._id} className="category-row">
                    <span className="cat-row-icon" style={{ background: `${c.color}22`, color: c.color }}>{c.icon}</span>
                    <div>
                      <strong>{c.name}</strong>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{c.blogCount || 0} articles</p>
                    </div>
                    <button className="btn btn-sm btn-danger" onClick={() => handleDeleteCategory(c._id)} style={{ marginLeft: 'auto' }}>
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── REVIEW MODAL ── */}
      {reviewModal && (
        <div className="modal-overlay" onClick={() => setReviewModal(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>
                {reviewModal.action === 'approve' ? '✅ Approve Author' : '❌ Reject Author'}
              </h2>
              <button className="modal-close" onClick={() => setReviewModal(null)}>✕</button>
            </div>

            <div className="modal-body">
              <div className="modal-user-info">
                <div className="request-avatar">{reviewModal.user.username[0].toUpperCase()}</div>
                <div>
                  <strong>{reviewModal.user.username}</strong>
                  <p>{reviewModal.user.email}</p>
                </div>
              </div>

              <div className="modal-reason">
                <label>Their reason for writing:</label>
                <p>{reviewModal.user.authorRequest.reason || <em>No reason provided</em>}</p>
              </div>

              <div className="form-group">
                <label className="form-label">
                  {reviewModal.action === 'approve' ? 'Welcome message (optional)' : 'Reason for rejection (optional)'}
                </label>
                <textarea
                  className="form-input"
                  rows={3}
                  placeholder={
                    reviewModal.action === 'approve'
                      ? 'e.g. Welcome! We love your background in tech writing…'
                      : 'e.g. Please add more detail about your writing experience…'
                  }
                  value={adminNote}
                  onChange={e => setAdminNote(e.target.value)}
                />
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setReviewModal(null)}>
                Cancel
              </button>
              <button
                className={`btn ${reviewModal.action === 'approve' ? 'btn-approve' : 'btn-reject'}`}
                onClick={handleReview}
                disabled={reviewing}
              >
                {reviewing ? 'Processing…'
                  : reviewModal.action === 'approve' ? '✅ Confirm Approval' : '❌ Confirm Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [blogs, setBlogs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  // Category form
  const [catForm, setCatForm] = useState({ name: '', description: '', color: '#6366f1', icon: '📝' });
  const [savingCat, setSavingCat] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [statsRes, usersRes, blogsRes, catsRes] = await Promise.all([
          adminAPI.getStats(),
          userAPI.getAll({ limit: 50 }),
          blogAPI.getAll({ limit: 50 }),
          categoryAPI.getAll(),
        ]);
        setStats(statsRes.data);
        setUsers(usersRes.data.data);
        setBlogs(blogsRes.data.data);
        setCategories(catsRes.data.data);
      } catch (err) {
        console.error(err);
      } finally { setLoading(false); }
    };
    fetchData();
  }, []);

  const handleRoleChange = async (userId, role) => {
    try {
      await userAPI.updateRole(userId, role);
      setUsers(prev => prev.map(u => u._id === userId ? { ...u, role } : u));
      toast.success('Role updated');
    } catch { toast.error('Failed to update role'); }
  };

  const handleToggleUser = async (userId) => {
    try {
      const res = await userAPI.toggleStatus(userId);
      setUsers(prev => prev.map(u => u._id === userId ? { ...u, isActive: res.data.isActive } : u));
      toast.success(res.data.message);
    } catch { toast.error('Failed to toggle status'); }
  };

  const handleDeleteBlog = async (blogId) => {
    if (!window.confirm('Delete this blog permanently?')) return;
    try {
      await blogAPI.delete(blogId);
      setBlogs(prev => prev.filter(b => b._id !== blogId));
      toast.success('Blog deleted');
    } catch { toast.error('Failed to delete blog'); }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    setSavingCat(true);
    try {
      const res = await categoryAPI.create(catForm);
      setCategories(prev => [...prev, res.data.data]);
      setCatForm({ name: '', description: '', color: '#6366f1', icon: '📝' });
      toast.success('Category created!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create category');
    } finally { setSavingCat(false); }
  };

  const handleDeleteCategory = async (catId) => {
    if (!window.confirm('Delete this category?')) return;
    try {
      await categoryAPI.delete(catId);
      setCategories(prev => prev.filter(c => c._id !== catId));
      toast.success('Category deleted');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete category');
    }
  };

  if (loading) return <div className="loading-page"><div className="spinner" /></div>;

  return (
    <div className="admin-page">
      <div className="admin-header">
        <div className="container">
          <h1>🛡️ Admin Dashboard</h1>
        </div>
      </div>

      <div className="container">
        {/* Tabs */}
        <div className="admin-tabs">
          {['overview', 'users', 'blogs', 'categories'].map(t => (
            <button key={t} className={`admin-tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>

        {/* Overview */}
        {tab === 'overview' && stats && (
          <div className="overview-tab">
            <div className="stats-grid">
              <div className="stat-card"><span className="stat-icon">👥</span><strong>{stats.stats.totalUsers}</strong><span>Users</span></div>
              <div className="stat-card"><span className="stat-icon">📝</span><strong>{stats.stats.totalBlogs}</strong><span>Total Blogs</span></div>
              <div className="stat-card"><span className="stat-icon">🚀</span><strong>{stats.stats.publishedBlogs}</strong><span>Published</span></div>
              <div className="stat-card"><span className="stat-icon">📋</span><strong>{stats.stats.draftBlogs}</strong><span>Drafts</span></div>
              <div className="stat-card"><span className="stat-icon">🗂️</span><strong>{stats.stats.totalCategories}</strong><span>Categories</span></div>
              <div className="stat-card"><span className="stat-icon">💬</span><strong>{stats.stats.totalComments}</strong><span>Comments</span></div>
            </div>

            <div className="overview-grid">
              <div className="admin-card">
                <h3>Recent Articles</h3>
                <table className="admin-table">
                  <thead><tr><th>Title</th><th>Author</th><th>Status</th></tr></thead>
                  <tbody>
                    {stats.recentBlogs.map(b => (
                      <tr key={b._id}>
                        <td><Link to={`/blog/${b.slug}`}>{b.title.substring(0, 40)}...</Link></td>
                        <td>{b.author?.username}</td>
                        <td><span className={`status-badge ${b.status}`}>{b.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="admin-card">
                <h3>Top Articles by Views</h3>
                <table className="admin-table">
                  <thead><tr><th>Title</th><th>Views</th></tr></thead>
                  <tbody>
                    {stats.topBlogs.map(b => (
                      <tr key={b._id}>
                        <td><Link to={`/blog/${b.slug}`}>{b.title.substring(0, 35)}...</Link></td>
                        <td>👁 {b.views}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Users */}
        {tab === 'users' && (
          <div className="admin-card">
            <h3>All Users ({users.length})</h3>
            <table className="admin-table">
              <thead>
                <tr><th>User</th><th>Email</th><th>Role</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="table-avatar">{u.username[0].toUpperCase()}</div>
                        {u.username}
                      </div>
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{u.email}</td>
                    <td>
                      <select
                        className="role-select"
                        value={u.role}
                        onChange={e => handleRoleChange(u._id, e.target.value)}
                      >
                        <option value="user">User</option>
                        <option value="author">Author</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td>
                      <span className={`status-badge ${u.isActive ? 'published' : 'draft'}`}>
                        {u.isActive ? 'Active' : 'Banned'}
                      </span>
                    </td>
                    <td>
                      <button className="btn btn-sm btn-secondary" onClick={() => handleToggleUser(u._id)}>
                        {u.isActive ? '🚫 Ban' : '✓ Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Blogs */}
        {tab === 'blogs' && (
          <div className="admin-card">
            <h3>All Articles ({blogs.length})</h3>
            <table className="admin-table">
              <thead>
                <tr><th>Title</th><th>Author</th><th>Category</th><th>Status</th><th>Views</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {blogs.map(b => (
                  <tr key={b._id}>
                    <td style={{ maxWidth: 220 }}>
                      <Link to={`/blog/${b.slug}`} style={{ color: 'var(--accent)' }}>
                        {b.title.substring(0, 40)}{b.title.length > 40 ? '...' : ''}
                      </Link>
                    </td>
                    <td>{b.author?.username}</td>
                    <td>{b.category?.name || '—'}</td>
                    <td><span className={`status-badge ${b.status}`}>{b.status}</span></td>
                    <td>{b.views}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <Link to={`/edit/${b._id}`} className="btn btn-sm btn-secondary">Edit</Link>
                        <button className="btn btn-sm btn-danger" onClick={() => handleDeleteBlog(b._id)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Categories */}
        {tab === 'categories' && (
          <div className="categories-admin">
            <div className="admin-card">
              <h3>Create Category</h3>
              <form onSubmit={handleCreateCategory} className="cat-form">
                <div className="form-row-3">
                  <div className="form-group">
                    <label className="form-label">Name</label>
                    <input type="text" className="form-input" value={catForm.name}
                      onChange={e => setCatForm(f => ({ ...f, name: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Icon (emoji)</label>
                    <input type="text" className="form-input" value={catForm.icon}
                      onChange={e => setCatForm(f => ({ ...f, icon: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Color</label>
                    <input type="color" className="form-input color-input" value={catForm.color}
                      onChange={e => setCatForm(f => ({ ...f, color: e.target.value }))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <input type="text" className="form-input" value={catForm.description}
                    onChange={e => setCatForm(f => ({ ...f, description: e.target.value }))} />
                </div>
                <button type="submit" className="btn btn-primary" disabled={savingCat}>
                  {savingCat ? 'Creating...' : '+ Create Category'}
                </button>
              </form>
            </div>

            <div className="admin-card">
              <h3>All Categories ({categories.length})</h3>
              <div className="categories-list">
                {categories.map(c => (
                  <div key={c._id} className="category-row">
                    <span className="cat-row-icon" style={{ background: `${c.color}22`, color: c.color }}>{c.icon}</span>
                    <div>
                      <strong>{c.name}</strong>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{c.blogCount || 0} articles</p>
                    </div>
                    <button className="btn btn-sm btn-danger" onClick={() => handleDeleteCategory(c._id)} style={{ marginLeft: 'auto' }}>
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
