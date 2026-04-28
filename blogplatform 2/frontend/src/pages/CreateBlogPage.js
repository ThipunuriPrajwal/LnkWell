import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { blogAPI, categoryAPI } from '../api';
import './BlogFormPage.css';

// Shared form used by both Create and Edit
function BlogForm({ initialData, onSubmit, submitting }) {
  const [form, setForm] = useState({
    title: '',
    content: '',
    category: '',
    tags: '',
    status: 'draft',
    featured: false,
    ...initialData
  });
  const [categories, setCategories] = useState([]);
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(initialData?.coverImage || '');
  const [tab, setTab] = useState('write'); // 'write' | 'preview'

  useEffect(() => {
    categoryAPI.getAll().then(res => setCategories(res.data.data)).catch(() => {});
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(f => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleImage = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImage(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) { toast.error('Title is required'); return; }
    if (!form.content.trim()) { toast.error('Content is required'); return; }
    if (!form.category) { toast.error('Please select a category'); return; }

    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    if (image) fd.append('coverImage', image);
    onSubmit(fd);
  };

  const apiBase = 'http://localhost:5000';
  const coverPreview = preview?.startsWith('blob:') ? preview
    : preview?.startsWith('/uploads') ? `${apiBase}${preview}` : preview;

  return (
    <form className="blog-form" onSubmit={handleSubmit}>
      <div className="blog-form-layout">
        {/* Main */}
        <div className="blog-form-main">
          <input
            type="text"
            name="title"
            placeholder="Your article title..."
            className="title-input"
            value={form.title}
            onChange={handleChange}
            required
          />

          {/* Tabs */}
          <div className="editor-tabs">
            <button type="button" className={`editor-tab ${tab === 'write' ? 'active' : ''}`} onClick={() => setTab('write')}>
              ✏️ Write
            </button>
            <button type="button" className={`editor-tab ${tab === 'preview' ? 'active' : ''}`} onClick={() => setTab('preview')}>
              👁 Preview
            </button>
            <span className="editor-hint">Markdown supported</span>
          </div>

          {tab === 'write' ? (
            <textarea
              name="content"
              className="content-editor"
              placeholder={`Write your article in Markdown...\n\n# Heading\n## Subheading\n\n**Bold** and *italic* text\n\n- List item\n\n\`\`\`javascript\nconst code = 'block';\n\`\`\``}
              value={form.content}
              onChange={handleChange}
              rows={24}
            />
          ) : (
            <div className="prose preview-pane">
              {form.content
                ? <div dangerouslySetInnerHTML={{ __html: renderMarkdownPreview(form.content) }} />
                : <p style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>Nothing to preview yet...</p>
              }
            </div>
          )}
        </div>

        {/* Sidebar */}
        <aside className="blog-form-sidebar">
          {/* Publish */}
          <div className="sidebar-card">
            <h3>Publish</h3>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select name="status" className="form-input" value={form.status} onChange={handleChange}>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>
            <label className="checkbox-label">
              <input type="checkbox" name="featured" checked={form.featured} onChange={handleChange} />
              ⭐ Mark as Featured
            </label>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={submitting} style={{ width: '100%' }}>
                {submitting ? 'Saving...' : form.status === 'published' ? '🚀 Publish' : '💾 Save Draft'}
              </button>
            </div>
          </div>

          {/* Category */}
          <div className="sidebar-card">
            <h3>Category</h3>
            <select name="category" className="form-input" value={form.category} onChange={handleChange} required>
              <option value="">Select category...</option>
              {categories.map(c => (
                <option key={c._id} value={c._id}>{c.icon} {c.name}</option>
              ))}
            </select>
          </div>

          {/* Tags */}
          <div className="sidebar-card">
            <h3>Tags</h3>
            <input
              type="text"
              name="tags"
              className="form-input"
              placeholder="javascript, react, web"
              value={form.tags}
              onChange={handleChange}
            />
            <p className="sidebar-hint">Comma-separated tags</p>
          </div>

          {/* Cover Image */}
          <div className="sidebar-card">
            <h3>Cover Image</h3>
            {coverPreview && (
              <img src={coverPreview} alt="Cover preview" className="cover-preview" />
            )}
            <label className="upload-btn">
              📷 {coverPreview ? 'Change Image' : 'Upload Image'}
              <input type="file" accept="image/*" onChange={handleImage} style={{ display: 'none' }} />
            </label>
            <p className="sidebar-hint">Max 5MB. JPG, PNG, WebP</p>
          </div>
        </aside>
      </div>
    </form>
  );
}

// Simple markdown-to-HTML for preview (basic)
function renderMarkdownPreview(md) {
  return md
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>)/gs, '<ul>$1</ul>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/^(.+)$/gm, (line) => line.startsWith('<') ? line : `<p>${line}</p>`);
}

// ─── Create Blog Page ───────────────────────────────
export function CreateBlogPage() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (fd) => {
    setSubmitting(true);
    try {
      const res = await blogAPI.create(fd);
      toast.success('Article created!');
      navigate(`/blog/${res.data.data.slug}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create article');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="blog-form-page">
      <div className="container">
        <div className="page-header">
          <h1>✏️ New Article</h1>
          <p>Share your ideas with the world</p>
        </div>
        <BlogForm onSubmit={handleSubmit} submitting={submitting} />
      </div>
    </div>
  );
}

// ─── Edit Blog Page ──────────────────────────────────
export function EditBlogPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [blog, setBlog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    // We need to fetch by ID - use a workaround via getUserBlogs or direct fetch
    // For simplicity, we'll get blogs and find by id from profile
    const fetchBlog = async () => {
      try {
        // Fetch directly by slug won't work here since we have id
        // Use the update endpoint implicitly by fetching from admin or user blogs
        // Best approach: add a GET /api/blogs/id/:id endpoint
        // For now we fetch the blog list and find it — in production add a dedicated route
        const res = await fetch(`http://localhost:5000/api/blogs?limit=200`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
        const data = await res.json();
        const found = data.data?.find(b => b._id === id);
        if (found) {
          setBlog({ ...found, tags: found.tags?.join(', ') || '', category: found.category?._id || '' });
        } else {
          navigate('/');
        }
      } catch {
        navigate('/');
      } finally {
        setLoading(false);
      }
    };
    fetchBlog();
  }, [id, navigate]);

  const handleSubmit = async (fd) => {
    setSubmitting(true);
    try {
      const res = await blogAPI.update(id, fd);
      toast.success('Article updated!');
      navigate(`/blog/${res.data.data.slug}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update article');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="loading-page"><div className="spinner" /></div>;

  return (
    <div className="blog-form-page">
      <div className="container">
        <div className="page-header">
          <h1>✏️ Edit Article</h1>
          <p>Update your article</p>
        </div>
        {blog && <BlogForm initialData={blog} onSubmit={handleSubmit} submitting={submitting} />}
      </div>
    </div>
  );
}

export default CreateBlogPage;
