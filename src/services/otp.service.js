const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const Otp = require('../models/Otp');
const OtpAuditLog = require('../models/OtpAuditLog');
const User = require('../models/User');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

function generateOtp() {
  const min = 10 ** (env.otpLength - 1);
  const max = 10 ** env.otpLength - 1;
  return crypto.randomInt(min, max).toString();
}

async function enforceOtpLimits({ phoneE164, appClient }) {
  const recent = await Otp.findOne({ phoneE164, appId: appClient.appId, consumed: false }).sort({ createdAt: -1 });
  if (recent) {
    const waitMs = appClient.otpCooldownSeconds * 1000 - (Date.now() - recent.createdAt.getTime());
    if (waitMs > 0) throw new ApiError(429, `Please wait ${Math.ceil(waitMs / 1000)} seconds before requesting another OTP`, 'OTP_COOLDOWN');
  }
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const count = await OtpAuditLog.countDocuments({ phoneE164, appId: appClient.appId, event: 'REQUESTED', createdAt: { $gte: oneHourAgo } });
  if (count >= appClient.maxOtpRequestsPerHour) throw new ApiError(429, 'Too many OTP requests for this phone number', 'OTP_HOURLY_LIMIT');
}

async function createOtp({ phoneE164, appId }) {
  const otp = generateOtp();
  await Otp.deleteMany({ phoneE164, appId, consumed: false });
  await Otp.create({ phoneE164, appId, otpHash: await bcrypt.hash(otp, 10), expiresAt: new Date(Date.now() + env.otpExpiresMinutes * 60000) });
  return otp;
}

async function verifyOtp({ phoneE164, appId, otp }) {
  const record = await Otp.findOne({ phoneE164, appId, consumed: false }).sort({ createdAt: -1 });
  if (!record || record.expiresAt < new Date()) return { ok: false, reason: 'expired_or_missing' };
  if (record.attempts >= env.maxOtpAttempts) {
    await User.updateOne({ phoneE164 }, { isBlocked: true, blockedAt: new Date(), blockedReason: 'Too many OTP failures' });
    return { ok: false, reason: 'blocked' };
  }
  record.attempts += 1;
  const valid = await bcrypt.compare(otp, record.otpHash);
  if (!valid) { await record.save(); return { ok: false, reason: 'wrong_otp' }; }
  record.consumed = true;
  await record.save();
  return { ok: true };
}
module.exports = { enforceOtpLimits, createOtp, verifyOtp };
