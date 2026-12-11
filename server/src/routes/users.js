const express = require('express');
const bcrypt = require('bcryptjs');
const { User, Post, Notification } = require('../models');
const { asyncHandler, bad } = require('../http');
const { requireAuth, requireUser, viewerSets } = require('../middleware/auth');
const { userDto, postDto, idOf } = require('../presenters');
const { normalizeUsername, validUsername, hasId } = require('../text');

const router = express.Router();
const publicFields =
  'name username email avatarUrl bio website location category links interests highlights isVerified verifiedUntil revenueCatAppUserId followers following subscribers followRequests followerCount followingCount postCount subscriberCount isPrivate isCreator showActivityStatus darkMode language lastActiveAt';

function relationUser(user, me) {
  const dto = userDto(user, viewerSets(me));
  return dto;
}

async function findByUsername(username) {
  return User.findOne({ username: normalizeUsername(username) });
}

router.get(
  '/suggested',
  requireAuth,
  asyncHandler(async (req, res) => {
    const me = await requireUser(req);
    const skip = new Set([String(me._id), ...(me.following || []).map(String)]);
    const people = await User.find({ _id: { $nin: [...skip] } })
      .sort({ followerCount: -1 })
      .limit(12);
    const viewer = viewerSets(me);
    return res.json({ users: people.map((person) => userDto(person, viewer)) });
  })
);

router.get(
  '/me/requests',
  requireAuth,
  asyncHandler(async (req, res) => {
    const me = await User.findById(req.userId).populate('followRequests', publicFields);
    return res.json({ users: (me.followRequests || []).map((person) => relationUser(person, me)) });
  })
);

router.patch(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const me = await requireUser(req);
    const body = req.body || {};

    if (body.name != null) {
      const name = String(body.name).trim();
      if (!name || name.length > 60) return bad(res, 400, 'Enter your name.');
      me.name = name;
    }
    if (body.username != null) {
      const username = normalizeUsername(body.username);
      if (!validUsername(username)) return bad(res, 400, 'That username is not available.');
      if (username !== me.username) {
        const taken = await User.findOne({ username });
        if (taken) return bad(res, 409, 'That username is taken.');
        me.username = username;
      }
    }
    if (body.bio != null) me.bio = String(body.bio).slice(0, 160);
    if (body.website != null) me.website = String(body.website).trim().slice(0, 120);
    if (body.avatarUrl != null) me.avatarUrl = String(body.avatarUrl).slice(0, 500);
    if (body.location != null) me.location = String(body.location).slice(0, 80);
    if (body.category != null) me.category = String(body.category).slice(0, 40);
    if (Array.isArray(body.links)) {
      me.links = body.links.slice(0, 5).map((link) => ({
        title: String(link.title || '').slice(0, 40),
        url: String(link.url || '').slice(0, 200),
      }));
    }
    if (Array.isArray(body.interests)) {
      me.interests = body.interests.map((item) => String(item).slice(0, 24)).slice(0, 12);
    }
    if (body.isCreator != null) me.isCreator = Boolean(body.isCreator);
    if (body.isPrivate != null) me.isPrivate = Boolean(body.isPrivate);
    if (body.showActivityStatus != null) me.showActivityStatus = Boolean(body.showActivityStatus);
    if (body.darkMode != null) me.darkMode = Boolean(body.darkMode);
    if (body.language != null) me.language = String(body.language).slice(0, 40) || me.language;
    if (body.revenueCatAppUserId != null) {
      me.revenueCatAppUserId = String(body.revenueCatAppUserId).slice(0, 80);
    }

    await me.save();
    return res.json({ user: userDto(me, viewerSets(me)) });
  })
);

router.post(
  '/me/password',
  requireAuth,
  asyncHandler(async (req, res) => {
    const me = await requireUser(req);
    const currentPassword = String(req.body.currentPassword || '');
    const newPassword = String(req.body.newPassword || '');
    if (!(await bcrypt.compare(currentPassword, me.passwordHash))) {
      return bad(res, 400, 'That current password is not right.');
    }
    if (newPassword.length < 8) return bad(res, 400, 'Use at least 8 characters.');
    me.passwordHash = await bcrypt.hash(newPassword, 10);
    await me.save();
    return res.json({ ok: true });
  })
);

router.get(
  '/:username',
  requireAuth,
  asyncHandler(async (req, res) => {
    const me = await requireUser(req);
    const user = await findByUsername(req.params.username);
    if (!user) return bad(res, 404, 'User not found');
    const viewer = viewerSets(me);
    const posts = await Post.find({ author: user._id, isSponsored: { $ne: true } })
      .populate('author', 'name username avatarUrl isVerified location isCreator')
      .sort({ createdAt: -1 })
      .limit(30);

    const followerIds = new Set((user.followers || []).map(String));
    const previewIds = [...viewer.following].filter((entry) => followerIds.has(entry)).slice(0, 3);
    const previewUsers = previewIds.length ? await User.find({ _id: { $in: previewIds } }).select('name username') : [];

    return res.json({
      user: userDto(user, viewer),
      posts: posts.map((post) => postDto(post, viewer)),
      followedBy: previewUsers.map((person) => ({ id: String(person._id), username: person.username, name: person.name })),
    });
  })
);

