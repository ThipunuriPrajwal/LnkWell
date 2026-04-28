import React from 'react';
import { Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import './BlogCard.css';

export default function BlogCard({ blog, variant = 'default' }) {
  if (!blog) return null;

  const timeAgo = formatDistanceToNow(new Date(blog.createdAt), { addSuffix: true });
  const apiBase = 'http://localhost:5000';

  return (
    <article className={`blog-card ${variant}`}>
      {/* Cover image */}
      {blog.coverImage && (
        <Link to={`/blog/${blog.slug}`} className="blog-card-img-wrap">
          <img
            src={blog.coverImage.startsWith('/uploads') ? `${apiBase}${blog.coverImage}` : blog.coverImage}
            alt={blog.title}
            className="blog-card-img"
          />
        </Link>
      )}

      <div className="blog-card-body">
        {/* Category + Tags */}
        <div className="blog-card-meta-top">
          {blog.category && (
            <Link
              to={`/category/${blog.category.slug}`}
              className="category-badge"
              style={{ background: `${blog.category.color}22`, color: blog.category.color, borderColor: `${blog.category.color}44` }}
            >
              {blog.category.icon} {blog.category.name}
            </Link>
          )}
          {blog.featured && <span className="featured-badge">⭐ Featured</span>}
        </div>

        {/* Title */}
        <Link to={`/blog/${blog.slug}`} className="blog-card-title-link">
          <h3 className="blog-card-title">{blog.title}</h3>
        </Link>

        {/* Excerpt */}
        {blog.excerpt && (
          <p className="blog-card-excerpt">{blog.excerpt.substring(0, 140)}...</p>
        )}

        {/* Footer */}
        <div className="blog-card-footer">
          <div className="blog-card-author">
            {blog.author?.avatar
              ? <img src={`${apiBase}${blog.author.avatar}`} alt={blog.author.username} className="author-avatar-sm" />
              : <div className="author-avatar-placeholder">{blog.author?.username?.[0]?.toUpperCase()}</div>
            }
            <div>
              <Link to={`/profile/${blog.author?.username}`} className="author-name">
                {blog.author?.username}
              </Link>
              <div className="blog-card-time">{timeAgo}</div>
            </div>
          </div>

          <div className="blog-card-stats">
            <span title="Read time">⏱ {blog.readTime || 1}m</span>
            <span title="Views">👁 {blog.views || 0}</span>
            <span title="Likes">❤️ {blog.likes?.length || 0}</span>
          </div>
        </div>

        {/* Tags */}
        {blog.tags?.length > 0 && (
          <div className="blog-card-tags">
            {blog.tags.slice(0, 3).map(tag => (
              <Link key={tag} to={`/search?tag=${tag}`} className="tag">#{tag}</Link>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
