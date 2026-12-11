export type User = {
  id: string;
  name: string;
  username: string;
  email?: string;
  bio: string;
  website: string;
  avatarUrl: string;
  location: string;
  category: string;
  links: { title: string; url: string }[];
  interests: string[];
  highlights: { title: string; coverUrl: string }[];
  isVerified: boolean;
  verifiedUntil: string | null;
  revenueCatAppUserId?: string;
  followerCount: number;
  followingCount: number;
  postCount: number;
  subscriberCount: number;
  isPrivate: boolean;
  isCreator: boolean;
  activeNow: boolean;
  isFollowing: boolean;
  isFollowedBy: boolean;
  isSubscribed: boolean;
  followRequestPending: boolean;
  isMe: boolean;
  darkMode?: boolean;
  language?: string;
  showActivityStatus?: boolean;
};

export type Boost = {
  goal: 'profile_visits' | 'messages';
  budgetPerDay: number;
  days: number;
  audience: string;
  total: number;
  estimatedReachMin: number;
  estimatedReachMax: number;
  status: string;
};

export type Post = {
  id: string;
  type: 'photo' | 'video' | 'reel';
  mediaUrl: string;
  thumbnailUrl: string;
  caption: string;
  location: string;
  likeCount: number;
  commentCount: number;
  shareCount: number;
  viewCount: number;
  liked: boolean;
  bookmarked: boolean;
  isSponsored: boolean;
  sponsorName: string;
  sponsorCta: string;
  sponsorHeadline: string;
  sponsorSubline: string;
  isBoosted: boolean;
  boost: Boost | null;
  allowComments: boolean;
  showLikeCount: boolean;
  audioTitle: string;
  hashtags: string[];
  topic: string;
  audience: string;
  createdAt: string;
  author: User;
};

export type Comment = {
  id: string;
  text: string;
  createdAt: string;
  likeCount: number;
  liked: boolean;
  parentId: string | null;
  author: User;
};

export type StoryItem = {
  id: string;
  mediaUrl: string;
  caption: string;
  location: string;
  createdAt: string;
  expiresAt: string;
  viewed: boolean;
  viewerCount: number;
};

export type StoryGroup = {
  user: User;
  items: StoryItem[];
};

export type NotificationItem = {
  id: string;
  type: 'like' | 'comment' | 'follow' | 'follow_request' | 'share' | 'milestone' | 'mention';
  text: string;
  previewUrl: string;
  read: boolean;
  groupCount: number;
  createdAt: string;
  postId: string | null;
  actor: User | null;
};

export type Message = {
  id: string;
  conversationId: string;
  senderId: string;
  type: 'text' | 'voice' | 'post' | 'image';
  text: string;
  mediaUrl: string;
  duration: string;
  postPreview: { mediaUrl: string; title: string; subtitle: string } | null;
  seenAt: string | null;
  createdAt: string;
};

export type Conversation = {
  id: string;
  folder: 'primary' | 'general' | 'requests';
  previewKind: 'text' | 'typing' | 'voice' | 'reel' | 'post' | 'image';
  lastMessageText: string;
  lastMessageAt: string | null;
  lastFromMe: boolean;
  unreadCount: number;
  other: User | null;
  participants: User[];
};

export type LibraryItem = {
  id: string;
  url: string;
  label: string;
};
