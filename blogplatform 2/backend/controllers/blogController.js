const Blog = require('../models/Blog');
const User = require('../models/User');
const Comment = require('../models/Comment');
const path = require('path');

// @desc    Get all published blogs with filters
// @route   GET /api/blogs
// @access  Public
exports.getBlogs = async (req, res) => {
  try {
    const { page = 1, limit = 10, category, tag, search, sort = '-createdAt', featured } = req.query;

    const query = { status: 'published' };

    if (category) query.category = category;
    if (tag) query.tags = { $in: [tag.toLowerCase()] };
    if (featured) query.featured = true;
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } },
        { excerpt: { $regex: search, $options: 'i' } }
      ];
    }

    const total = await Blog.countDocuments(query);
    const blogs = await Blog.find(query)
      .populate('author', 'username avatar')
      .populate('category', 'name slug color icon')
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: blogs,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit),
        limit: parseInt(limit)
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get single blog by slug
// @route   GET /api/blogs/:slug
// @access  Public
exports.getBlogBySlug = async (req, res) => {
  try {
    const blog = await Blog.findOne({ slug: req.params.slug, status: 'published' })
      .populate('author', 'username avatar bio')
      .populate('category', 'name slug color icon')
      .populate({
        path: 'comments',
        populate: {
          path: 'author',
          select: 'username avatar'
        },
        match: { parentComment: null },
        options: { sort: { createdAt: -1 } }
      });

    if (!blog) {
      return res.status(404).json({ success: false, message: 'Blog not found' });
    }

    // Increment view count
    await Blog.findByIdAndUpdate(blog._id, { $inc: { views: 1 } });

    res.json({ success: true, data: blog });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Create blog
// @route   POST /api/blogs
// @access  Private (Author/Admin)
exports.createBlog = async (req, res) => {
  try {
    const { title, content, category, tags, status, featured } = req.body;

    let coverImage = '';
    if (req.file) {
      coverImage = `/uploads/${req.file.filename}`;
    }

    // Parse tags - can be comma-separated string or array
    let parsedTags = [];
    if (tags) {
      parsedTags = typeof tags === 'string'
        ? tags.split(',').map(t => t.trim().toLowerCase()).filter(Boolean)
        : tags.map(t => t.toLowerCase());
    }

    const blog = await Blog.create({
      title,
      content,
      category,
      tags: parsedTags,
      status: status || 'draft',
      featured: featured || false,
      coverImage,
      author: req.user._id
    });

    await blog.populate('author', 'username avatar');
    await blog.populate('category', 'name slug color');

    res.status(201).json({ success: true, data: blog });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Update blog
// @route   PUT /api/blogs/:id
// @access  Private (Owner/Admin)
exports.updateBlog = async (req, res) => {
  try {
    let blog = await Blog.findById(req.params.id);

    if (!blog) {
      return res.status(404).json({ success: false, message: 'Blog not found' });
    }

    // Check ownership
    if (blog.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this blog' });
    }

    const updates = { ...req.body };

    if (req.file) {
      updates.coverImage = `/uploads/${req.file.filename}`;
    }

    if (updates.tags && typeof updates.tags === 'string') {
      updates.tags = updates.tags.split(',').map(t => t.trim().toLowerCase()).filter(Boolean);
    }

    blog = await Blog.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true
    })
      .populate('author', 'username avatar')
      .populate('category', 'name slug color');

    res.json({ success: true, data: blog });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Delete blog
// @route   DELETE /api/blogs/:id
// @access  Private (Owner/Admin)
exports.deleteBlog = async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);

    if (!blog) {
      return res.status(404).json({ success: false, message: 'Blog not found' });
    }

    if (blog.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this blog' });
    }

    // Delete associated comments
    await Comment.deleteMany({ blog: req.params.id });

    await blog.deleteOne();

    res.json({ success: true, message: 'Blog deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Like/Unlike blog
// @route   POST /api/blogs/:id/like
// @access  Private
exports.toggleLike = async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);

    if (!blog) {
      return res.status(404).json({ success: false, message: 'Blog not found' });
    }

    const userId = req.user._id.toString();
    const likeIndex = blog.likes.findIndex(id => id.toString() === userId);

    if (likeIndex > -1) {
      blog.likes.splice(likeIndex, 1); // Unlike
    } else {
      blog.likes.push(req.user._id); // Like
    }

    await blog.save();

    res.json({
      success: true,
      liked: likeIndex === -1,
      likeCount: blog.likes.length
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get trending blogs (most viewed last 7 days)
// @route   GET /api/blogs/trending
// @access  Public
exports.getTrendingBlogs = async (req, res) => {
  try {
    const blogs = await Blog.find({ status: 'published' })
      .populate('author', 'username avatar')
      .populate('category', 'name slug color')
      .sort({ views: -1, likes: -1 })
      .limit(5);

    res.json({ success: true, data: blogs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get author's blogs
// @route   GET /api/blogs/user/:userId
// @access  Public
exports.getUserBlogs = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const query = { author: req.params.userId };

    // Only show own drafts or published to others
    if (req.user && req.user._id.toString() === req.params.userId) {
      if (status) query.status = status;
    } else {
      query.status = 'published';
    }

    const total = await Blog.countDocuments(query);
    const blogs = await Blog.find(query)
      .populate('author', 'username avatar')
      .populate('category', 'name slug color')
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: blogs,
      pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit) }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
