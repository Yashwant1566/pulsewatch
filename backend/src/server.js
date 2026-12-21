const app = require('./app');
const env = require('./config/env');
const { connectDatabase } = require('./config/database');
const { startScheduler, stopScheduler } = require('./jobs/scheduler');

async function startServer() {
  await connectDatabase();
  startScheduler();
  return app.listen(env.PORT, () => {
    console.log(`PulseWatch API listening on port ${env.PORT}`);
  });
}

if (require.main === module) {
  startServer().then((server) => {
    const shutdown = () => {
      stopScheduler();
      server.close(() => process.exit(0));
    };
    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);
  }).catch((error) => {
    console.error('Unable to start PulseWatch API:', error);
    process.exitCode = 1;
  });
}

module.exports = startServer;
