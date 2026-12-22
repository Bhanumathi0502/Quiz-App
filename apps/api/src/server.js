const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const env = require('./config/env');
const { connectDatabase } = require('./config/db');
const { registerLiveQuizHandlers } = require('./sockets/liveQuiz.handler');

async function startServer() {
  await connectDatabase();
  const server = http.createServer(app);

  const io = new Server(server, {
    cors: {
      origin: env.corsOrigins,
      credentials: true,
    },
  });

  registerLiveQuizHandlers(io);
  app.set('io', io);

  server.listen(env.port, () => {
    console.info(`QuizMaster API running on port ${env.port} (${env.nodeEnv})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
