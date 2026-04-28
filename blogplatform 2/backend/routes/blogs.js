const express = require('express');
const router = express.Router();
const {
  getBlogs, getBlogBySlug, createBlog, updateBlog, deleteBlog,
  toggleLike, getTrendingBlogs, getUserBlogs
} = require('../controllers/blogController');
const { protect, optionalAuth, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Public routes
router.get('/', optionalAuth, getBlogs);
router.get('/trending', getTrendingBlogs);
router.get('/user/:userId', optionalAuth, getUserBlogs);
router.get('/:slug', optionalAuth, getBlogBySlug);

// Protected routes
router.post('/', protect, authorize('author', 'admin'), upload.single('coverImage'), createBlog);
router.put('/:id', protect, upload.single('coverImage'), updateBlog);
router.delete('/:id', protect, deleteBlog);
router.post('/:id/like', protect, toggleLike);

module.exports = router;
