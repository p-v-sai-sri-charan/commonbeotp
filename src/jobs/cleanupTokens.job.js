const cron = require('node-cron');
const RefreshToken = require('../models/RefreshToken');
const logger = require('../utils/logger');

function startCleanupJob() {
  cron.schedule('0 3 * * *', async () => {
    const cutoff = new Date(Date.now() - 7 * 86400000);
    const result = await RefreshToken.deleteMany({ $or: [{ expiresAt: { $lt: new Date() } }, { revokedAt: { $lt: cutoff } }] });
    logger.info({ deleted: result.deletedCount }, 'Refresh token cleanup complete');
  });
}
module.exports = { startCleanupJob };
