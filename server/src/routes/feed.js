const express = require('express');
const { Post } = require('../models');
const { asyncHandler } = require('../http');
const { requireAuth, requireUser, viewerSets } = require('../middleware/auth');
const { postDto } = require('../presenters');

const router = express.Router();
const authorFields = 'name username avatarUrl isVerified bio location category isCreator showActivityStatus lastActiveAt followerCount followingCount postCount subscriberCount highlights links';

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const me = await requireUser(req);
    const authorIds = [...(me.following || []), me._id];
    const organic = await Post.find({
      author: { $in: authorIds },
      isSponsored: { $ne: true },
      type: { $ne: 'reel' },
    })
      .populate('author', authorFields)
      .sort({ isBoosted: -1, createdAt: -1 })
      .limit(30);

    const sponsored = await Post.find({ isSponsored: true }).populate('author', authorFields).sort({ createdAt: -1 }).limit(3);
    const mixed = [];
    organic.forEach((post, index) => {
      mixed.push(post);
      if (index === 0 && sponsored[0]) mixed.push(sponsored[0]);
    });
    if (!organic.length) mixed.push(...sponsored);

    const viewer = viewerSets(me);
    return res.json({ posts: mixed.map((post) => postDto(post, viewer)) });
  })
);

module.exports = router;
