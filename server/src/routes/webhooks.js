const crypto = require('crypto');
const express = require('express');
const mongoose = require('mongoose');
const { User } = require('../models');
const { asyncHandler, bad } = require('../http');
const { webhookSecret } = require('../config');

const router = express.Router();

const ACTIVE = new Set([
  'INITIAL_PURCHASE',
  'RENEWAL',
  'UNCANCELLATION',
  'NON_RENEWING_PURCHASE',
  'PRODUCT_CHANGE',
  'SUBSCRIPTION_EXTENDED',
  'TEMPORARY_ENTITLEMENT_GRANT',
]);

function secretsMatch(provided, expected) {
  const left = Buffer.from(String(provided));
  const right = Buffer.from(String(expected));
  if (!expected || left.length !== right.length) return false;
  return crypto.timingSafeEqual(left, right);
}

router.post(
  '/revenuecat',
  asyncHandler(async (req, res) => {
    const expected = webhookSecret();
    const header = req.get('authorization') || '';
    const provided = header.replace(/^Bearer\s+/i, '').trim();
    if (!secretsMatch(provided, expected)) return bad(res, 401, 'Unauthorized');

    const event = req.body && req.body.event ? req.body.event : req.body;
    if (!event || !event.type || !event.app_user_id) return bad(res, 400, 'Invalid webhook payload.');

    const entitlements = event.entitlement_ids || (event.entitlement_id ? [event.entitlement_id] : []);
    if (entitlements.length && !entitlements.includes('verified')) {
      return res.json({ ok: true, matched: false, ignored: 'entitlement' });
    }

    const appUserId = String(event.app_user_id);
    const clauses = [{ revenueCatAppUserId: appUserId }];
    if (mongoose.isValidObjectId(appUserId)) clauses.push({ _id: appUserId });
    const user = await User.findOne({ $or: clauses });
    if (!user) return res.json({ ok: true, matched: false });

    const expires = event.expiration_at_ms ? new Date(Number(event.expiration_at_ms)) : user.verifiedUntil;
    if (!user.revenueCatAppUserId) user.revenueCatAppUserId = appUserId;

    if (ACTIVE.has(event.type)) {
      user.isVerified = true;
      user.verifiedUntil = expires || null;
    } else if (event.type === 'EXPIRATION') {
      user.isVerified = false;
      user.verifiedUntil = expires || null;
    }

    await user.save();
    return res.json({ ok: true, matched: true, isVerified: user.isVerified });
  })
);

module.exports = router;
