const express = require('express');
const { Notification, User } = require('../models');
const { asyncHandler } = require('../http');
const { requireAuth, requireUser, viewerSets } = require('../middleware/auth');
const { notificationDto, userDto } = require('../presenters');

const router = express.Router();

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const me = await User.findById(req.userId).populate(
      'followRequests',
      'name username avatarUrl isVerified followerCount'
    );
    const notes = await Notification.find({ recipient: req.userId })
      .populate('actor', 'name username avatarUrl isVerified location showActivityStatus lastActiveAt followerCount followingCount postCount')
      .sort({ createdAt: -1 })
      .limit(60);
    const viewer = viewerSets(me);
    const unreadCount = notes.filter((note) => !note.read).length;
    return res.json({
      notifications: notes.map((note) => notificationDto(note, viewer)),
      unreadCount,
      followRequests: (me.followRequests || []).map((person) => userDto(person, viewer)),
    });
  })
);

router.post(
  '/read-all',
  requireAuth,
  asyncHandler(async (req, res) => {
    await Notification.updateMany({ recipient: req.userId, read: false }, { read: true });
    return res.json({ ok: true });
  })
);

router.post(
  '/:id/read',
  requireAuth,
  asyncHandler(async (req, res) => {
    await requireUser(req);
    await Notification.updateOne({ _id: req.params.id, recipient: req.userId }, { read: true });
    return res.json({ ok: true });
  })
);

module.exports = router;
