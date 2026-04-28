// CategoryPage.js
import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { blogAPI, categoryAPI } from '../api';
import BlogCard from '../components/blog/BlogCard';

export function CategoryPage() {
  const { slug } = useParams();
  const [category, setCategory] = useState(null);
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      try {
        const catRes = await categoryAPI.getBySlug(slug);
        setCategory(catRes.data.data);
        const bRes = await blogAPI.getAll({ category: catRes.data.data._id, page, limit: 9 });
        setBlogs(bRes.data.data);
        setPagination(bRes.data.pagination);
      } catch (e) {
        console.error(e);
      } finally { setLoading(false); }
    };
    fetch();
  }, [slug, page]);

  return (
    <div style={{ padding: '48px 0 80px' }}>
      <div className="container">
        {category && (
          <div style={{ marginBottom: 36, textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: 12 }}>{category.icon}</div>
            <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '2.5rem', marginBottom: 8 }}>{category.name}</h1>
            {category.description && <p style={{ color: 'var(--text-muted)', maxWidth: 500, margin: '0 auto' }}>{category.description}</p>}
          </div>
        )}
        {loading ? (
          <div className="loading-page"><div className="spinner" /></div>
        ) : blogs.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📭</div>
            <h3>No articles in this category yet</h3>
          </div>
        ) : (
          <>
            <div className="blog-grid">
              {blogs.map(b => <BlogCard key={b._id} blog={b} />)}
            </div>
            {pagination.pages > 1 && (
              <div className="pagination">
                {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(p => (
                  <button key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => setPage(p)}>{p}</button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// SearchPage.js
export function SearchPage() {
  const [params] = [new URLSearchParams(window.location.search)];
  const q = params.get('q') || '';
  const tag = params.get('tag') || '';
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!q && !tag) return;
    setLoading(true);
    blogAPI.getAll({ search: q, tag, limit: 20 })
      .then(res => setBlogs(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [q, tag]);

  return (
    <div style={{ padding: '48px 0 80px' }}>
      <div className="container">
        <div style={{ marginBottom: 36 }}>
          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', marginBottom: 8 }}>
            {q ? `Results for "${q}"` : tag ? `#${tag}` : 'Search'}
          </h1>
          {!loading && <p style={{ color: 'var(--text-muted)' }}>{blogs.length} article{blogs.length !== 1 ? 's' : ''} found</p>}
        </div>
        {loading ? (
          <div className="loading-page"><div className="spinner" /></div>
        ) : blogs.length === 0 && (q || tag) ? (
          <div className="empty-state">
            <div className="empty-state-icon">🔍</div>
            <h3>No results found</h3>
            <p>Try a different search term</p>
          </div>
        ) : (
          <div className="blog-grid">
            {blogs.map(b => <BlogCard key={b._id} blog={b} />)}
          </div>
        )}
      </div>
    </div>
  );
}

// SavedBlogsPage.js
export function SavedBlogsPage() {
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { userAPI } = require('../api');
    userAPI.getSaved()
      .then(res => setBlogs(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div style={{ padding: '48px 0 80px' }}>
      <div className="container">
        <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', marginBottom: 32 }}>🔖 Saved Articles</h1>
        {loading ? (
          <div className="loading-page"><div className="spinner" /></div>
        ) : blogs.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🔖</div>
            <h3>No saved articles</h3>
            <p>Articles you save will appear here</p>
          </div>
        ) : (
          <div className="blog-grid">
            {blogs.map(b => <BlogCard key={b._id} blog={b} />)}
          </div>
        )}
      </div>
    </div>
  );
}

// NotFoundPage.js
export function NotFoundPage() {
  return (
    <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 40 }}>
      <div>
        <div style={{ fontSize: '5rem', marginBottom: 16 }}>404</div>
        <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', marginBottom: 12 }}>Page not found</h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: 28 }}>The page you're looking for doesn't exist.</p>
        <a href="/" className="btn btn-primary">← Back to Home</a>
      </div>
    </div>
  );
}

export default CategoryPage;
