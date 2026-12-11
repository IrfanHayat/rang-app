function idOf(value) {
  if (!value) return '';
  if (value._id) return String(value._id);
  return String(value);
}

function viewerSets(user) {
  if (!user) return null;
  return {
    id: idOf(user),
    following: new Set((user.following || []).map(idOf)),
    followers: new Set((user.followers || []).map(idOf)),
  };
}

function userDto(user, viewer) {
  if (!user) return null;
  const id = idOf(user);
  const viewerId = viewer ? viewer.id || (typeof viewer === 'string' ? viewer : '') : '';
  const following = viewer && viewer.following;
  const followers = viewer && viewer.followers;
  const isMe = Boolean(viewerId && viewerId === id);
  const isFollowing = following && typeof following.has === 'function' ? following.has(id) : false;
  const isFollowedBy = followers && typeof followers.has === 'function' ? followers.has(id) : false;
  const subscribers = user.subscribers || [];
  const requests = user.followRequests || [];
  const activeNow = Boolean(
    user.showActivityStatus !== false &&
      user.lastActiveAt &&
      Date.now() - new Date(user.lastActiveAt).getTime() < 5 * 60 * 1000
  );

  const dto = {
    id,
    name: user.name,
    username: user.username,
    bio: user.bio || '',
    website: user.website || '',
    avatarUrl: user.avatarUrl || '',
    location: user.location || '',
    category: user.category || '',
    links: user.links || [],
    interests: user.interests || [],
    highlights: user.highlights || [],
    isVerified: Boolean(user.isVerified),
    verifiedUntil: user.verifiedUntil || null,
    followerCount: user.followerCount || 0,
    followingCount: user.followingCount || 0,
    postCount: user.postCount || 0,
    subscriberCount: user.subscriberCount || 0,
    isPrivate: Boolean(user.isPrivate),
    isCreator: Boolean(user.isCreator),
    activeNow,
    isFollowing: isMe ? false : isFollowing,
    isFollowedBy: isMe ? false : isFollowedBy,
    isSubscribed: viewerId ? subscribers.some((entry) => idOf(entry) === viewerId) : false,
    followRequestPending: viewerId ? requests.some((entry) => idOf(entry) === viewerId) : false,
    isMe,
  };

  if (isMe) {
    dto.email = user.email;
    dto.darkMode = Boolean(user.darkMode);
    dto.language = user.language || 'English (Pakistan)';
    dto.showActivityStatus = user.showActivityStatus !== false;
    dto.revenueCatAppUserId = user.revenueCatAppUserId || '';
  }

  return dto;
}

function postDto(post, viewer) {
  const author = post.author && post.author.username ? userDto(post.author, viewer) : { id: idOf(post.author) };
  const viewerId = viewer ? viewer.id : '';
  return {
    id: idOf(post),
    type: post.type,
    mediaUrl: post.mediaUrl,
    thumbnailUrl: post.thumbnailUrl || post.mediaUrl,
    caption: post.caption || '',
    location: post.location || '',
    likeCount: post.likeCount || 0,
    commentCount: post.commentCount || 0,
    shareCount: post.shareCount || 0,
    viewCount: post.viewCount || 0,
    liked: viewerId ? (post.likes || []).some((entry) => idOf(entry) === viewerId) : false,
    bookmarked: viewerId ? (post.bookmarks || []).some((entry) => idOf(entry) === viewerId) : false,
    isSponsored: Boolean(post.isSponsored),
    sponsorName: post.sponsorName || '',
    sponsorCta: post.sponsorCta || '',
    sponsorHeadline: post.sponsorHeadline || '',
    sponsorSubline: post.sponsorSubline || '',
    isBoosted: Boolean(post.isBoosted),
    boost: post.boost || null,
    allowComments: post.allowComments !== false,
    showLikeCount: post.showLikeCount !== false,
    audioTitle: post.audioTitle || '',
    hashtags: post.hashtags || [],
    topic: post.topic || '',
    audience: post.audience || 'Everyone',
    createdAt: post.createdAt,
    author,
  };
}

function commentDto(comment, viewer) {
  const viewerId = viewer ? viewer.id : '';
  return {
    id: idOf(comment),
    text: comment.text,
    createdAt: comment.createdAt,
    likeCount: comment.likeCount || 0,
    liked: viewerId ? (comment.likes || []).some((entry) => idOf(entry) === viewerId) : false,
    parentId: comment.parent ? idOf(comment.parent) : null,
    author: comment.author && comment.author.username ? userDto(comment.author, viewer) : { id: idOf(comment.author) },
  };
}

function notificationDto(note, viewer) {
  return {
    id: idOf(note),
    type: note.type,
    text: note.text || '',
    previewUrl: note.previewUrl || '',
    read: Boolean(note.read),
    groupCount: note.groupCount || 0,
    createdAt: note.createdAt,
    postId: note.post ? idOf(note.post) : null,
    actor: note.actor && note.actor.username ? userDto(note.actor, viewer) : null,
  };
}

function messageDto(message) {
  return {
    id: idOf(message),
    conversationId: idOf(message.conversation),
    senderId: idOf(message.sender),
    type: message.type,
    text: message.text || '',
    mediaUrl: message.mediaUrl || '',
    duration: message.duration || '',
    postPreview: message.postPreview || null,
    seenAt: message.seenAt || null,
    createdAt: message.createdAt,
  };
}

function unreadFor(conversation, userId) {
  if (!conversation.unread) return 0;
  const key = String(userId);
  if (typeof conversation.unread.get === 'function') return conversation.unread.get(key) || 0;
  return conversation.unread[key] || 0;
}

function conversationDto(conversation, viewer) {
  const viewerId = viewer ? viewer.id : '';
  const participants = (conversation.participants || []).map((person) =>
    person && person.username ? userDto(person, viewer) : { id: idOf(person) }
  );
  const other = participants.find((person) => person.id !== viewerId) || null;
  const lastSender = conversation.lastSender ? idOf(conversation.lastSender) : '';
  return {
    id: idOf(conversation),
    folder: conversation.folder,
    previewKind: conversation.previewKind || 'text',
    lastMessageText: conversation.lastMessageText || '',
    lastMessageAt: conversation.lastMessageAt,
    lastFromMe: Boolean(lastSender && lastSender === viewerId),
    unreadCount: unreadFor(conversation, viewerId),
    other,
    participants,
  };
}

module.exports = {
  idOf,
  viewerSets,
  userDto,
  postDto,
  commentDto,
  notificationDto,
  messageDto,
  conversationDto,
  unreadFor,
};
