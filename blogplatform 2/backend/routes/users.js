const express = require('express');
const router = express.Router();
const {
  getUserProfile, updateProfile, toggleSaveBlog,
  getSavedBlogs, getAllUsers, updateUserRole, toggleUserStatus
} = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Public
router.get('/:username', getUserProfile);

// Private
router.put('/profile', protect, upload.single('avatar'), updateProfile);
router.post('/save/:blogId', protect, toggleSaveBlog);
router.get('/me/saved', protect, getSavedBlogs);

// Admin
router.get('/', protect, authorize('admin'), getAllUsers);
router.put('/:id/role', protect, authorize('admin'), updateUserRole);
router.put('/:id/toggle-status', protect, authorize('admin'), toggleUserStatus);

module.exports = router;
