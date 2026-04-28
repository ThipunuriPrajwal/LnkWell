const express = require('express');
const router = express.Router();
const {
  getDashboardStats,
  getAuthorRequests,
  approveAuthorRequest,
  rejectAuthorRequest,
  submitAuthorRequest
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

// Dashboard stats
router.get('/stats', protect, authorize('admin'), getDashboardStats);

// Author request management (admin)
router.get('/author-requests', protect, authorize('admin'), getAuthorRequests);
router.put('/author-requests/:userId/approve', protect, authorize('admin'), approveAuthorRequest);
router.put('/author-requests/:userId/reject', protect, authorize('admin'), rejectAuthorRequest);

// Submit request (any logged-in user)
router.post('/author-requests/submit', protect, submitAuthorRequest);

module.exports = router;
