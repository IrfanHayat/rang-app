const RESERVED = new Set(['me', 'suggested', 'admin', 'rang', 'api', 'support']);

function normalizeUsername(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/^@/, '');
}

function validUsername(username) {
  return /^[a-z0-9._]{3,30}$/.test(username) && !RESERVED.has(username);
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractTags(caption) {
  const tags = String(caption || '').match(/#([a-z0-9_]+)/gi) || [];
  return [...new Set(tags.map((tag) => tag.slice(1).toLowerCase()))];
}

function hasId(list, userId) {
  return (list || []).some((entry) => String(entry._id || entry) === String(userId));
}

module.exports = { RESERVED, normalizeUsername, validUsername, isEmail, escapeRegex, extractTags, hasId };