router.post(
  '/:username/follow',
  requireAuth,
  asyncHandler(async (req, res) => {
    const me = await requireUser(req);
    const target = await findByUsername(req.params.username);
    if (!target) return bad(res, 404, 'User not found');
    if (idOf(target) === idOf(me)) return bad(res, 400, 'You cannot follow yourself.');

    if (hasId(target.followers, me._id)) {
      return res.json({ following: true, requested: false, user: userDto(target, viewerSets(me)) });
    }
    if (hasId(target.followRequests, me._id)) {
      return res.json({ following: false, requested: true, user: userDto(target, viewerSets(me)) });
    }

    if (target.isPrivate) {
      target.followRequests.push(me._id);
      await target.save();
      await Notification.create({
        recipient: target._id,
        actor: me._id,
        type: 'follow_request',
        text: 'requested to follow you',
      });
      return res.json({ following: false, requested: true, user: userDto(target, viewerSets(me)) });
    }

    target.followers.push(me._id);
    target.followerCount = (target.followerCount || 0) + 1;
    me.following.push(target._id);
    me.followingCount = (me.followingCount || 0) + 1;
    await target.save();
    await me.save();
    await Notification.create({
      recipient: target._id,
      actor: me._id,
      type: 'follow',
      text: 'started following you',
    });
    return res.json({ following: true, requested: false, user: userDto(target, viewerSets(me)) });
  })
);

router.delete(
  '/:username/follow',
  requireAuth,
  asyncHandler(async (req, res) => {
    const me = await requireUser(req);
    const target = await findByUsername(req.params.username);
    if (!target) return bad(res, 404, 'User not found');
    if (hasId(target.followers, me._id)) {
      target.followers.pull(me._id);
      target.followerCount = Math.max(0, (target.followerCount || 0) - 1);
      me.following.pull(target._id);
      me.followingCount = Math.max(0, (me.followingCount || 0) - 1);
      await target.save();
      await me.save();
    }
    if (hasId(target.followRequests, me._id)) {
      target.followRequests.pull(me._id);
      await target.save();
    }
    return res.json({ following: false, requested: false, user: userDto(target, viewerSets(me)) });
  })
);

router.post(
  '/:username/accept',
  requireAuth,
  asyncHandler(async (req, res) => {
    const me = await requireUser(req);
    const requester = await findByUsername(req.params.username);
    if (!requester) return bad(res, 404, 'User not found');
    if (!hasId(me.followRequests, requester._id)) return bad(res, 404, 'No follow request from that account.');

    me.followRequests.pull(requester._id);
    if (!hasId(me.followers, requester._id)) {
      me.followers.push(requester._id);
      me.followerCount = (me.followerCount || 0) + 1;
      requester.following.push(me._id);
      requester.followingCount = (requester.followingCount || 0) + 1;
    }
    await me.save();
    await requester.save();
    await Notification.create({
      recipient: requester._id,
      actor: me._id,
      type: 'follow',
      text: 'accepted your follow request',
    });
    return res.json({ ok: true, user: userDto(requester, viewerSets(me)) });
  })
);

router.delete(
  '/:username/request',
  requireAuth,
  asyncHandler(async (req, res) => {
    const me = await requireUser(req);
    const requester = await findByUsername(req.params.username);
    if (!requester) return bad(res, 404, 'User not found');
    me.followRequests.pull(requester._id);
    await me.save();
    return res.json({ ok: true });
  })
);

router.delete(
  '/:username/follower',
  requireAuth,
  asyncHandler(async (req, res) => {
    const me = await requireUser(req);
    const follower = await findByUsername(req.params.username);
    if (!follower) return bad(res, 404, 'User not found');
    if (hasId(me.followers, follower._id)) {
      me.followers.pull(follower._id);
      me.followerCount = Math.max(0, (me.followerCount || 0) - 1);
      follower.following.pull(me._id);
      follower.followingCount = Math.max(0, (follower.followingCount || 0) - 1);
      await me.save();
      await follower.save();
    }
    return res.json({ ok: true });
  })
);

router.get(
  '/:username/followers',
  requireAuth,
  asyncHandler(async (req, res) => {
    const me = await requireUser(req);
    const user = await User.findOne({ username: normalizeUsername(req.params.username) }).populate('followers', publicFields);
    if (!user) return bad(res, 404, 'User not found');
    return res.json({
      count: user.followerCount || 0,
      users: (user.followers || []).map((person) => relationUser(person, me)),
    });
  })
);

router.get(
  '/:username/following',
  requireAuth,
  asyncHandler(async (req, res) => {
    const me = await requireUser(req);
    const user = await User.findOne({ username: normalizeUsername(req.params.username) }).populate('following', publicFields);
    if (!user) return bad(res, 404, 'User not found');
    return res.json({
      count: user.followingCount || 0,
      users: (user.following || []).map((person) => relationUser(person, me)),
    });
  })
);

router.get(
  '/:username/subscribers',
  requireAuth,
  asyncHandler(async (req, res) => {
    const me = await requireUser(req);
    const user = await User.findOne({ username: normalizeUsername(req.params.username) }).populate('subscribers', publicFields);
    if (!user) return bad(res, 404, 'User not found');
    return res.json({
      count: user.subscriberCount || 0,
      users: (user.subscribers || []).map((person) => relationUser(person, me)),
    });
  })
);

router.post(
  '/:username/subscribe',
  requireAuth,
  asyncHandler(async (req, res) => {
    const me = await requireUser(req);
    const target = await findByUsername(req.params.username);
    if (!target) return bad(res, 404, 'User not found');
    if (idOf(target) === idOf(me)) return bad(res, 400, 'You cannot subscribe to yourself.');
    const subscribed = hasId(target.subscribers, me._id);
    if (subscribed) {
      target.subscribers.pull(me._id);
      target.subscriberCount = Math.max(0, (target.subscriberCount || 0) - 1);
    } else {
      target.subscribers.push(me._id);
      target.subscriberCount = (target.subscriberCount || 0) + 1;
    }
    await target.save();
    return res.json({ subscribed: !subscribed, user: userDto(target, viewerSets(me)) });
  })
);

module.exports = router;
