import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { userAPI, blogAPI, adminAPI } from '../api';
import { useAuth } from '../context/AuthContext';
import BlogCard from '../components/blog/BlogCard';
import './ProfilePage.css';

export default function ProfilePage() {
  const { username } = useParams();
  const { user: currentUser, updateUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('published');
  const [authorReasonModal, setAuthorReasonModal] = useState(false);
  const [authorReason, setAuthorReason] = useState('');
  const [submittingRequest, setSubmittingRequest] = useState(false);

  const apiBase = 'http://localhost:5000';
  const isOwn = currentUser?.username === username;

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      try {
        const [pRes, bRes] = await Promise.all([
          userAPI.getProfile(username),
          blogAPI.getAll({ limit: 50 })
        ]);
        setProfile(pRes.data.user);
        const authorBlogs = bRes.data.data.filter(b => b.author?.username === username);
        setBlogs(authorBlogs);
      } catch {
        setProfile(null);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [username]);

  const handleAuthorRequest = async () => {
    if (!authorReason.trim()) { toast.error('Please provide a reason'); return; }
    setSubmittingRequest(true);
    try {
      const res = await adminAPI.submitAuthorRequest(authorReason);
      toast.success(res.data.message);
      // Update local user context with new authorRequest status
      updateUser({ ...currentUser, authorRequest: res.data.authorRequest });
      setAuthorReasonModal(false);
      setAuthorReason('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Request failed');
    } finally {
      setSubmittingRequest(false);
    }
  };

  if (loading) return <div className="loading-page"><div className="spinner" /></div>;
  if (!profile) return (
    <div className="container" style={{ padding: '80px 24px', textAlign: 'center' }}>
      <h2>User not found</h2>
    </div>
  );

  const avatarSrc = profile.avatar ? `${apiBase}${profile.avatar}` : null;

  // Check current user's authorRequest status
  const arStatus = currentUser?.authorRequest?.status;
  const showBecomeAuthor = isOwn
    && currentUser?.role === 'user'
    && arStatus !== 'pending'
    && arStatus !== 'approved';

  return (
    <div className="profile-page">
      {/* Profile Header */}
      <div className="profile-header">
        <div className="container">
          <div className="profile-header-inner">
            <div className="profile-avatar-wrap">
              {avatarSrc
                ? <img src={avatarSrc} alt={profile.username} className="profile-avatar" />
                : <div className="profile-avatar-fallback">{profile.username[0].toUpperCase()}</div>
              }
            </div>
            <div className="profile-info">
              <div className="profile-name-row">
                <h1 className="profile-name">{profile.username}</h1>
                <span className={`profile-role ${profile.role}`}>{profile.role}</span>
              </div>
              {profile.bio && <p className="profile-bio">{profile.bio}</p>}
              <div className="profile-stats">
                <div className="stat"><strong>{profile.blogCount || blogs.length}</strong><span>Articles</span></div>
                <div className="stat"><strong>{profile.followers?.length || 0}</strong><span>Followers</span></div>
                <div className="stat"><strong>{profile.following?.length || 0}</strong><span>Following</span></div>
              </div>
              {profile.social && (
                <div className="profile-socials">
                  {profile.social.twitter && (
                    <a href={`https://twitter.com/${profile.social.twitter}`} target="_blank" rel="noopener noreferrer" className="social-link">🐦 @{profile.social.twitter}</a>
                  )}
                  {profile.social.github && (
                    <a href={`https://github.com/${profile.social.github}`} target="_blank" rel="noopener noreferrer" className="social-link">💻 {profile.social.github}</a>
                  )}
                  {profile.website && (
                    <a href={profile.website} target="_blank" rel="noopener noreferrer" className="social-link">🌐 Website</a>
                  )}
                </div>
              )}

              {/* Pending author request banner */}
              {isOwn && arStatus === 'pending' && (
                <div className="author-request-banner pending">
                  <span>⏳</span>
                  <div>
                    <strong>Author request pending</strong>
                    <p>An admin will review your application soon.</p>
                  </div>
                </div>
              )}
              {isOwn && arStatus === 'rejected' && (
                <div className="author-request-banner rejected">
                  <span>❌</span>
                  <div>
                    <strong>Author request rejected</strong>
                    {currentUser?.authorRequest?.adminNote && (
                      <p>Admin note: {currentUser.authorRequest.adminNote}</p>
                    )}
                    <button className="btn btn-sm btn-outline" style={{ marginTop: 8 }}
                      onClick={() => setAuthorReasonModal(true)}>
                      Re-apply
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="profile-header-actions">
              {isOwn && <Link to="/profile/edit" className="btn btn-secondary">⚙️ Edit Profile</Link>}
              {showBecomeAuthor && (
                <button className="btn btn-primary" onClick={() => setAuthorReasonModal(true)}>
                  ✍️ Become an Author
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Blogs */}
      <div className="container" style={{ padding: '40px 24px 80px' }}>
        {isOwn && (
          <div className="profile-tabs">
            <button className={`profile-tab ${tab === 'published' ? 'active' : ''}`} onClick={() => setTab('published')}>
              Published ({blogs.filter(b => b.status === 'published').length})
            </button>
            <button className={`profile-tab ${tab === 'draft' ? 'active' : ''}`} onClick={() => setTab('draft')}>
              Drafts ({blogs.filter(b => b.status === 'draft').length})
            </button>
          </div>
        )}

        {blogs.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📝</div>
            <h3>No articles yet</h3>
            {isOwn && currentUser?.role === 'author' && (
              <Link to="/create" className="btn btn-primary" style={{ marginTop: 12 }}>
                Write your first article
              </Link>
            )}
          </div>
        ) : (
          <div className="blog-grid">
            {blogs
              .filter(b => isOwn ? b.status === tab : b.status === 'published')
              .map(b => <BlogCard key={b._id} blog={b} />)
            }
          </div>
        )}
      </div>

      {/* ── Author Request Modal ── */}
      {authorReasonModal && (
        <div className="modal-overlay" onClick={() => setAuthorReasonModal(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>✍️ Become an Author</h2>
              <button className="modal-close" onClick={() => setAuthorReasonModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 16 }}>
                Tell us a bit about yourself and why you'd like to write on Inkwell. An admin will review your request.
              </p>
              <div className="form-group">
                <label className="form-label">Your reason</label>
                <textarea
                  className="form-input"
                  rows={4}
                  placeholder="e.g. I have 5 years of experience writing about web development and want to share my knowledge…"
                  value={authorReason}
                  onChange={e => setAuthorReason(e.target.value)}
                  autoFocus
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setAuthorReasonModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAuthorRequest} disabled={submittingRequest || !authorReason.trim()}>
                {submittingRequest ? 'Submitting…' : '📨 Submit Request'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ProfilePage() {
  const { username } = useParams();
  const { user: currentUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('published');

  const apiBase = 'http://localhost:5000';
  const isOwn = currentUser?.username === username;

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      try {
        const [pRes, bRes] = await Promise.all([
          userAPI.getProfile(username),
          blogAPI.getAll({ limit: 50 }) // fetch all and filter by author
        ]);
        setProfile(pRes.data.user);
        // Filter by author username - ideally use getUserBlogs endpoint
        const authorBlogs = bRes.data.data.filter(
          b => b.author?.username === username
        );
        setBlogs(authorBlogs);
      } catch {
        setProfile(null);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [username]);

  if (loading) return <div className="loading-page"><div className="spinner" /></div>;
  if (!profile) return (
    <div className="container" style={{ padding: '80px 24px', textAlign: 'center' }}>
      <h2>User not found</h2>
    </div>
  );

  const avatarSrc = profile.avatar ? `${apiBase}${profile.avatar}` : null;

  return (
    <div className="profile-page">
      {/* Profile Header */}
      <div className="profile-header">
        <div className="container">
          <div className="profile-header-inner">
            <div className="profile-avatar-wrap">
              {avatarSrc
                ? <img src={avatarSrc} alt={profile.username} className="profile-avatar" />
                : <div className="profile-avatar-fallback">{profile.username[0].toUpperCase()}</div>
              }
            </div>
            <div className="profile-info">
              <div className="profile-name-row">
                <h1 className="profile-name">{profile.username}</h1>
                <span className={`profile-role ${profile.role}`}>{profile.role}</span>
              </div>
              {profile.bio && <p className="profile-bio">{profile.bio}</p>}
              <div className="profile-stats">
                <div className="stat">
                  <strong>{profile.blogCount || blogs.length}</strong>
                  <span>Articles</span>
                </div>
                <div className="stat">
                  <strong>{profile.followers?.length || 0}</strong>
                  <span>Followers</span>
                </div>
                <div className="stat">
                  <strong>{profile.following?.length || 0}</strong>
                  <span>Following</span>
                </div>
              </div>
              {profile.social && (
                <div className="profile-socials">
                  {profile.social.twitter && (
                    <a href={`https://twitter.com/${profile.social.twitter}`} target="_blank" rel="noopener noreferrer" className="social-link">
                      🐦 @{profile.social.twitter}
                    </a>
                  )}
                  {profile.social.github && (
                    <a href={`https://github.com/${profile.social.github}`} target="_blank" rel="noopener noreferrer" className="social-link">
                      💻 {profile.social.github}
                    </a>
                  )}
                  {profile.website && (
                    <a href={profile.website} target="_blank" rel="noopener noreferrer" className="social-link">
                      🌐 Website
                    </a>
                  )}
                </div>
              )}
            </div>
            {isOwn && (
              <Link to="/profile/edit" className="btn btn-secondary">
                ⚙️ Edit Profile
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Blogs */}
      <div className="container" style={{ padding: '40px 24px 80px' }}>
        {/* Tabs for own profile */}
        {isOwn && (
          <div className="profile-tabs">
            <button className={`profile-tab ${tab === 'published' ? 'active' : ''}`} onClick={() => setTab('published')}>
              Published ({blogs.filter(b => b.status === 'published').length})
            </button>
            <button className={`profile-tab ${tab === 'draft' ? 'active' : ''}`} onClick={() => setTab('draft')}>
              Drafts ({blogs.filter(b => b.status === 'draft').length})
            </button>
          </div>
        )}

        {blogs.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📝</div>
            <h3>No articles yet</h3>
            {isOwn && (
              <Link to="/create" className="btn btn-primary" style={{ marginTop: 12 }}>
                Write your first article
              </Link>
            )}
          </div>
        ) : (
          <div className="blog-grid">
            {blogs
              .filter(b => isOwn ? b.status === tab : b.status === 'published')
              .map(b => <BlogCard key={b._id} blog={b} />)
            }
          </div>
        )}
      </div>
    </div>
  );
}
