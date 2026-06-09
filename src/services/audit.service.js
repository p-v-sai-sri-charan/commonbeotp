const OtpAuditLog = require('../models/OtpAuditLog');
const logger = require('../utils/logger');

async function logOtpEvent({ req, phoneE164, appId, event, provider, meta }) {
  try {
    await OtpAuditLog.create({
      phoneE164, appId, event, provider,
      ip: req?.ip,
      userAgent: req?.headers?.['user-agent'],
      meta,
    });
  } catch (err) {
    logger.error({ err }, 'Failed to write OTP audit log');
  }
}
module.exports = { logOtpEvent };
