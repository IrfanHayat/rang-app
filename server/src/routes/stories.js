const express = require('express');
const { Story, User } = require('../models');
const { asyncHandler, bad } = require('../http');
const { requireAuth, requireUser, viewerSets } = require('../middleware/auth');
const { userDto } = require('../presenters');

const router = express.Router();
const DAY = 24 * 60 * 60 * 1000;
const preferred = ['sana.eats', 'hamza.frames', 'mehr.draws', 'bilal.trails', 'zain.moves', 'noor.baking', 'ayesha.k'];

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const me = await requireUser(req);
    const ids = new Set([...(me.following || []).map(String), ...(me.followers || []).map(String), String(me._id)]);
    const stories = await Story.find({
      author: { $in: [...ids] },
      expiresAt: { $gt: new Date() },
    })
      .populate('author', 'name username avatarUrl isVerified location showActivityStatus lastActiveAt followerCount followingCount postCount isCreator')
      .sort({ createdAt: -1 });

    const viewer = viewerSets(me);
    const groups = new Map();
    for (const story of stories) {
      if (!story.author) continue;
      const key = String(story.author._id);
      if (!groups.has(key)) groups.set(key, { user: userDto(story.author, viewer), items: [] });
      const viewed = (story.viewers || []).some((entry) => String(entry.user) === String(me._id));
      groups.get(key).items.push({
        id: String(story._id),
        mediaUrl: story.mediaUrl,
        caption: story.caption || '',
        location: story.location || '',
        createdAt: story.createdAt,
        expiresAt: story.expiresAt,
        viewed,
        viewerCount: (story.viewers || []).length,
      });
    }

    const list = [...groups.values()].sort((a, b) => {
      const rank = (name) => {
        const index = preferred.indexOf(name);
        return index === -1 ? 50 : index;
      };
      return rank(a.user.username) - rank(b.user.username);
    });

    return res.json({ stories: list });
  })
);

router.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const mediaUrl = String(req.body.mediaUrl || '').trim();
    const caption = String(req.body.caption || '').slice(0, 200);
    const location = String(req.body.location || '').slice(0, 80);
    if (!mediaUrl) return bad(res, 400, 'Choose a photo for your story.');
    const createdAt = new Date();
    const story = await Story.create({
      author: req.userId,
      mediaUrl,
      caption,
      location,
      createdAt,
      expiresAt: new Date(createdAt.getTime() + DAY),
    });
    const author = await User.findById(req.userId);
    return res.status(201).json({
      story: {
        id: String(story._id),
        mediaUrl: story.mediaUrl,
        caption: story.caption,
        location: story.location,
        createdAt: story.createdAt,
        expiresAt: story.expiresAt,
        author: userDto(author, viewerSets(author)),
      },
    });
  })
);

router.post(
  '/:id/view',
  requireAuth,
  asyncHandler(async (req, res) => {
    const story = await Story.findById(req.params.id);
    if (!story || story.expiresAt <= new Date()) return bad(res, 404, 'Story not found');
    const seen = (story.viewers || []).some((entry) => String(entry.user) === String(req.userId));
    if (!seen && String(story.author) !== String(req.userId)) {
      story.viewers.push({ user: req.userId, viewedAt: new Date() });
      await story.save();
    }
    return res.json({ ok: true, viewerCount: story.viewers.length });
  })
);

module.exports = router;
