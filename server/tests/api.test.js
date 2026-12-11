const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { Server } = require('socket.io');

process.env.JWT_SECRET = 'test-secret';
process.env.REVENUECAT_WEBHOOK_SECRET = 'whsec_test';
process.env.NODE_ENV = 'test';

const { connectDb } = require('../src/db');
const { createApp } = require('../src/app');
const { attachSocket } = require('../src/socket');
const { Story, Post, User } = require('../src/models');

let mongod;
let app;

function auth(token) {
  return { Authorization: `Bearer ${token}` };
}

async function signup(username, name = 'Test User') {
  const response = await request(app).post('/api/auth/signup').send({
    name,
    username,
    email: `${username}@example.com`,
    password: 'RangDemo123',
  });
  assert.equal(response.status, 201);
  return response.body;
}

describe('rang api', { concurrency: 1 }, () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await connectDb(mongod.getUri());
    app = createApp();
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('boots on a port and reports a connected database', async () => {
    const server = http.createServer(app);
    const io = new Server(server, { cors: { origin: '*' } });
    attachSocket(io);
    app.set('io', io);
    await new Promise((resolve) => server.listen(0, '0.0.0.0', resolve));
    const address = server.address();
    const port = address && typeof address === 'object' ? address.port : 0;
    const response = await fetch(`http://127.0.0.1:${port}/health`);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.ok, true);
    assert.equal(body.db, 'connected');
    await new Promise((resolve) => io.close(() => resolve()));
    await new Promise((resolve) => server.close(() => resolve()));
  });

  it('signs up, logs in, and rejects a bad password', async () => {
    const created = await signup('hira.malik', 'Hira Malik');
    assert.equal(created.user.username, 'hira.malik');
    assert.equal(created.user.passwordHash, undefined);
    assert.equal(JSON.stringify(created).includes('passwordHash'), false);

    const duplicate = await request(app).post('/api/auth/signup').send({
      name: 'Other',
      username: 'hira.malik',
      email: 'other@example.com',
      password: 'RangDemo123',
    });
    assert.equal(duplicate.status, 409);

    const weak = await request(app).post('/api/auth/signup').send({
      name: 'Short',
      username: 'short.pass',
      email: 'short@example.com',
      password: 'short',
    });
    assert.equal(weak.status, 400);

    const login = await request(app).post('/api/auth/login').send({ username: 'hira.malik', password: 'RangDemo123' });
    assert.equal(login.status, 200);
    assert.ok(login.body.token);

    const denied = await request(app).post('/api/auth/login').send({ username: 'hira.malik', password: 'nope-nope' });
    assert.equal(denied.status, 401);

    const me = await request(app).get('/api/auth/me').set(auth(login.body.token));
    assert.equal(me.status, 200);
    assert.equal(me.body.user.email, 'hira.malik@example.com');

    const anonymous = await request(app).get('/api/auth/me');
    assert.equal(anonymous.status, 401);

    const available = await request(app).get('/api/auth/username/hira.malik').set(auth(login.body.token));
    assert.equal(available.body.available, true);
    const taken = await request(app).get('/api/auth/username/hira.malik');
    assert.equal(taken.body.available, false);
  });

  it('creates posts, mixes a sponsored ad into the feed, and supports like, bookmark, comment, and boost', async () => {
    const author = await signup('sana.eats', 'Sana');
    const viewer = await signup('hamza.frames', 'Hamza');
    await request(app).post('/api/users/sana.eats/follow').set(auth(viewer.token));

    const created = await request(app)
      .post('/api/posts')
      .set(auth(author.token))
      .send({ type: 'photo', mediaUrl: 'https://images.example/biryani.jpg', caption: 'Sunday biryani #lahore', location: 'Lahore' });
    assert.equal(created.status, 201);
    const postId = created.body.post.id;

    await Post.create({
      author: author.user.id,
      type: 'photo',
      mediaUrl: 'https://images.example/shoe.jpg',
      caption: 'Feather Run 2',
      isSponsored: true,
      sponsorName: 'stridelab.pk',
      sponsorCta: 'Shop now',
      sponsorHeadline: 'Feather Run 2',
      sponsorSubline: 'Free delivery',
    });

    const feed = await request(app).get('/api/feed').set(auth(viewer.token));
    assert.equal(feed.status, 200);
    assert.ok(feed.body.posts.some((post) => post.id === postId));
    assert.ok(feed.body.posts.some((post) => post.isSponsored && post.sponsorCta === 'Shop now'));

    const like = await request(app).post(`/api/posts/${postId}/like`).set(auth(viewer.token));
    assert.equal(like.body.liked, true);
    const unlike = await request(app).post(`/api/posts/${postId}/like`).set(auth(viewer.token));
    assert.equal(unlike.body.liked, false);

    const saved = await request(app).post(`/api/posts/${postId}/bookmark`).set(auth(viewer.token));
    assert.equal(saved.body.bookmarked, true);

    const comment = await request(app)
      .post(`/api/posts/${postId}/comments`)
      .set(auth(viewer.token))
      .send({ text: 'This light is unreal.' });
    assert.equal(comment.status, 201);

    const notes = await request(app).get('/api/notifications').set(auth(author.token));
    assert.ok(notes.body.notifications.some((note) => note.type === 'comment'));

    const likedComment = await request(app).post(`/api/comments/${comment.body.comment.id}/like`).set(auth(author.token));
    assert.equal(likedComment.body.liked, true);

    const forbidden = await request(app)
      .post(`/api/posts/${postId}/boost`)
      .set(auth(viewer.token))
      .send({ goal: 'profile_visits', budgetPerDay: 500, days: 5 });
    assert.equal(forbidden.status, 403);

    const boost = await request(app)
      .post(`/api/posts/${postId}/boost`)
      .set(auth(author.token))
      .send({ goal: 'profile_visits', budgetPerDay: 500, days: 5, audience: 'Pakistan · 18–35' });
    assert.equal(boost.status, 200);
    assert.equal(boost.body.post.isBoosted, true);
    assert.equal(boost.body.post.boost.total, 2500);

    const detail = await request(app).get(`/api/posts/${postId}`).set(auth(viewer.token));
    assert.equal(detail.status, 200);
    assert.ok(detail.body.comments.length >= 1);

    const missing = await request(app).get('/api/posts/not-a-real-id').set(auth(viewer.token));
    assert.equal(missing.status, 404);
  });

  it('follows, lists people, unfollows, and searches explore', async () => {
    const a = await signup('bilal.trails', 'Bilal');
    const b = await signup('zain.moves', 'Zain');

    const follow = await request(app).post('/api/users/zain.moves/follow').set(auth(a.token));
    assert.equal(follow.body.following, true);

    const followers = await request(app).get('/api/users/zain.moves/followers').set(auth(a.token));
    assert.ok(followers.body.users.some((user) => user.username === 'bilal.trails'));

    const unfollow = await request(app).delete('/api/users/zain.moves/follow').set(auth(a.token));
    assert.equal(unfollow.body.following, false);

    await request(app)
      .post('/api/posts')
      .set(auth(b.token))
      .send({ mediaUrl: 'https://images.example/trail.jpg', caption: 'Chasing trails across the north', topic: 'travel' });

    const explore = await request(app).get('/api/explore').query({ q: 'trails', topic: 'travel' }).set(auth(a.token));
    assert.equal(explore.status, 200);
    assert.ok(explore.body.posts.some((post) => post.caption.includes('trails')));
    const people = await request(app).get('/api/explore').query({ q: 'zain' }).set(auth(a.token));
    assert.ok(people.body.users.some((user) => user.username === 'zain.moves'));

    const profile = await request(app).patch('/api/users/me').set(auth(a.token)).send({
      bio: 'Travel creator',
      category: 'Travel',
      website: 'bilal.example',
    });
    assert.equal(profile.status, 200);
    assert.equal(profile.body.user.bio, 'Travel creator');

    const password = await request(app)
      .post('/api/users/me/password')
      .set(auth(a.token))
      .send({ currentPassword: 'RangDemo123', newPassword: 'RangDemo456' });
    assert.equal(password.status, 200);
    const relogin = await request(app).post('/api/auth/login').send({ username: 'bilal.trails', password: 'RangDemo456' });
    assert.equal(relogin.status, 200);
  });

  it('hides expired stories and keeps fresh ones', async () => {
    const person = await signup('mehr.draws', 'Mehr');
    const created = await request(app)
      .post('/api/stories')
      .set(auth(person.token))
      .send({ mediaUrl: 'https://images.example/beach.jpg', caption: 'chasing the last light', location: 'Clifton Beach' });
    assert.equal(created.status, 201);

    const author = await User.findOne({ username: 'mehr.draws' });
    await Story.create({
      author: author._id,
      mediaUrl: 'https://images.example/old.jpg',
      caption: 'gone',
      expiresAt: new Date(Date.now() - 60 * 1000),
    });

    const list = await request(app).get('/api/stories').set(auth(person.token));
    const mine = list.body.stories.find((group) => group.user.username === 'mehr.draws');
    assert.ok(mine);
    assert.equal(mine.items.length, 1);
    assert.equal(mine.items[0].caption, 'chasing the last light');

    const view = await request(app).post(`/api/stories/${mine.items[0].id}/view`).set(auth(person.token));
    assert.equal(view.status, 200);
  });

  it('opens a conversation and stores a message', async () => {
    const a = await signup('ayesha.k', 'Ayesha');
    const b = await signup('noor.baking', 'Noor');
    const opened = await request(app).post('/api/conversations').set(auth(a.token)).send({ username: 'noor.baking' });
    assert.equal(opened.status, 201);
    const conversationId = opened.body.conversation.id;

    const sent = await request(app)
      .post(`/api/conversations/${conversationId}/messages`)
      .set(auth(a.token))
      .send({ type: 'text', text: 'Sending you the RAW file now' });
    assert.equal(sent.status, 201);

    const inbox = await request(app).get(`/api/conversations/${conversationId}/messages`).set(auth(b.token));
    assert.equal(inbox.status, 200);
    assert.equal(inbox.body.messages.at(-1).text, 'Sending you the RAW file now');
    assert.ok(inbox.body.messages.at(-1).seenAt);

    const list = await request(app).get('/api/conversations').set(auth(b.token));
    assert.ok(list.body.conversations.some((conversation) => conversation.id === conversationId));

    const empty = await request(app)
      .post(`/api/conversations/${conversationId}/messages`)
      .set(auth(a.token))
      .send({ type: 'text', text: '   ' });
    assert.equal(empty.status, 400);
  });

  it('verifies a subscriber from the RevenueCat webhook and clears them on expiration', async () => {
    const person = await signup('stride.lab', 'Stride');
    const denied = await request(app)
      .post('/api/webhooks/revenuecat')
      .send({ event: { type: 'INITIAL_PURCHASE', app_user_id: person.user.id, entitlement_ids: ['verified'] } });
    assert.equal(denied.status, 401);

    const linked = await request(app)
      .patch('/api/users/me')
      .set(auth(person.token))
      .send({ revenueCatAppUserId: person.user.id });
    assert.equal(linked.body.user.revenueCatAppUserId, person.user.id);

    const purchased = await request(app)
      .post('/api/webhooks/revenuecat')
      .set('Authorization', 'Bearer whsec_test')
      .send({
        event: {
          type: 'INITIAL_PURCHASE',
          app_user_id: person.user.id,
          entitlement_ids: ['verified'],
          expiration_at_ms: Date.now() + 30 * 86400 * 1000,
        },
      });
    assert.equal(purchased.status, 200);
    assert.equal(purchased.body.isVerified, true);

    const cancelled = await request(app)
      .post('/api/webhooks/revenuecat')
      .set('Authorization', 'Bearer whsec_test')
      .send({ event: { type: 'CANCELLATION', app_user_id: person.user.id, entitlement_ids: ['verified'] } });
    assert.equal(cancelled.body.isVerified, true);

    const expired = await request(app)
      .post('/api/webhooks/revenuecat')
      .set('Authorization', 'Bearer whsec_test')
      .send({ event: { type: 'EXPIRATION', app_user_id: person.user.id, entitlement_ids: ['verified'] } });
    assert.equal(expired.body.isVerified, false);

    const me = await request(app).get('/api/auth/me').set(auth(person.token));
    assert.equal(me.body.user.isVerified, false);

    const unknown = await request(app).get('/api/does-not-exist');
    assert.equal(unknown.status, 404);
  });

  it('keeps reels off the home feed and returns them from /api/reels', async () => {
    const person = await signup('reel.maker', 'Reels');
    await request(app)
      .post('/api/posts')
      .set(auth(person.token))
      .send({ type: 'reel', mediaUrl: 'https://images.example/paratha.jpg', caption: 'Midnight paratha flip' });
    const feed = await request(app).get('/api/feed').set(auth(person.token));
    assert.equal(feed.body.posts.some((post) => post.type === 'reel'), false);
    const reels = await request(app).get('/api/reels').set(auth(person.token));
    assert.ok(reels.body.reels.some((reel) => reel.caption.includes('paratha')));
  });
});
