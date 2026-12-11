const express = require('express');
const { Post } = require('../models');
const { asyncHandler } = require('../http');
const { requireAuth, requireUser, viewerSets } = require('../middleware/auth');
const { postDto } = require('../presenters');

const router = express.Router();

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const me = await requireUser(req);
    const filter = { type: 'reel' };
    if (req.query.filter === 'following') {
      filter.author = { $in: me.following || [] };
    }
    const reels = await Post.find(filter)
      .populate('author', 'name username avatarUrl isVerified location isCreator showActivityStatus lastActiveAt followerCount followingCount postCount')
      .sort({ createdAt: -1 })
      .limit(40);
    const viewer = viewerSets(me);
    return res.json({ reels: reels.map((reel) => postDto(reel, viewer)) });
  })
);

module.exports = router;
