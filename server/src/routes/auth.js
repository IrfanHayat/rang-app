const express = require('express');
const bcrypt = require('bcryptjs');
const { User } = require('../models');
const { asyncHandler, bad } = require('../http');
const { requireAuth, optionalAuth, signToken, requireUser, touchActivity, viewerSets } = require('../middleware/auth');
const { userDto } = require('../presenters');
const { normalizeUsername, validUsername, isEmail } = require('../text');

const router = express.Router();
const ROUNDS = 10;

router.post(
  '/signup',
  asyncHandler(async (req, res) => {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const username = normalizeUsername(req.body.username);
    const password = String(req.body.password || '');

    if (!name || name.length > 60) return bad(res, 400, 'Enter your name.');
    if (!isEmail(email)) return bad(res, 400, 'Enter a valid email.');
    if (!validUsername(username)) {
      return bad(res, 400, 'Usernames are 3–30 characters: letters, numbers, dots, or underscores.');
    }
    if (password.length < 8) return bad(res, 400, 'Use at least 8 characters.');

    const existing = await User.findOne({ $or: [{ email }, { username }] });
    if (existing) {
      return bad(res, 409, existing.email === email ? 'That email is already registered.' : 'That username is taken.');
    }

    const user = await User.create({
      name,
      email,
      username,
      passwordHash: await bcrypt.hash(password, ROUNDS),
      lastActiveAt: new Date(),
      revenueCatAppUserId: '',
    });

    return res.status(201).json({ token: signToken(user), user: userDto(user, viewerSets(user)) });
  })
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const identifier = String(req.body.username || req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!identifier || !password) return bad(res, 400, 'Enter your username and password.');

    const user = await User.findOne({
      $or: [{ username: identifier.replace(/^@/, '') }, { email: identifier }],
    });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return bad(res, 401, 'Invalid username or password.');
    }

    user.lastActiveAt = new Date();
    await user.save();
    return res.json({ token: signToken(user), user: userDto(user, viewerSets(user)) });
  })
);

router.post('/forgot', (_req, res) => {
  return res.json({
    message: 'If an account exists for that email, a reset link is on its way.',
  });
});

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await requireUser(req);
    await touchActivity(user);
    return res.json({ user: userDto(user, viewerSets(user)) });
  })
);

router.get(
  '/username/:username',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const username = normalizeUsername(req.params.username);
    if (!validUsername(username)) {
      return res.json({ available: false, reason: 'Use 3–30 letters, numbers, dots, or underscores.' });
    }
    const existing = await User.findOne({ username });
    if (!existing) return res.json({ available: true });
    if (req.userId && String(existing._id) === String(req.userId)) return res.json({ available: true });
    return res.json({ available: false, reason: 'That username is taken.' });
  })
);

module.exports = router;
