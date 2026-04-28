const User = require('../models/User');
const Blog = require('../models/Blog');
const Category = require('../models/Category');
const Comment = require('../models/Comment');

// @desc    Get dashboard stats
// @route   GET /api/admin/stats
// @access  Admin
exports.getDashboardStats = async (req, res) => {
  try {
    const [totalUsers, totalBlogs, totalCategories, totalComments] = await Promise.all([
      User.countDocuments(),
      Blog.countDocuments(),
      Category.countDocuments(),
      Comment.countDocuments()
    ]);

    const publishedBlogs = await Blog.countDocuments({ status: 'published' });
    const draftBlogs = await Blog.countDocuments({ status: 'draft' });
    const pendingAuthorRequests = await User.countDocuments({ 'authorRequest.status': 'pending' });

    const recentBlogs = await Blog.find()
      .populate('author', 'username')
      .populate('category', 'name')
      .sort('-createdAt')
      .limit(5);

    const recentUsers = await User.find()
      .select('-password')
      .sort('-createdAt')
      .limit(5);

    const topBlogs = await Blog.find({ status: 'published' })
      .populate('author', 'username')
      .sort('-views')
      .limit(5);

    res.json({
      success: true,
      stats: {
        totalUsers,
        totalBlogs,
        totalCategories,
        totalComments,
        publishedBlogs,
        draftBlogs,
        pendingAuthorRequests
      },
      recentBlogs,
      recentUsers,
      topBlogs
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get all author requests (filtered by status)
// @route   GET /api/admin/author-requests?status=pending
// @access  Admin
exports.getAuthorRequests = async (req, res) => {
  try {
    const { status = 'pending', page = 1, limit = 20 } = req.query;

    const query = { 'authorRequest.status': status };
    const total = await User.countDocuments(query);

    const requests = await User.find(query)
      .select('-password')
      .populate('authorRequest.reviewedBy', 'username')
      .sort('-authorRequest.requestedAt')
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: requests,
      pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit) }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Approve an author request
// @route   PUT /api/admin/author-requests/:userId/approve
// @access  Admin
exports.approveAuthorRequest = async (req, res) => {
  try {
    const { adminNote } = req.body;
    const user = await User.findById(req.params.userId);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    if (user.authorRequest?.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'No pending author request for this user' });
    }

    user.role = 'author';
    user.authorRequest.status = 'approved';
    user.authorRequest.adminNote = adminNote || '';
    user.authorRequest.reviewedAt = new Date();
    user.authorRequest.reviewedBy = req.user._id;
    await user.save();

    res.json({
      success: true,
      message: `${user.username} has been approved as an author`,
      user: { _id: user._id, username: user.username, role: user.role, authorRequest: user.authorRequest }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Reject an author request
// @route   PUT /api/admin/author-requests/:userId/reject
// @access  Admin
exports.rejectAuthorRequest = async (req, res) => {
  try {
    const { adminNote } = req.body;
    const user = await User.findById(req.params.userId);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    if (user.authorRequest?.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'No pending author request for this user' });
    }

    user.authorRequest.status = 'rejected';
    user.authorRequest.adminNote = adminNote || '';
    user.authorRequest.reviewedAt = new Date();
    user.authorRequest.reviewedBy = req.user._id;
    await user.save();

    res.json({
      success: true,
      message: `Author request from ${user.username} has been rejected`,
      user: { _id: user._id, username: user.username, role: user.role, authorRequest: user.authorRequest }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    User submits a new author request (e.g. after rejection, or existing user upgrading)
// @route   POST /api/admin/author-requests/submit
// @access  Private (any logged-in user)
exports.submitAuthorRequest = async (req, res) => {
  try {
    const { reason } = req.body;
    const user = await User.findById(req.user._id);

    if (user.role === 'author' || user.role === 'admin') {
      return res.status(400).json({ success: false, message: 'You are already an author or admin' });
    }
    if (user.authorRequest?.status === 'pending') {
      return res.status(400).json({ success: false, message: 'You already have a pending author request' });
    }

    user.authorRequest = {
      status: 'pending',
      reason: reason || '',
      requestedAt: new Date(),
      adminNote: '',
      reviewedAt: null,
      reviewedBy: null
    };
    await user.save();

    res.json({
      success: true,
      message: 'Author request submitted! The admin will review it shortly.',
      authorRequest: user.authorRequest
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
