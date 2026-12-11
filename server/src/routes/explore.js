const express = require('express');
const { Post, User } = require('../models');
const { asyncHandler } = require('../http');
const { requireAuth, requireUser, viewerSets } = require('../middleware/auth');
const { postDto, userDto } = require('../presenters');
const { escapeRegex } = require('../text');

const router = express.Router();

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const me = await requireUser(req);
    const viewer = viewerSets(me);
    const q = String(req.query.q || '').trim();
    const topic = String(req.query.topic || '').trim().toLowerCase();
    const filter = { isSponsored: { $ne: true } };
    if (topic && topic !== 'for you' && topic !== 'foryou') filter.topic = topic;
    if (q) {
      const pattern = new RegExp(escapeRegex(q.replace(/^#/, '')), 'i');
      filter.$or = [{ caption: pattern }, { location: pattern }, { hashtags: pattern }, { sponsorHeadline: pattern }];
    }

    const posts = await Post.find(filter)
      .populate('author', 'name username avatarUrl isVerified location isCreator')
      .sort({ isBoosted: -1, likeCount: -1, createdAt: -1 })
      .limit(40);

    let users = [];
    if (q) {
      const pattern = new RegExp(escapeRegex(q.replace(/^@/, '')), 'i');
      users = await User.find({
        _id: { $ne: me._id },
        $or: [{ username: pattern }, { name: pattern }, { category: pattern }],
      }).limit(12);
    }

    return res.json({
      posts: posts.map((post) => postDto(post, viewer)),
      users: users.map((user) => userDto(user, viewer)),
    });
  })
);

module.exports = router;
