const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config');
const { User } = require('../models');
const { HttpError } = require('../http');
const { viewerSets } = require('../presenters');

function readToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

function requireAuth(req, res, next) {
  const token = readToken(req);
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const payload = jwt.verify(token, jwtSecret());
    req.userId = payload.sub;
    return next();
  } catch {
    return res.status(401).json({ error: 'Unauthorized' });
  }
}

function optionalAuth(req, _res, next) {
  const token = readToken(req);
  if (!token) return next();
  try {
    const payload = jwt.verify(token, jwtSecret());
    req.userId = payload.sub;
  } catch {
    /* anonymous */
  }
  return next();
}

function signToken(user) {
  return jwt.sign({ sub: String(user._id), username: user.username }, jwtSecret(), { expiresIn: '30d' });
}

async function requireUser(req) {
  const user = await User.findById(req.userId);
  if (!user) throw HttpError(401, 'Unauthorized');
  return user;
}

function touchActivity(user) {
  const stale = !user.lastActiveAt || Date.now() - new Date(user.lastActiveAt).getTime() > 60 * 1000;
  if (stale && user.showActivityStatus !== false) {
    user.lastActiveAt = new Date();
    return user.save();
  }
  return Promise.resolve(user);
}

module.exports = { requireAuth, optionalAuth, signToken, requireUser, touchActivity, viewerSets };
