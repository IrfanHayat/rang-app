const express = require('express');
const { Comment } = require('../models');
const { asyncHandler, bad } = require('../http');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.post(
  '/:id/like',
  requireAuth,
  asyncHandler(async (req, res) => {
    const comment = await Comment.findById(req.params.id);
    if (!comment) return bad(res, 404, 'Comment not found');
    const liked = (comment.likes || []).some((entry) => String(entry) === String(req.userId));
    if (liked) {
      comment.likes.pull(req.userId);
      comment.likeCount = Math.max(0, (comment.likeCount || 0) - 1);
    } else {
      comment.likes.push(req.userId);
      comment.likeCount = (comment.likeCount || 0) + 1;
    }
    await comment.save();
    return res.json({ liked: !liked, likeCount: comment.likeCount });
  })
);

module.exports = router;
