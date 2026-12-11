const express = require('express');
const { Post, Comment, User, Notification } = require('../models');
const { asyncHandler, bad } = require('../http');
const { requireAuth, requireUser, viewerSets } = require('../middleware/auth');
const { postDto, commentDto, idOf } = require('../presenters');
const { extractTags } = require('../text');

const router = express.Router();
const authorPopulate = 'name username avatarUrl isVerified location isCreator showActivityStatus lastActiveAt followerCount followingCount postCount subscriberCount bio category';

async function loadPost(id) {
  return Post.findById(id).populate('author', authorPopulate);
}

function owns(post, userId) {
  return idOf(post.author) === String(userId);
}

router.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const mediaUrl = String(req.body.mediaUrl || '').trim();
    const caption = String(req.body.caption || '').slice(0, 2200);
    const location = String(req.body.location || '').slice(0, 80);
    const type = ['photo', 'video', 'reel'].includes(req.body.type) ? req.body.type : 'photo';
    if (!mediaUrl) return bad(res, 400, 'Choose a photo or video.');

    const post = await Post.create({
      author: req.userId,
      type,
      mediaUrl,
      thumbnailUrl: req.body.thumbnailUrl || mediaUrl,
      caption,
      location,
      hashtags: extractTags(caption),
      topic: String(req.body.topic || '').toLowerCase().slice(0, 24),
      allowComments: req.body.allowComments !== false,
      showLikeCount: req.body.showLikeCount !== false,
      audience: String(req.body.audience || 'Everyone').slice(0, 40),
      audioTitle: type === 'reel' ? String(req.body.audioTitle || 'Original audio').slice(0, 80) : '',
    });
    await User.updateOne({ _id: req.userId }, { $inc: { postCount: 1 } });
    const populated = await loadPost(post._id);
    const me = await requireUser(req);
    return res.status(201).json({ post: postDto(populated, viewerSets(me)) });
  })
);

router.get(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const post = await loadPost(req.params.id);
    if (!post) return bad(res, 404, 'Post not found');
    const me = await requireUser(req);
    const viewer = viewerSets(me);
    const comments = await Comment.find({ post: post._id })
      .populate('author', 'name username avatarUrl isVerified')
      .sort({ createdAt: 1 })
      .limit(100);
    return res.json({ post: postDto(post, viewer), comments: comments.map((comment) => commentDto(comment, viewer)) });
  })
);

router.patch(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const post = await loadPost(req.params.id);
    if (!post) return bad(res, 404, 'Post not found');
    if (!owns(post, req.userId)) return bad(res, 403, 'You can only edit your own posts.');
    if (req.body.caption != null) {
      post.caption = String(req.body.caption).slice(0, 2200);
      post.hashtags = extractTags(post.caption);
    }
    if (req.body.location != null) post.location = String(req.body.location).slice(0, 80);
    if (req.body.allowComments != null) post.allowComments = Boolean(req.body.allowComments);
    if (req.body.showLikeCount != null) post.showLikeCount = Boolean(req.body.showLikeCount);
    await post.save();
    const me = await requireUser(req);
    return res.json({ post: postDto(post, viewerSets(me)) });
  })
);

router.delete(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const post = await Post.findById(req.params.id);
    if (!post) return bad(res, 404, 'Post not found');
    if (String(post.author) !== String(req.userId)) return bad(res, 403, 'You can only delete your own posts.');
    await Comment.deleteMany({ post: post._id });
    await Notification.deleteMany({ post: post._id });
    await post.deleteOne();
    await User.updateOne({ _id: req.userId }, { $inc: { postCount: -1 } });
    return res.json({ ok: true });
  })
);

router.post(
  '/:id/like',
  requireAuth,
  asyncHandler(async (req, res) => {
    const post = await Post.findById(req.params.id);
    if (!post) return bad(res, 404, 'Post not found');
    const liked = (post.likes || []).some((entry) => String(entry) === String(req.userId));
    if (liked) {
      post.likes.pull(req.userId);
      post.likeCount = Math.max(0, (post.likeCount || 0) - 1);
    } else {
      post.likes.push(req.userId);
      post.likeCount = (post.likeCount || 0) + 1;
      if (String(post.author) !== String(req.userId)) {
        await Notification.create({
          recipient: post.author,
          actor: req.userId,
          type: 'like',
          post: post._id,
          previewUrl: post.mediaUrl,
          text: post.type === 'reel' ? 'liked your reel' : 'liked your photo',
        });
      }
    }
    await post.save();
    return res.json({ liked: !liked, likeCount: post.likeCount });
  })
);

