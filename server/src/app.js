const express = require('express');
const cors = require('cors');
const { dbStatus } = require('./db');
const authRoutes = require('./routes/auth');
const feedRoutes = require('./routes/feed');
const reelRoutes = require('./routes/reels');
const storyRoutes = require('./routes/stories');
const postRoutes = require('./routes/posts');
const commentRoutes = require('./routes/comments');
const exploreRoutes = require('./routes/explore');
const userRoutes = require('./routes/users');
const notificationRoutes = require('./routes/notifications');
const conversationRoutes = require('./routes/conversations');
const webhookRoutes = require('./routes/webhooks');
const mediaRoutes = require('./routes/media');

function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.get('/health', (_req, res) => {
    const db = dbStatus();
    const ok = db === 'connected';
    res.status(ok ? 200 : 503).json({ ok, db });
  });

  app.get('/', (_req, res) => {
    res.json({ name: 'rang', ok: true });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/feed', feedRoutes);
  app.use('/api/reels', reelRoutes);
  app.use('/api/stories', storyRoutes);
  app.use('/api/posts', postRoutes);
  app.use('/api/comments', commentRoutes);
  app.use('/api/explore', exploreRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/conversations', conversationRoutes);
  app.use('/api/webhooks', webhookRoutes);
  app.use('/api/media', mediaRoutes);

  app.use((req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  app.use((err, _req, res, _next) => {
    if (err.name === 'CastError') return res.status(404).json({ error: 'Not found' });
    const status = err.status || 500;
    if (status >= 500) console.error(err);
    return res.status(status).json({ error: status >= 500 ? 'Server error' : err.message });
  });

  return app;
}

module.exports = { createApp };
