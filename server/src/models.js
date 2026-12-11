const mongoose = require('mongoose');

const { Schema } = mongoose;

const linkSchema = new Schema(
  { title: String, url: String },
  { _id: false }
);

const highlightSchema = new Schema(
  { title: { type: String, required: true }, coverUrl: { type: String, default: '' } },
  { _id: false }
);

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    bio: { type: String, default: '' },
    website: { type: String, default: '' },
    avatarUrl: { type: String, default: '' },
    location: { type: String, default: '' },
    category: { type: String, default: '' },
    links: { type: [linkSchema], default: [] },
    interests: { type: [String], default: [] },
    highlights: { type: [highlightSchema], default: [] },
    isVerified: { type: Boolean, default: false },
    verifiedUntil: { type: Date, default: null },
    revenueCatAppUserId: { type: String, default: '', index: true },
    followers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    following: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    subscribers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    followRequests: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    followerCount: { type: Number, default: 0 },
    followingCount: { type: Number, default: 0 },
    postCount: { type: Number, default: 0 },
    subscriberCount: { type: Number, default: 0 },
    isPrivate: { type: Boolean, default: false },
    isCreator: { type: Boolean, default: false },
    showActivityStatus: { type: Boolean, default: true },
    darkMode: { type: Boolean, default: false },
    language: { type: String, default: 'English (Pakistan)' },
    lastActiveAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const boostSchema = new Schema(
  {
    goal: { type: String, enum: ['profile_visits', 'messages'], default: 'profile_visits' },
    budgetPerDay: { type: Number, default: 0 },
    days: { type: Number, default: 0 },
    audience: { type: String, default: '' },
    total: { type: Number, default: 0 },
    estimatedReachMin: { type: Number, default: 0 },
    estimatedReachMax: { type: Number, default: 0 },
    status: { type: String, default: 'active' },
    startedAt: { type: Date, default: null },
  },
  { _id: false }
);

const postSchema = new Schema(
  {
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['photo', 'video', 'reel'], default: 'photo' },
    mediaUrl: { type: String, required: true },
    thumbnailUrl: { type: String, default: '' },
    caption: { type: String, default: '' },
    location: { type: String, default: '' },
    likes: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    bookmarks: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    likeCount: { type: Number, default: 0 },
    commentCount: { type: Number, default: 0 },
    shareCount: { type: Number, default: 0 },
    viewCount: { type: Number, default: 0 },
    isSponsored: { type: Boolean, default: false },
    sponsorName: { type: String, default: '' },
    sponsorCta: { type: String, default: '' },
    sponsorHeadline: { type: String, default: '' },
    sponsorSubline: { type: String, default: '' },
    isBoosted: { type: Boolean, default: false },
    boost: { type: boostSchema, default: null },
    allowComments: { type: Boolean, default: true },
    showLikeCount: { type: Boolean, default: true },
    audioTitle: { type: String, default: '' },
    hashtags: { type: [String], default: [] },
    topic: { type: String, default: '' },
    audience: { type: String, default: 'Everyone' },
  },
  { timestamps: true }
);

postSchema.index({ createdAt: -1 });
postSchema.index({ type: 1, createdAt: -1 });
postSchema.index({ isSponsored: 1 });

const storyViewerSchema = new Schema(
  { user: { type: Schema.Types.ObjectId, ref: 'User' }, viewedAt: { type: Date, default: Date.now } },
  { _id: false }
);

const storySchema = new Schema(
  {
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    mediaUrl: { type: String, required: true },
    caption: { type: String, default: '' },
    location: { type: String, default: '' },
    expiresAt: { type: Date, required: true, index: true },
    viewers: { type: [storyViewerSchema], default: [] },
  },
  { timestamps: true }
);

const commentSchema = new Schema(
  {
    post: { type: Schema.Types.ObjectId, ref: 'Post', required: true, index: true },
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true },
    likes: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    likeCount: { type: Number, default: 0 },
    parent: { type: Schema.Types.ObjectId, ref: 'Comment', default: null },
  },
  { timestamps: true }
);

const notificationSchema = new Schema(
  {
    recipient: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    actor: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    type: {
      type: String,
      enum: ['like', 'comment', 'follow', 'follow_request', 'share', 'milestone', 'mention'],
      required: true,
    },
    post: { type: Schema.Types.ObjectId, ref: 'Post', default: null },
    text: { type: String, default: '' },
    previewUrl: { type: String, default: '' },
    read: { type: Boolean, default: false },
    groupCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

notificationSchema.index({ recipient: 1, createdAt: -1 });

const conversationSchema = new Schema(
  {
    participants: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    folder: { type: String, enum: ['primary', 'general', 'requests'], default: 'primary' },
    previewKind: {
      type: String,
      enum: ['text', 'typing', 'voice', 'reel', 'post', 'image'],
      default: 'text',
    },
    lastMessageText: { type: String, default: '' },
    lastMessageAt: { type: Date, default: null },
    lastSender: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    unread: { type: Map, of: Number, default: {} },
  },
  { timestamps: true }
);

conversationSchema.index({ participants: 1 });

const postPreviewSchema = new Schema(
  { mediaUrl: String, title: String, subtitle: String },
  { _id: false }
);

const messageSchema = new Schema(
  {
    conversation: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true, index: true },
    sender: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['text', 'voice', 'post', 'image'], default: 'text' },
    text: { type: String, default: '' },
    mediaUrl: { type: String, default: '' },
    duration: { type: String, default: '' },
    postPreview: { type: postPreviewSchema, default: null },
    seenAt: { type: Date, default: null },
  },
  { timestamps: true }
);

messageSchema.index({ conversation: 1, createdAt: 1 });

const User = mongoose.model('User', userSchema);
const Post = mongoose.model('Post', postSchema);
const Story = mongoose.model('Story', storySchema);
const Comment = mongoose.model('Comment', commentSchema);
const Notification = mongoose.model('Notification', notificationSchema);
const Conversation = mongoose.model('Conversation', conversationSchema);
const Message = mongoose.model('Message', messageSchema);

module.exports = { User, Post, Story, Comment, Notification, Conversation, Message };
