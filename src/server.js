const app = require('./app');
const connectDB = require('./config/db');
const env = require('./config/env');
const logger = require('./utils/logger');
const { startCleanupJob } = require('./jobs/cleanupTokens.job');

connectDB().then(() => {
  if (env.nodeEnv !== 'test') startCleanupJob();
  app.listen(env.port, () => logger.info(`Auth server running on port ${env.port}`));
}).catch((err) => { logger.error({ err }, 'Server failed'); process.exit(1); });
