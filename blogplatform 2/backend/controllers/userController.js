const User = require('../models/User');
const Blog = require('../models/Blog');

// @desc    Get user profile
// @route   GET /api/users/:username
// @access  Public
exports.getUserProfile = async (req, res) => {
  try {
    const user = await User.findOne({ username: req.params.username })
      .select('-password -savedBlogs -__v');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Get blog count
    const blogCount = await Blog.countDocuments({ author: user._id, status: 'published' });

    res.json({ success: true, user: { ...user.toObject(), blogCount } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Update current user profile
// @route   PUT /api/users/profile
// @access  Private
exports.updateProfile = async (req, res) => {
  try {
    const { username, bio, website, social } = req.body;

    // Check username availability if changing
    if (username && username !== req.user.username) {
      const taken = await User.findOne({ username });
      if (taken) {
        return res.status(400).json({ success: false, message: 'Username already taken' });
      }
    }

    const updates = {};
    if (username) updates.username = username;
    if (bio !== undefined) updates.bio = bio;
    if (website !== undefined) updates.website = website;
    if (social) updates.social = social;

    if (req.file) {
      updates.avatar = `/uploads/${req.file.filename}`;
    }

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true
    }).select('-password');

    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Save/Unsave blog
// @route   POST /api/users/save/:blogId
// @access  Private
exports.toggleSaveBlog = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const blogId = req.params.blogId;

    const index = user.savedBlogs.findIndex(id => id.toString() === blogId);

    if (index > -1) {
      user.savedBlogs.splice(index, 1);
    } else {
      user.savedBlogs.push(blogId);
    }

    await user.save();

    res.json({
      success: true,
      saved: index === -1,
      savedBlogs: user.savedBlogs
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get user's saved blogs
// @route   GET /api/users/saved
// @access  Private
exports.getSavedBlogs = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate({
        path: 'savedBlogs',
        populate: [
          { path: 'author', select: 'username avatar' },
          { path: 'category', select: 'name slug color' }
        ]
      });

    res.json({ success: true, data: user.savedBlogs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get all users (admin)
// @route   GET /api/users
// @access  Admin
exports.getAllUsers = async (req, res) => {
  try {
    const { page = 1, limit = 20, search, role } = req.query;
    const query = {};
    if (search) query.$or = [
      { username: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } }
    ];
    if (role) query.role = role;

    const total = await User.countDocuments(query);
    const users = await User.find(query)
      .select('-password')
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: users,
      pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit) }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Update user role (admin)
// @route   PUT /api/users/:id/role
// @access  Admin
exports.updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Toggle user active status (admin)
// @route   PUT /api/users/:id/toggle-status
// @access  Admin
exports.toggleUserStatus = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.isActive = !user.isActive;
    await user.save();

    res.json({ success: true, isActive: user.isActive, message: `User ${user.isActive ? 'activated' : 'deactivated'}` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
