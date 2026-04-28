import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import BlogCard from '../components/blog/BlogCard';
import { blogAPI, categoryAPI } from '../api';
import './HomePage.css';

export default function HomePage() {
  const [blogs, setBlogs] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [trending, setTrending] = useState([]);
  const [categories, setCategories] = useState([]);
  const [activeCategory, setActiveCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});

  useEffect(() => {
    const fetchInitial = async () => {
      try {
        const [catRes, trendRes, featuredRes] = await Promise.all([
          categoryAPI.getAll(),
          blogAPI.getTrending(),
          blogAPI.getAll({ featured: true, limit: 3 }),
        ]);
        setCategories(catRes.data.data);
        setTrending(trendRes.data.data);
        setFeatured(featuredRes.data.data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchInitial();
  }, []);

  useEffect(() => {
    const fetchBlogs = async () => {
      setLoading(true);
      try {
        const res = await blogAPI.getAll({
          page,
          limit: 9,
          category: activeCategory || undefined,
        });
        setBlogs(res.data.data);
        setPagination(res.data.pagination);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchBlogs();
  }, [page, activeCategory]);

  const handleCategoryFilter = (catId) => {
    setActiveCategory(catId);
    setPage(1);
  };

  return (
    <div className="home-page">
      {/* Hero */}
      <section className="hero">
        <div className="container">
          <div className="hero-content">
            <div className="hero-badge">✒ Welcome to Inkwell</div>
            <h1 className="hero-title">
              Ideas Worth<br /><em>Reading</em>
            </h1>
            <p className="hero-subtitle">
              Discover thoughtful articles on technology, design, science, and culture from writers who care about their craft.
            </p>
            <div className="hero-actions">
              <Link to="/register" className="btn btn-primary btn-lg">Start Writing</Link>
              <a href="#latest" className="btn btn-secondary btn-lg">Browse Articles</a>
            </div>
          </div>
        </div>
        <div className="hero-decoration" aria-hidden="true">
          <div className="deco-circle deco-1" />
          <div className="deco-circle deco-2" />
        </div>
      </section>

      {/* Featured */}
      {featured.length > 0 && (
        <section className="section">
          <div className="container">
            <div className="section-header">
              <h2 className="section-title">⭐ Featured</h2>
            </div>
            <div className="blog-grid">
              {featured.map((blog, i) => (
                <BlogCard key={blog._id} blog={blog} variant={i === 0 ? 'featured' : 'default'} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Categories */}
      {categories.length > 0 && (
        <section className="section categories-section">
          <div className="container">
            <div className="section-header">
              <h2 className="section-title">Browse by Topic</h2>
            </div>
            <div className="categories-grid">
              {categories.map(cat => (
                <Link
                  key={cat._id}
                  to={`/category/${cat.slug}`}
                  className="category-card"
                  style={{ '--cat-color': cat.color }}
                >
                  <span className="cat-icon">{cat.icon}</span>
                  <span className="cat-name">{cat.name}</span>
                  <span className="cat-count">{cat.blogCount} articles</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Trending */}
      {trending.length > 0 && (
        <section className="section trending-section">
          <div className="container">
            <div className="trending-layout">
              <div className="trending-main" id="latest">
                {/* Category filter tabs */}
                <div className="section-header">
                  <h2 className="section-title">Latest Articles</h2>
                </div>
                <div className="filter-tabs">
                  <button
                    className={`filter-tab ${!activeCategory ? 'active' : ''}`}
                    onClick={() => handleCategoryFilter('')}
                  >
                    All
                  </button>
                  {categories.map(cat => (
                    <button
                      key={cat._id}
                      className={`filter-tab ${activeCategory === cat._id ? 'active' : ''}`}
                      onClick={() => handleCategoryFilter(cat._id)}
                    >
                      {cat.icon} {cat.name}
                    </button>
                  ))}
                </div>

                {loading ? (
                  <div className="loading-page"><div className="spinner" /></div>
                ) : blogs.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-state-icon">📭</div>
                    <h3>No articles yet</h3>
                    <p>Be the first to write something!</p>
                  </div>
                ) : (
                  <>
                    <div className="blog-grid">
                      {blogs.map(blog => <BlogCard key={blog._id} blog={blog} />)}
                    </div>

                    {/* Pagination */}
                    {pagination.pages > 1 && (
                      <div className="pagination">
                        {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(p => (
                          <button
                            key={p}
                            className={`page-btn ${p === page ? 'active' : ''}`}
                            onClick={() => setPage(p)}
                          >
                            {p}
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Sidebar — Trending */}
              <aside className="trending-sidebar">
                <div className="sidebar-widget">
                  <h3 className="widget-title">🔥 Trending</h3>
                  <div className="trending-list">
                    {trending.map((blog, i) => (
                      <Link key={blog._id} to={`/blog/${blog.slug}`} className="trending-item">
                        <span className="trending-num">{String(i + 1).padStart(2, '0')}</span>
                        <div>
                          <p className="trending-title">{blog.title}</p>
                          <span className="trending-views">👁 {blog.views} views</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </aside>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
