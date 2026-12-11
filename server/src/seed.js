const bcrypt = require('bcryptjs');
const { connectDb } = require('./db');
const { mongoUri } = require('./config');
const { User, Post, Story, Comment, Notification, Conversation, Message } = require('./models');
const { photos } = require('./images');

const minsAgo = (minutes) => new Date(Date.now() - minutes * 60 * 1000);
const hoursAgo = (hours) => new Date(Date.now() - hours * 3600 * 1000);
const daysAgo = (days) => new Date(Date.now() - days * 86400 * 1000);

function storyWindow(createdAt) {
  return { createdAt, expiresAt: new Date(createdAt.getTime() + 24 * 3600 * 1000) };
}

async function seedDatabase() {
  await Promise.all([
    User.deleteMany({}),
    Post.deleteMany({}),
    Story.deleteMany({}),
    Comment.deleteMany({}),
    Notification.deleteMany({}),
    Conversation.deleteMany({}),
    Message.deleteMany({}),
  ]);

  const passwordHash = await bcrypt.hash('RangDemo123', 10);

  const accounts = [
    {
      key: 'hira',
      name: 'Hira Malik',
      username: 'hira.malik',
      email: 'hira@example.com',
      bio: 'Street photographer\nLahore ↔ Islamabad\nSlow travel, strong chai ☕',
      website: 'hiramalik.pk',
      avatarUrl: photos.hira,
      location: 'Lahore, Pakistan',
      category: 'Photographer',
      links: [
        { title: 'Portfolio', url: 'https://hiramalik.pk' },
        { title: 'Field notes', url: 'https://hiramalik.pk/notes' },
      ],
      interests: ['Photography', 'Travel', 'Streets'],
      highlights: [
        { title: 'Hunza', coverUrl: photos.mountains },
        { title: 'Food', coverUrl: photos.biryani },
        { title: 'Streets', coverUrl: photos.lanterns },
        { title: 'Cats', coverUrl: photos.cat },
        { title: 'Rides', coverUrl: photos.moto },
      ],
      postCount: 248,
      followerCount: 12400,
      followingCount: 389,
      subscriberCount: 42,
      lastActiveAt: new Date(),
    },
    {
      key: 'sana',
      name: 'Sana Qureshi',
      username: 'sana.eats',
      email: 'sana@example.com',
      bio: 'Home cook. Sunday dum, weekday chai.\nLahore',
      avatarUrl: photos.sana,
      location: 'Lahore, Pakistan',
      category: 'Food',
      postCount: 186,
      followerCount: 22100,
      followingCount: 410,
      highlights: [
        { title: 'Dum', coverUrl: photos.biryani },
        { title: 'Chai', coverUrl: photos.coffee },
      ],
    },
    {
      key: 'hamza',
      name: 'Hamza Raza',
      username: 'hamza.frames',
      email: 'hamza@example.com',
      bio: 'Valleys, roads, first light.',
      avatarUrl: photos.hamza,
      location: 'Hunza Valley, Gilgit-Baltistan',
      category: 'Photographer',
      postCount: 96,
      followerCount: 18400,
      followingCount: 220,
      lastActiveAt: new Date(),
      highlights: [
        { title: 'Hunza', coverUrl: photos.mountains },
        { title: 'Roads', coverUrl: photos.moto },
      ],
    },
    {
      key: 'mehr',
      name: 'Mehr Fatima',
      username: 'mehr.draws',
      email: 'mehr@example.com',
      bio: 'Painter. Chasing colour.\nKarachi',
      avatarUrl: photos.mehr,
      location: 'Karachi, Pakistan',
      category: 'Art',
      isVerified: true,
      verifiedUntil: daysAgo(-40),
      postCount: 140,
      followerCount: 30200,
      followingCount: 180,
      highlights: [{ title: 'Colour', coverUrl: photos.sunset }],
    },
    {
      key: 'bilal',
      name: 'Bilal Ahmed',
      username: 'bilal.trails',
      email: 'bilal@example.com',
      bio: 'Travel creator\nChasing trails across the north.\nTrek guides, gear reviews, honest views.',
      avatarUrl: photos.bilal,
      location: 'Northern Pakistan',
      category: 'Travel',
      isVerified: true,
      verifiedUntil: daysAgo(-60),
      isCreator: true,
      postCount: 412,
      followerCount: 86300,
      followingCount: 204,
      highlights: [
        { title: 'K2 trek', coverUrl: photos.peaks },
        { title: 'Hunza', coverUrl: photos.mountains },
        { title: 'Cities', coverUrl: photos.city },
        { title: 'Locals', coverUrl: photos.travel },
        { title: 'Camp', coverUrl: photos.camp },
      ],
    },
    {
      key: 'zain',
      name: 'Zain Malik',
      username: 'zain.moves',
      email: 'zain@example.com',
      bio: 'Street food, one city at a time.',
      avatarUrl: photos.zain,
      location: 'Lahore, Pakistan',
      category: 'Food',
      postCount: 88,
      followerCount: 54000,
      followingCount: 120,
    },
    {
      key: 'ayesha',
      name: 'Ayesha Khan',
      username: 'ayesha.k',
      email: 'ayesha@example.com',
      bio: 'Soft light and slower mornings.',
      avatarUrl: photos.ayesha,
      location: 'Islamabad, Pakistan',
      category: 'Photography',
      postCount: 64,
      followerCount: 4200,
      followingCount: 510,
    },
    {
      key: 'noor',
      name: 'Noor Zahra',
      username: 'noor.baking',
      email: 'noor@example.com',
      bio: 'Cakes, cardamom, and late nights.',
      avatarUrl: photos.noor,
      location: 'Karachi, Pakistan',
      category: 'Food',
      postCount: 51,
      followerCount: 9800,
      followingCount: 300,
    },
    {
      key: 'stride',
      name: 'Stride Lab',
      username: 'stridelab.pk',
      email: 'hello@stridelab.pk',
      bio: 'Light, springy shoes built for Lahore mornings.',
      avatarUrl: photos.stride,
      website: 'stridelab.pk',
      location: 'Lahore, Pakistan',
      category: 'Brand',
      isVerified: true,
      verifiedUntil: daysAgo(-90),
      postCount: 24,
      followerCount: 8900,
      followingCount: 12,
    },
    {
      key: 'imran',
      name: 'Imran Qazi',
      username: 'imran.clicks',
      email: 'imran@example.com',
      bio: 'Friday frames.',
      avatarUrl: photos.imran,
      isPrivate: true,
      postCount: 12,
      followerCount: 340,
      followingCount: 400,
    },
    {
      key: 'sara',
      name: 'Sara Iqbal',
      username: 'sara.lens',
      email: 'sara@example.com',
      bio: 'Portraits and tea.',
      avatarUrl: photos.sara,
      postCount: 20,
      followerCount: 890,
      followingCount: 210,
    },
    {
      key: 'omar',
      name: 'Omar Farooq',
      username: 'omar.eats',
      email: 'omar@example.com',
      bio: 'Karachi after dark.',
      avatarUrl: photos.omar,
      postCount: 15,
      followerCount: 1200,
      followingCount: 180,
    },
  ];

  const users = {};
  for (const account of accounts) {
    const { key, ...fields } = account;
    users[key] = await User.create({ ...fields, passwordHash, lastActiveAt: fields.lastActiveAt || hoursAgo(3) });
  }

  const { hira, sana, hamza, mehr, bilal, zain, ayesha, noor, stride, imran, sara, omar } = users;

  function link(follower, followee) {
    if (!followee.followers.some((id) => String(id) === String(follower._id))) followee.followers.push(follower._id);
    if (!follower.following.some((id) => String(id) === String(followee._id))) follower.following.push(followee._id);
  }

  for (const person of [sana, hamza, bilal, zain, noor, stride]) link(hira, person);
  link(sana, bilal);
  link(hamza, bilal);
  for (const person of [sana, hamza, mehr, bilal, ayesha, zain, noor]) link(person, hira);
  hira.followRequests = [imran._id, sara._id, omar._id];
  hira.subscribers = [ayesha._id, noor._id];
  await Promise.all(Object.values(users).map((user) => user.save()));

  const posts = {};
  const postSpecs = [
    ['biryani', sana, { type: 'photo', mediaUrl: photos.biryani, caption: 'Sunday biryani done right. Slow dum, saffron, and extra raita 🍋', location: 'Lahore, Pakistan', likeCount: 2100, commentCount: 148, topic: 'food', createdAt: hoursAgo(2) }],
    ['curry', sana, { type: 'photo', mediaUrl: photos.curry, caption: 'Weeknight salan, extra dhania.', location: 'Lahore, Pakistan', likeCount: 860, commentCount: 41, topic: 'food', createdAt: daysAgo(2) }],
    ['hunza', hamza, { type: 'photo', mediaUrl: photos.mountains, caption: 'First light over the valley. Worth every hour of the drive up. #hunza #sunrise', location: 'Hunza Valley, Gilgit-Baltistan', likeCount: 5800, commentCount: 86, topic: 'travel', createdAt: hoursAgo(8) }],
    ['peaks', bilal, { type: 'photo', mediaUrl: photos.peaks, caption: 'The ridge before breakfast. #k2', location: 'Baltoro', likeCount: 12400, commentCount: 320, topic: 'travel', createdAt: daysAgo(1) }],
    ['lake', bilal, { type: 'photo', mediaUrl: photos.lake, caption: 'Still water, loud thoughts.', location: 'Attabad', likeCount: 6400, commentCount: 90, topic: 'travel', createdAt: daysAgo(3) }],
    ['camp', bilal, { type: 'photo', mediaUrl: photos.camp, caption: 'Camp night. The stove did most of the talking.', location: 'Hopar', likeCount: 4100, commentCount: 70, topic: 'travel', createdAt: daysAgo(4) }],
    ['city', bilal, { type: 'photo', mediaUrl: photos.city, caption: 'Cities in between the trails.', location: 'Gilgit', likeCount: 2300, commentCount: 40, topic: 'travel', createdAt: daysAgo(6) }],
    ['locals', bilal, { type: 'photo', mediaUrl: photos.travel, caption: 'Locals who know the weather better than the forecast.', location: 'Gojal', likeCount: 5100, commentCount: 88, topic: 'travel', createdAt: daysAgo(5) }],
    ['coast', bilal, { type: 'photo', mediaUrl: photos.coast, caption: 'A different kind of north.', location: 'Karimabad', likeCount: 2800, commentCount: 33, topic: 'travel', createdAt: daysAgo(8) }],
    ['colour', mehr, { type: 'photo', mediaUrl: photos.sun, caption: 'Saving this light for the canvas. #art', location: 'Karachi, Pakistan', likeCount: 3400, commentCount: 120, topic: 'art', createdAt: hoursAgo(10) }],
    ['paratha', zain, { type: 'reel', mediaUrl: photos.grill, caption: 'Midnight paratha flip 🔥 Which street should I film next? #streetfood #lahore', location: 'Lahore, Pakistan', likeCount: 48200, commentCount: 1204, shareCount: 3100, viewCount: 1200000, topic: 'food', audioTitle: 'Original audio · zain.moves', createdAt: hoursAgo(3) }],
    ['roti', zain, { type: 'reel', mediaUrl: photos.roti, caption: 'The tawa that has seen things. #streetfood', location: 'Lahore, Pakistan', likeCount: 9100, commentCount: 240, shareCount: 400, topic: 'food', audioTitle: 'Original audio · zain.moves', createdAt: daysAgo(2) }],
    ['lights', hira, { type: 'photo', mediaUrl: photos.lanterns, caption: 'Old city lights, 6:40 PM ✨', location: 'Lahore, Pakistan', likeCount: 3200, commentCount: 96, topic: 'travel', createdAt: daysAgo(1) }],
    ['window', hira, { type: 'photo', mediaUrl: photos.coffee, caption: 'Strong chai, weak excuses.', location: 'Lahore, Pakistan', likeCount: 1800, commentCount: 42, topic: 'food', createdAt: daysAgo(2) }],
    ['cat', hira, { type: 'photo', mediaUrl: photos.cat, caption: 'Shop cat, unpaid intern.', location: 'Lahore, Pakistan', likeCount: 4500, commentCount: 210, topic: 'pets', createdAt: daysAgo(3) }],
    ['flowers', hira, { type: 'photo', mediaUrl: photos.flowers, caption: 'The flower street still smells like rain.', location: 'Lahore, Pakistan', likeCount: 2100, commentCount: 38, topic: 'art', createdAt: daysAgo(4) }],
    ['ride', hira, { type: 'photo', mediaUrl: photos.moto, caption: 'Out before the heat. #rides', location: 'Islamabad, Pakistan', likeCount: 1670, commentCount: 29, topic: 'travel', createdAt: daysAgo(5) }],
    ['marble', hira, { type: 'photo', mediaUrl: photos.taj, caption: 'Marble, morning, no rush.', location: 'Agra', likeCount: 2900, commentCount: 61, topic: 'travel', createdAt: daysAgo(9) }],
    ['market', hira, { type: 'photo', mediaUrl: photos.medina, caption: 'Night market, one roll left.', location: 'Lahore, Pakistan', likeCount: 1540, commentCount: 22, topic: 'art', createdAt: daysAgo(7) }],
    ['valley', hira, { type: 'photo', mediaUrl: photos.cabin, caption: 'A room with a valley.', location: 'Hunza Valley', likeCount: 6100, commentCount: 140, topic: 'travel', createdAt: daysAgo(6) }],
    ['rain', hira, { type: 'reel', mediaUrl: photos.city, caption: 'Rain on the mall road. #lahore', location: 'Lahore, Pakistan', likeCount: 8700, commentCount: 190, shareCount: 640, viewCount: 12840, topic: 'travel', audioTitle: 'Original audio · hira.malik', createdAt: daysAgo(2) }],
    ['salad', noor, { type: 'photo', mediaUrl: photos.dining, caption: 'A table that took all afternoon.', location: 'Karachi, Pakistan', likeCount: 980, commentCount: 24, topic: 'food', createdAt: daysAgo(3) }],
    ['shoe', stride, { type: 'photo', mediaUrl: photos.shoe, caption: 'Light, springy, built for Lahore mornings. From Rs 6,499.', location: '', likeCount: 1200, commentCount: 64, topic: 'travel', isSponsored: true, sponsorName: 'stridelab.pk', sponsorCta: 'Shop now', sponsorHeadline: 'Feather Run 2', sponsorSubline: 'Free delivery', createdAt: hoursAgo(1) }],
  ];

  for (const [key, author, fields] of postSpecs) {
    posts[key] = await Post.create({
      author: author._id,
      thumbnailUrl: fields.mediaUrl,
      allowComments: true,
      showLikeCount: true,
      hashtags: (fields.caption.match(/#([a-z0-9_]+)/gi) || []).map((tag) => tag.slice(1).toLowerCase()),
      ...fields,
    });
  }

  await Comment.create([
    { post: posts.hunza._id, author: sana._id, text: 'This light is unreal. Which month did you go?', likeCount: 24, createdAt: hoursAgo(2) },
    { post: posts.hunza._id, author: mehr._id, text: 'Painting this tonight, thank you for the inspiration 🧡', likeCount: 9, createdAt: hoursAgo(1) },
    { post: posts.biryani._id, author: hira._id, text: 'Saving this for Sunday. The raita looks dangerous.', likeCount: 18, createdAt: hoursAgo(1) },
    { post: posts.lights._id, author: bilal._id, text: 'Absolutely stunning light!', likeCount: 31, createdAt: hoursAgo(1) },
  ]);

  const storySpecs = [
    [mehr, photos.sunsetBeach, 'chasing the last light', 'Clifton Beach', hoursAgo(2)],
    [sana, photos.biryani, 'dum is done', 'Lahore', hoursAgo(5)],
    [hamza, photos.mountains, 'first light', 'Hunza Valley', hoursAgo(6)],
    [bilal, photos.camp, 'stove on, stars out', 'Hopar', hoursAgo(8)],
    [zain, photos.grill, 'one more flip', 'Lahore', hoursAgo(4)],
  ];
  for (const [author, mediaUrl, caption, location, createdAt] of storySpecs) {
    await Story.create({ author: author._id, mediaUrl, caption, location, ...storyWindow(createdAt) });
  }

  await Notification.create([
    { recipient: hira._id, actor: ayesha._id, type: 'follow_request', text: 'ayesha.k + 11 others', groupCount: 12, previewUrl: '', read: false, createdAt: hoursAgo(3) },
    { recipient: hira._id, actor: sana._id, type: 'like', post: posts.lights._id, text: 'liked your photo', previewUrl: photos.lanterns, read: false, createdAt: minsAgo(2) },
    { recipient: hira._id, actor: hamza._id, type: 'like', post: posts.rain._id, text: 'liked your reel', previewUrl: photos.city, groupCount: 13, read: false, createdAt: minsAgo(14) },
    { recipient: hira._id, actor: mehr._id, type: 'follow', text: 'started following you', read: false, createdAt: minsAgo(35) },
    { recipient: hira._id, actor: bilal._id, type: 'comment', post: posts.lights._id, text: 'Absolutely stunning light!', previewUrl: photos.lanterns, read: false, createdAt: hoursAgo(1) },
    { recipient: hira._id, type: 'milestone', post: posts.rain._id, text: 'Your reel just passed 10K views 🎉', previewUrl: photos.city, read: true, createdAt: daysAgo(2) },
    { recipient: hira._id, actor: zain._id, type: 'share', post: posts.lights._id, text: 'shared your post', previewUrl: photos.lanterns, read: true, createdAt: daysAgo(3) },
  ]);

  async function thread({ other, folder, previewKind, lastMessageText, lastSender, lastMessageAt, unread, messages }) {
    const conversation = await Conversation.create({
      participants: [hira._id, other._id],
      folder,
      previewKind,
      lastMessageText,
      lastMessageAt,
      lastSender: lastSender._id,
      unread: { [String(hira._id)]: unread, [String(other._id)]: 0 },
    });
    if (messages.length) {
      await Message.insertMany(messages.map((message) => ({ ...message, conversation: conversation._id })));
    }
    return conversation;
  }

  await thread({
    other: hamza,
    folder: 'primary',
    previewKind: 'typing',
    lastMessageText: 'Typing…',
    lastSender: hamza,
    lastMessageAt: new Date(),
    unread: 0,
    messages: [
      { sender: hamza._id, type: 'text', text: 'Your Lahore street shot is unreal 🔥', createdAt: minsAgo(48) },
      { sender: hira._id, type: 'text', text: 'Thank you! Golden hour did the heavy lifting', createdAt: minsAgo(44) },
      {
        sender: hamza._id,
        type: 'post',
        text: '',
        postPreview: { mediaUrl: photos.lanterns, title: 'Old city lights, 6:40 PM ✨', subtitle: 'hira.malik' },
        createdAt: minsAgo(36),
      },
      { sender: hamza._id, type: 'voice', text: '', duration: '0:14', mediaUrl: photos.lanterns, createdAt: minsAgo(32) },
      { sender: hira._id, type: 'text', text: 'Sending you the RAW file now 📸', createdAt: minsAgo(22), seenAt: minsAgo(18) },
    ],
  });

  await thread({
    other: sana,
    folder: 'primary',
    previewKind: 'reel',
    lastMessageText: 'Sent a reel',
    lastSender: sana,
    lastMessageAt: minsAgo(5),
    unread: 2,
    messages: [
      { sender: sana._id, type: 'text', text: 'You around this Sunday?', createdAt: hoursAgo(5) },
      { sender: sana._id, type: 'text', text: 'Sent a reel', createdAt: minsAgo(5) },
    ],
  });

  await thread({
    other: mehr,
    folder: 'primary',
    previewKind: 'voice',
    lastMessageText: 'Voice message · 0:14',
    lastSender: mehr,
    lastMessageAt: minsAgo(32),
    unread: 1,
    messages: [{ sender: mehr._id, type: 'voice', duration: '0:14', text: 'Voice message', mediaUrl: photos.sunset, createdAt: minsAgo(32) }],
  });

  await thread({
    other: bilal,
    folder: 'primary',
    previewKind: 'text',
    lastMessageText: 'Haha yes, next weekend then!',
    lastSender: bilal,
    lastMessageAt: hoursAgo(2),
    unread: 0,
    messages: [
      { sender: hira._id, type: 'text', text: 'Is the Hunza road open this week?', createdAt: hoursAgo(3) },
      { sender: bilal._id, type: 'text', text: 'Haha yes, next weekend then!', createdAt: hoursAgo(2), seenAt: hoursAgo(2) },
    ],
  });

  await thread({
    other: ayesha,
    folder: 'primary',
    previewKind: 'text',
    lastMessageText: 'Sent you the photos 📷',
    lastSender: hira,
    lastMessageAt: daysAgo(1),
    unread: 0,
    messages: [{ sender: hira._id, type: 'text', text: 'Sent you the photos 📷', createdAt: daysAgo(1), seenAt: daysAgo(1) }],
  });

  await thread({
    other: noor,
    folder: 'general',
    previewKind: 'text',
    lastMessageText: 'That chai recipe?',
    lastSender: noor,
    lastMessageAt: daysAgo(2),
    unread: 0,
    messages: [{ sender: noor._id, type: 'text', text: 'That chai recipe?', createdAt: daysAgo(2) }],
  });

  await thread({
    other: imran,
    folder: 'requests',
    previewKind: 'text',
    lastMessageText: 'Loved the Hunza frames — can I ask about the lens?',
    lastSender: imran,
    lastMessageAt: hoursAgo(6),
    unread: 1,
    messages: [{ sender: imran._id, type: 'text', text: 'Loved the Hunza frames — can I ask about the lens?', createdAt: hoursAgo(6) }],
  });

  await thread({
    other: sara,
    folder: 'requests',
    previewKind: 'text',
    lastMessageText: 'Hi Hira, would you look at a portrait series?',
    lastSender: sara,
    lastMessageAt: hoursAgo(9),
    unread: 1,
    messages: [{ sender: sara._id, type: 'text', text: 'Hi Hira, would you look at a portrait series?', createdAt: hoursAgo(9) }],
  });

  await thread({
    other: omar,
    folder: 'requests',
    previewKind: 'text',
    lastMessageText: 'Karachi night market this Friday?',
    lastSender: omar,
    lastMessageAt: daysAgo(1),
    unread: 1,
    messages: [{ sender: omar._id, type: 'text', text: 'Karachi night market this Friday?', createdAt: daysAgo(1) }],
  });

  return { users: Object.keys(users).length, posts: Object.keys(posts).length };
}

async function seedIfEmpty() {
  const count = await User.countDocuments();
  if (count > 0) {
    console.log(`rang already has ${count} users; leaving the database as it is.`);
    return false;
  }
  const summary = await seedDatabase();
  console.log(`Seeded empty rang database with ${summary.users} people and ${summary.posts} posts.`);
  console.log('Demo login: hira.malik / RangDemo123');
  return true;
}

async function main() {
  if (process.env.NODE_ENV === 'production' && process.env.SEED_CONFIRM !== 'yes') {
    console.error('Refusing to seed while NODE_ENV=production. Set SEED_CONFIRM=yes to override.');
    process.exit(1);
  }
  await connectDb(mongoUri);
  const summary = await seedDatabase();
  console.log(`Seeded rang with ${summary.users} people and ${summary.posts} posts.`);
  console.log('Demo login: hira.malik / RangDemo123');
  const mongoose = require('mongoose');
  await mongoose.disconnect();
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

module.exports = { seedDatabase, seedIfEmpty };
