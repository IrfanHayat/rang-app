const jwt = require('jsonwebtoken');
const { jwtSecret } = require('./config');
const { Conversation } = require('./models');

function attachSocket(io) {
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth && socket.handshake.auth.token;
      const payload = jwt.verify(token, jwtSecret());
      socket.userId = payload.sub;
      return next();
    } catch {
      return next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`u:${socket.userId}`);

    socket.on('conversation:join', async (conversationId) => {
      if (!conversationId) return;
      const conversation = await Conversation.findById(conversationId).select('participants');
      if (!conversation) return;
      const allowed = conversation.participants.some((participant) => String(participant) === socket.userId);
      if (!allowed) return;
      socket.join(`c:${conversationId}`);
    });

    socket.on('typing', (payload = {}) => {
      const conversationId = payload.conversationId;
      if (!conversationId) return;
      socket.to(`c:${conversationId}`).emit('typing', {
        conversationId,
        userId: socket.userId,
        isTyping: Boolean(payload.isTyping),
      });
    });
  });
}

function emitMessage(io, conversation, message) {
  if (!io || !conversation) return;
  const conversationId = String(conversation._id);
  io.to(`c:${conversationId}`).emit('message:new', message);
  for (const participant of conversation.participants || []) {
    io.to(`u:${String(participant)}`).emit('conversation:updated', { conversationId });
  }
}

module.exports = { attachSocket, emitMessage };
