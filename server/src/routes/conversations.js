const express = require('express');
const { Conversation, Message, User, Post } = require('../models');
const { asyncHandler, bad } = require('../http');
const { requireAuth, requireUser, viewerSets } = require('../middleware/auth');
const { conversationDto, messageDto, idOf } = require('../presenters');
const { normalizeUsername } = require('../text');
const { emitMessage } = require('../socket');

const router = express.Router();
const personFields =
  'name username avatarUrl isVerified location showActivityStatus lastActiveAt followerCount followingCount postCount isCreator bio';

function member(conversation, userId) {
  return (conversation.participants || []).some((participant) => idOf(participant) === String(userId));
}

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const me = await requireUser(req);
    const filter = { participants: me._id };
    if (req.query.folder) filter.folder = String(req.query.folder);
    const conversations = await Conversation.find(filter)
      .populate('participants', personFields)
      .sort({ lastMessageAt: -1 })
      .limit(50);
    const viewer = viewerSets(me);
    return res.json({ conversations: conversations.map((conversation) => conversationDto(conversation, viewer)) });
  })
);

router.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const me = await requireUser(req);
    const username = normalizeUsername(req.body.username);
    const other = await User.findOne({ username });
    if (!other) return bad(res, 404, 'User not found');
    if (idOf(other) === idOf(me)) return bad(res, 400, 'You cannot message yourself.');

    let conversation = await Conversation.findOne({
      participants: { $all: [me._id, other._id], $size: 2 },
    }).populate('participants', personFields);

    if (!conversation) {
      const folder = other.isPrivate ? 'requests' : 'primary';
      conversation = await Conversation.create({
        participants: [me._id, other._id],
        folder,
        lastMessageAt: new Date(),
        unread: { [String(me._id)]: 0, [String(other._id)]: 0 },
      });
      conversation = await Conversation.findById(conversation._id).populate('participants', personFields);
    }

    return res.status(201).json({ conversation: conversationDto(conversation, viewerSets(me)) });
  })
);

router.get(
  '/:id/messages',
  requireAuth,
  asyncHandler(async (req, res) => {
    const me = await requireUser(req);
    const conversation = await Conversation.findById(req.params.id).populate('participants', personFields);
    if (!conversation || !member(conversation, me._id)) return bad(res, 404, 'Conversation not found');

    await Message.updateMany(
      { conversation: conversation._id, sender: { $ne: me._id }, seenAt: null },
      { seenAt: new Date() }
    );
    if (conversation.unread && typeof conversation.unread.set === 'function') {
      conversation.unread.set(String(me._id), 0);
      conversation.markModified('unread');
      await conversation.save();
    }

    const messages = await Message.find({ conversation: conversation._id }).sort({ createdAt: 1 }).limit(200);
    return res.json({
      conversation: conversationDto(conversation, viewerSets(me)),
      messages: messages.map(messageDto),
    });
  })
);

router.post(
  '/:id/messages',
  requireAuth,
  asyncHandler(async (req, res) => {
    const me = await requireUser(req);
    const conversation = await Conversation.findById(req.params.id);
    if (!conversation || !member(conversation, me._id)) return bad(res, 404, 'Conversation not found');

    const type = ['text', 'voice', 'post', 'image'].includes(req.body.type) ? req.body.type : 'text';
    const text = String(req.body.text || '').trim().slice(0, 2000);
    const mediaUrl = String(req.body.mediaUrl || '').slice(0, 500);
    const duration = String(req.body.duration || '').slice(0, 12);
    if (type === 'text' && !text) return bad(res, 400, 'Write a message first.');
    if ((type === 'image' || type === 'voice') && !mediaUrl && !text && !duration) {
      return bad(res, 400, 'That message is empty.');
    }

    let postPreview = null;
    if (type === 'post' && req.body.postId) {
      const post = await Post.findById(req.body.postId).populate('author', 'username');
      if (post) {
        postPreview = {
          mediaUrl: post.mediaUrl,
          title: (post.caption || 'Post').slice(0, 80),
          subtitle: post.author ? post.author.username : '',
        };
      }
    }
    if (type === 'post' && req.body.postPreview) {
      postPreview = {
        mediaUrl: String(req.body.postPreview.mediaUrl || '').slice(0, 500),
        title: String(req.body.postPreview.title || '').slice(0, 80),
        subtitle: String(req.body.postPreview.subtitle || '').slice(0, 40),
      };
    }

    const message = await Message.create({
      conversation: conversation._id,
      sender: me._id,
      type,
      text,
      mediaUrl,
      duration: type === 'voice' ? duration || '0:04' : '',
      postPreview,
    });

    const preview =
      type === 'voice' ? `Voice message${duration ? ` · ${duration}` : ''}` : type === 'image' ? 'Sent a photo' : type === 'post' ? postPreview?.title || 'Sent a post' : text;
    conversation.lastMessageText = preview;
    conversation.lastMessageAt = message.createdAt;
    conversation.lastSender = me._id;
    conversation.previewKind = type === 'text' ? 'text' : type;
    for (const participant of conversation.participants) {
      const key = String(participant);
      if (key === String(me._id)) continue;
      const current = conversation.unread.get(key) || 0;
      conversation.unread.set(key, current + 1);
    }
    conversation.markModified('unread');
    await conversation.save();

    const dto = messageDto(message);
    emitMessage(req.app.get('io'), conversation, dto);
    return res.status(201).json({ message: dto });
  })
);

module.exports = router;
