const express = require('express');
const router = express.Router();
const {
  getBlogComments, addComment, updateComment, deleteComment, toggleLikeComment
} = require('../controllers/commentController');
const { protect } = require('../middleware/auth');

router.get('/:blogId', getBlogComments);
router.post('/:blogId', protect, addComment);
router.put('/:id', protect, updateComment);
router.delete('/:id', protect, deleteComment);
router.post('/:id/like', protect, toggleLikeComment);

module.exports = router;
