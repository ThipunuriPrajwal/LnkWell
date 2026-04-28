const Comment = require('../models/Comment');
const Blog = require('../models/Blog');

// @desc    Get comments for a blog
// @route   GET /api/comments/:blogId
// @access  Public
exports.getBlogComments = async (req, res) => {
  try {
    const comments = await Comment.find({ blog: req.params.blogId, parentComment: null })
      .populate('author', 'username avatar')
      .populate({
        path: 'replies',
        populate: { path: 'author', select: 'username avatar' }
      })
      .sort('-createdAt');

    res.json({ success: true, data: comments });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Add comment to blog
// @route   POST /api/comments/:blogId
// @access  Private
exports.addComment = async (req, res) => {
  try {
    const { content, parentComment } = req.body;

    const blog = await Blog.findById(req.params.blogId);
    if (!blog) {
      return res.status(404).json({ success: false, message: 'Blog not found' });
    }

    const comment = await Comment.create({
      content,
      author: req.user._id,
      blog: req.params.blogId,
      parentComment: parentComment || null
    });

    // If reply, add to parent replies array
    if (parentComment) {
      await Comment.findByIdAndUpdate(parentComment, {
        $push: { replies: comment._id }
      });
    }

    // Add to blog's comments array
    await Blog.findByIdAndUpdate(req.params.blogId, {
      $push: { comments: comment._id }
    });

    await comment.populate('author', 'username avatar');

    res.status(201).json({ success: true, data: comment });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Update comment
// @route   PUT /api/comments/:id
// @access  Private (Owner)
exports.updateComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);

    if (!comment) {
      return res.status(404).json({ success: false, message: 'Comment not found' });
    }

    if (comment.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    comment.content = req.body.content;
    comment.isEdited = true;
    await comment.save();

    res.json({ success: true, data: comment });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Delete comment
// @route   DELETE /api/comments/:id
// @access  Private (Owner/Admin)
exports.deleteComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);

    if (!comment) {
      return res.status(404).json({ success: false, message: 'Comment not found' });
    }

    if (comment.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    // Remove from blog's comments array
    await Blog.findByIdAndUpdate(comment.blog, {
      $pull: { comments: comment._id }
    });

    // If it's a parent, remove replies too
    if (comment.replies.length > 0) {
      await Comment.deleteMany({ _id: { $in: comment.replies } });
    }

    await comment.deleteOne();

    res.json({ success: true, message: 'Comment deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Like/Unlike comment
// @route   POST /api/comments/:id/like
// @access  Private
exports.toggleLikeComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ success: false, message: 'Comment not found' });

    const userId = req.user._id.toString();
    const idx = comment.likes.findIndex(id => id.toString() === userId);

    if (idx > -1) {
      comment.likes.splice(idx, 1);
    } else {
      comment.likes.push(req.user._id);
    }

    await comment.save();
    res.json({ success: true, liked: idx === -1, likeCount: comment.likes.length });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
