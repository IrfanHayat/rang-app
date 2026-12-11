const express = require('express');
const { library } = require('../images');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/library', requireAuth, (_req, res) => {
  res.json({ items: library });
});

module.exports = router;
