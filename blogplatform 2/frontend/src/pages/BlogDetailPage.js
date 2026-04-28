import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { formatDistanceToNow, format } from 'date-fns';
import { toast } from 'react-toastify';
import { blogAPI, commentAPI, userAPI } from '../api';
import { useAuth } from '../context/AuthContext';
import './BlogDetailPage.css';

export default function BlogDetailPage() {
  const { slug } = useParams();
  const { user, isLoggedIn } = useAuth();
  const navigate = useNavigate();

  const [blog, setBlog] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [saved, setSaved] = useState(false);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [replyTo, setReplyTo] = useState(null);

  const apiBase = 'http://localhost:5000';

  useEffect(() => {
    const fetchBlog = async () => {
      try {
        const res = await blogAPI.getBySlug(slug);
        const b = res.data.data;
        setBlog(b);
        setLikeCount(b.likes?.length || 0);
        if (user) setLiked(b.likes?.some(id => id === user._id || id?._id === user._id));

        // Load comments
        const cRes = await commentAPI.getByBlog(b._id);
        setComments(cRes.data.data);
      } catch {
        navigate('/404');
      } finally {
        setLoading(false);
      }
    };
    fetchBlog();
  }, [slug, user, navigate]);

  const handleLike = async () => {
    if (!isLoggedIn) { toast.info('Sign in to like articles'); return; }
    try {
      const res = await blogAPI.toggleLike(blog._id);
      setLiked(res.data.liked);
      setLikeCount(res.data.likeCount);
    } catch { toast.error('Failed to update like'); }
  };

  const handleSave = async () => {
    if (!isLoggedIn) { toast.info('Sign in to save articles'); return; }
    try {
      const res = await userAPI.toggleSave(blog._id);
      setSaved(res.data.saved);
      toast.success(res.data.saved ? 'Article saved!' : 'Removed from saved');
    } catch { toast.error('Failed to save'); }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this article permanently?')) return;
    try {
      await blogAPI.delete(blog._id);
      toast.success('Article deleted');
      navigate('/');
    } catch { toast.error('Failed to delete'); }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setSubmitting(true);
    try {
      const res = await commentAPI.add(blog._id, {
        content: comment,
        parentComment: replyTo?._id || null
      });
      if (replyTo) {
        setComments(prev => prev.map(c =>
          c._id === replyTo._id
            ? { ...c, replies: [...(c.replies || []), res.data.data] }
            : c
        ));
      } else {
        setComments(prev => [res.data.data, ...prev]);
      }
      setComment('');
      setReplyTo(null);
      toast.success('Comment posted!');
    } catch { toast.error('Failed to post comment'); }
    finally { setSubmitting(false); }
  };

  const handleDeleteComment = async (commentId, parentId = null) => {
    if (!window.confirm('Delete this comment?')) return;
    try {
      await commentAPI.delete(commentId);
      if (parentId) {
        setComments(prev => prev.map(c =>
          c._id === parentId
            ? { ...c, replies: c.replies.filter(r => r._id !== commentId) }
            : c
        ));
      } else {
        setComments(prev => prev.filter(c => c._id !== commentId));
      }
      toast.success('Comment deleted');
    } catch { toast.error('Failed to delete comment'); }
  };

  if (loading) return <div className="loading-page"><div className="spinner" /></div>;
  if (!blog) return null;

  const canEdit = user && (user._id === blog.author?._id || user.role === 'admin');
  const coverSrc = blog.coverImage?.startsWith('/uploads') ? `${apiBase}${blog.coverImage}` : blog.coverImage;

  return (
    <div className="blog-detail-page">
      {/* Hero */}
      <header className="blog-hero">
        {blog.coverImage && (
          <div className="blog-hero-img">
            <img src={coverSrc} alt={blog.title} />
            <div className="blog-hero-overlay" />
          </div>
        )}
        <div className="container">
          <div className="blog-hero-content">
            {blog.category && (
              <Link
                to={`/category/${blog.category.slug}`}
                className="category-badge"
                style={{ background: `${blog.category.color}22`, color: blog.category.color, borderColor: `${blog.category.color}66` }}
              >
                {blog.category.icon} {blog.category.name}
              </Link>
            )}
            <h1 className="blog-title">{blog.title}</h1>
            <div className="blog-meta">
              <div className="blog-author-info">
                {blog.author?.avatar
                  ? <img src={`${apiBase}${blog.author.avatar}`} alt={blog.author.username} className="author-avatar" />
                  : <div className="author-avatar-fallback">{blog.author?.username?.[0]?.toUpperCase()}</div>
                }
                <div>
                  <Link to={`/profile/${blog.author?.username}`} className="author-link">
                    {blog.author?.username}
                  </Link>
                  <div className="blog-meta-details">
                    <span>{format(new Date(blog.createdAt), 'MMM d, yyyy')}</span>
                    <span>·</span>
                    <span>⏱ {blog.readTime} min read</span>
                    <span>·</span>
                    <span>👁 {blog.views} views</span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="blog-actions">
                <button className={`action-btn ${liked ? 'liked' : ''}`} onClick={handleLike} title="Like">
                  {liked ? '❤️' : '🤍'} {likeCount}
                </button>
                <button className={`action-btn ${saved ? 'saved' : ''}`} onClick={handleSave} title="Save">
                  {saved ? '🔖' : '📑'}
                </button>
                {canEdit && (
                  <>
                    <Link to={`/edit/${blog._id}`} className="action-btn">✏️ Edit</Link>
                    <button className="action-btn danger" onClick={handleDelete}>🗑️ Delete</button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="blog-content-wrapper">
        <div className="container-narrow">
          {/* Tags */}
          {blog.tags?.length > 0 && (
            <div className="blog-tags">
              {blog.tags.map(tag => (
                <Link key={tag} to={`/search?tag=${tag}`} className="tag">#{tag}</Link>
              ))}
            </div>
          )}

          {/* Markdown Content */}
          <div className="prose blog-prose">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {blog.content}
            </ReactMarkdown>
          </div>

          <div className="divider" />

          {/* Comments */}
          <section className="comments-section">
            <h2 className="comments-title">💬 {comments.length} Comments</h2>

            {/* Comment form */}
            {isLoggedIn ? (
              <form className="comment-form" onSubmit={handleComment}>
                {replyTo && (
                  <div className="reply-indicator">
                    Replying to <strong>{replyTo.author?.username}</strong>
                    <button type="button" onClick={() => setReplyTo(null)}>✕ Cancel</button>
                  </div>
                )}
                <textarea
                  className="form-input"
                  placeholder={replyTo ? `Reply to ${replyTo.author?.username}...` : 'Share your thoughts...'}
                  value={comment}
                  onChange={e => setComment(e.target.value)}
                  rows={3}
                />
                <button className="btn btn-primary" type="submit" disabled={submitting || !comment.trim()}>
                  {submitting ? 'Posting...' : 'Post Comment'}
                </button>
              </form>
            ) : (
              <div className="comment-login-prompt">
                <Link to="/login" className="btn btn-outline">Sign in to comment</Link>
              </div>
            )}

            {/* Comments list */}
            <div className="comments-list">
              {comments.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">💬</div>
                  <h3>No comments yet</h3>
                  <p>Be the first to share your thoughts!</p>
                </div>
              ) : (
                comments.map(c => (
                  <CommentItem
                    key={c._id}
                    comment={c}
                    user={user}
                    onDelete={(id) => handleDeleteComment(id)}
                    onReply={(c) => { setReplyTo(c); document.querySelector('.comment-form textarea')?.focus(); }}
                    onDeleteReply={(replyId, parentId) => handleDeleteComment(replyId, parentId)}
                  />
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function CommentItem({ comment, user, onDelete, onReply, onDeleteReply }) {
  const apiBase = 'http://localhost:5000';
  const canDelete = user && (user._id === comment.author?._id || user.role === 'admin');

  return (
    <div className="comment-item">
      <div className="comment-avatar">
        {comment.author?.avatar
          ? <img src={`${apiBase}${comment.author.avatar}`} alt={comment.author.username} />
          : <div className="comment-avatar-fallback">{comment.author?.username?.[0]?.toUpperCase()}</div>
        }
      </div>
      <div className="comment-body">
        <div className="comment-header">
          <strong>{comment.author?.username}</strong>
          <span className="comment-time">
            {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
          </span>
          {comment.isEdited && <span className="edited-badge">edited</span>}
        </div>
        <p className="comment-content">{comment.content}</p>
        <div className="comment-actions-row">
          <button className="comment-action" onClick={() => onReply(comment)}>↩ Reply</button>
          {canDelete && (
            <button className="comment-action danger" onClick={() => onDelete(comment._id)}>Delete</button>
          )}
        </div>

        {/* Replies */}
        {comment.replies?.length > 0 && (
          <div className="replies-list">
            {comment.replies.map(reply => (
              <div key={reply._id} className="comment-item reply">
                <div className="comment-avatar small">
                  {reply.author?.avatar
                    ? <img src={`${apiBase}${reply.author.avatar}`} alt={reply.author.username} />
                    : <div className="comment-avatar-fallback small">{reply.author?.username?.[0]?.toUpperCase()}</div>
                  }
                </div>
                <div className="comment-body">
                  <div className="comment-header">
                    <strong>{reply.author?.username}</strong>
                    <span className="comment-time">
                      {formatDistanceToNow(new Date(reply.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                  <p className="comment-content">{reply.content}</p>
                  {user && (user._id === reply.author?._id || user.role === 'admin') && (
                    <button className="comment-action danger" onClick={() => onDeleteReply(reply._id, comment._id)}>Delete</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