router.post(
  '/:id/bookmark',
  requireAuth,
  asyncHandler(async (req, res) => {
    const post = await Post.findById(req.params.id);
    if (!post) return bad(res, 404, 'Post not found');
    const saved = (post.bookmarks || []).some((entry) => String(entry) === String(req.userId));
    if (saved) post.bookmarks.pull(req.userId);
    else post.bookmarks.push(req.userId);
    await post.save();
    return res.json({ bookmarked: !saved });
  })
);

router.post(
  '/:id/share',
  requireAuth,
  asyncHandler(async (req, res) => {
    const post = await Post.findById(req.params.id);
    if (!post) return bad(res, 404, 'Post not found');
    post.shareCount = (post.shareCount || 0) + 1;
    await post.save();
    if (String(post.author) !== String(req.userId)) {
      await Notification.create({
        recipient: post.author,
        actor: req.userId,
        type: 'share',
        post: post._id,
        previewUrl: post.mediaUrl,
        text: 'shared your post',
      });
    }
    return res.json({ shareCount: post.shareCount });
  })
);

router.post(
  '/:id/boost',
  requireAuth,
  asyncHandler(async (req, res) => {
    const post = await loadPost(req.params.id);
    if (!post) return bad(res, 404, 'Post not found');
    if (!owns(post, req.userId)) return bad(res, 403, 'Only the author can boost this post.');

    const budgetPerDay = Math.min(5000, Math.max(100, Number(req.body.budgetPerDay) || 500));
    const days = Math.min(30, Math.max(1, Number(req.body.days) || 5));
    const goal = req.body.goal === 'messages' ? 'messages' : 'profile_visits';
    const audience = String(req.body.audience || 'Pakistan · 18–35').slice(0, 60);
    const total = budgetPerDay * days;

    post.isBoosted = true;
    post.boost = {
      goal,
      budgetPerDay,
      days,
      audience,
      total,
      estimatedReachMin: Math.round(total * 2.4),
      estimatedReachMax: Math.round(total * 6),
      status: 'active',
      startedAt: new Date(),
    };
    await post.save();
    const me = await requireUser(req);
    return res.json({ post: postDto(post, viewerSets(me)) });
  })
);

router.get(
  '/:id/comments',
  requireAuth,
  asyncHandler(async (req, res) => {
    const post = await Post.findById(req.params.id).select('_id');
    if (!post) return bad(res, 404, 'Post not found');
    const me = await requireUser(req);
    const viewer = viewerSets(me);
    const comments = await Comment.find({ post: post._id })
      .populate('author', 'name username avatarUrl isVerified')
      .sort({ createdAt: 1 })
      .limit(200);
    return res.json({ comments: comments.map((comment) => commentDto(comment, viewer)) });
  })
);

router.post(
  '/:id/comments',
  requireAuth,
  asyncHandler(async (req, res) => {
    const post = await Post.findById(req.params.id);
    if (!post) return bad(res, 404, 'Post not found');
    if (post.allowComments === false) return bad(res, 403, 'Comments are turned off.');
    const text = String(req.body.text || '').trim().slice(0, 500);
    if (!text) return bad(res, 400, 'Write a comment first.');

    let parent = null;
    if (req.body.parentId) {
      parent = await Comment.findOne({ _id: req.body.parentId, post: post._id });
      if (!parent) return bad(res, 404, 'Comment not found');
    }

    const comment = await Comment.create({
      post: post._id,
      author: req.userId,
      text,
      parent: parent ? parent._id : null,
    });
    post.commentCount = (post.commentCount || 0) + 1;
    await post.save();

    const recipient = parent ? parent.author : post.author;
    if (String(recipient) !== String(req.userId)) {
      await Notification.create({
        recipient,
        actor: req.userId,
        type: 'comment',
        post: post._id,
        text,
        previewUrl: post.mediaUrl,
      });
    }

    const populated = await Comment.findById(comment._id).populate('author', 'name username avatarUrl isVerified');
    const me = await requireUser(req);
    return res.status(201).json({ comment: commentDto(populated, viewerSets(me)), commentCount: post.commentCount });
  })
);

module.exports = router;
