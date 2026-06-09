const mongoose = require('mongoose');

const otpAuditLogSchema = new mongoose.Schema({
  phoneE164: { type: String, required: true, index: true },
  appId: { type: String, required: true, lowercase: true, index: true },
  event: { type: String, enum: ['REQUESTED', 'SENT', 'SEND_FAILED', 'VERIFY_SUCCESS', 'VERIFY_FAILED', 'BLOCKED'], required: true },
  provider: String,
  ip: String,
  userAgent: String,
  meta: mongoose.Schema.Types.Mixed,
}, { timestamps: true });

module.exports = mongoose.model('OtpAuditLog', otpAuditLogSchema);
