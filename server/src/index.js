const http = require('http');
const { Server } = require('socket.io');
const { createApp } = require('./app');
const { connectDb } = require('./db');
const { port, mongoUri } = require('./config');
const { attachSocket } = require('./socket');
const { seedIfEmpty } = require('./seed');

async function main() {
  await connectDb(mongoUri);
  await seedIfEmpty();
  const app = createApp();
  const server = http.createServer(app);
  const io = new Server(server, { cors: { origin: '*' } });
  attachSocket(io);
  app.set('io', io);

  server.listen(port, '0.0.0.0', () => {
    console.log(`rang api listening on 0.0.0.0:${port}`);
  });

  function shutdown() {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10_000).unref();
  }
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
