const { z } = require('zod');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const RefreshToken = require('../models/RefreshToken');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');
const { sha256 } = require('../utils/hash');
const { normalizePhone } = require('../utils/phone');
const { enforceOtpLimits, createOtp, verifyOtp } = require('../services/otp.service');
const { sendWhatsappOtp } = require('../services/whatsapp.service');
const { logOtpEvent } = require('../services/audit.service');
const { signAccessToken, createRefreshToken, rotateRefreshToken } = require('../services/token.service');

const requestOtpSchema = z.object({ phone: z.string().min(6), country: z.string().length(2).default('IN'), appId: z.string().min(2).max(50) });
const verifyOtpSchema = z.object({
  phone: z.string().min(6), country: z.string().length(2).default('IN'), appId: z.string().min(2).max(50), otp: z.string().min(4).max(8), deviceName: z.string().max(100).optional(),
  profile: z.object({ name: z.string().optional(), email: z.string().email().optional(), avatar: z.string().url().optional() }).optional(),
});

exports.requestOtp = async (req, res) => {
  const body = requestOtpSchema.parse(req.body);
  body.appId = body.appId.toLowerCase();
  const phoneData = normalizePhone(body.phone, body.country);
  await enforceOtpLimits({ phoneE164: phoneData.phoneE164, appClient: req.appClient });
  await logOtpEvent({ req, phoneE164: phoneData.phoneE164, appId: body.appId, event: 'REQUESTED', provider: env.whatsappProvider });
  const otp = await createOtp({ phoneE164: phoneData.phoneE164, appId: body.appId });
  try {
    const providerResponse = await sendWhatsappOtp({ phoneE164: phoneData.phoneE164, otp, appId: body.appId });
    await logOtpEvent({ req, phoneE164: phoneData.phoneE164, appId: body.appId, event: 'SENT', provider: providerResponse.provider, meta: providerResponse });
  } catch (err) {
    await logOtpEvent({ req, phoneE164: phoneData.phoneE164, appId: body.appId, event: 'SEND_FAILED', provider: env.whatsappProvider, meta: { message: err.message } });
    throw new ApiError(502, 'Failed to send WhatsApp OTP', 'OTP_SEND_FAILED');
  }
  res.json({ success: true, message: 'OTP sent successfully', expiresInMinutes: env.otpExpiresMinutes });
};

exports.verifyOtp = async (req, res) => {
  const body = verifyOtpSchema.parse(req.body);
  body.appId = body.appId.toLowerCase();
  const phoneData = normalizePhone(body.phone, body.country);
  const result = await verifyOtp({ phoneE164: phoneData.phoneE164, appId: body.appId, otp: body.otp });
  if (!result.ok) {
    await logOtpEvent({ req, phoneE164: phoneData.phoneE164, appId: body.appId, event: result.reason === 'blocked' ? 'BLOCKED' : 'VERIFY_FAILED', provider: env.whatsappProvider, meta: result });
    throw new ApiError(401, result.reason === 'blocked' ? 'Account blocked due to too many OTP failures' : 'Invalid or expired OTP', 'OTP_INVALID');
  }
  let user = await User.findOne({ phoneE164: phoneData.phoneE164 });
  if (user?.isBlocked) throw new ApiError(403, 'Account is blocked', 'USER_BLOCKED');
  if (!user) {
    user = await User.create({ phoneE164: phoneData.phoneE164, countryCode: phoneData.countryCode, nationalNumber: phoneData.nationalNumber, apps: [{ appId: body.appId, role: req.appClient.defaultRole, profile: body.profile || {}, lastLoginAt: new Date() }] });
  } else {
    const appProfile = user.apps.find((a) => a.appId === body.appId);
    if (!appProfile) user.apps.push({ appId: body.appId, role: req.appClient.defaultRole, profile: body.profile || {}, lastLoginAt: new Date() });
    else {
      if (!appProfile.isActive) throw new ApiError(403, 'App access disabled', 'APP_ACCESS_DISABLED');
      appProfile.lastLoginAt = new Date();
      if (body.profile) appProfile.profile = { ...appProfile.profile, ...body.profile };
    }
    await user.save();
  }
  const appProfile = user.apps.find((a) => a.appId === body.appId);
  await logOtpEvent({ req, phoneE164: phoneData.phoneE164, appId: body.appId, event: 'VERIFY_SUCCESS', provider: env.whatsappProvider });
  const accessToken = signAccessToken(user, appProfile);
  const refreshToken = await createRefreshToken({ user, appId: body.appId, req, deviceName: body.deviceName });
  res.json({ success: true, user: { id: user._id, phone: user.phoneE164, appId: appProfile.appId, role: appProfile.role, profile: appProfile.profile }, tokens: { accessToken, refreshToken, tokenType: 'Bearer', accessTokenExpiresIn: env.accessTokenExpiresIn, refreshTokenExpiresDays: env.refreshTokenExpiresDays } });
};

exports.refreshToken = async (req, res) => {
  const { refreshToken } = z.object({ refreshToken: z.string().min(20) }).parse(req.body);
  let payload;
  try { payload = jwt.verify(refreshToken, env.jwtRefreshSecret); } catch { throw new ApiError(401, 'Invalid refresh token', 'REFRESH_INVALID'); }
  if (payload.type !== 'refresh') throw new ApiError(401, 'Invalid token type', 'TOKEN_TYPE_INVALID');
  const user = await User.findById(payload.sub);
  if (!user || user.isBlocked) throw new ApiError(401, 'User unavailable', 'USER_UNAVAILABLE');
  const appProfile = user.apps.find((a) => a.appId === payload.appId);
  if (!appProfile || !appProfile.isActive) throw new ApiError(403, 'App access disabled', 'APP_ACCESS_DISABLED');
  const newRefreshToken = await rotateRefreshToken({ oldToken: refreshToken, user, appId: payload.appId, req });
  if (!newRefreshToken) throw new ApiError(401, 'Refresh token expired, revoked, or reused', 'REFRESH_REVOKED');
  res.json({ success: true, tokens: { accessToken: signAccessToken(user, appProfile), refreshToken: newRefreshToken, tokenType: 'Bearer', accessTokenExpiresIn: env.accessTokenExpiresIn, refreshTokenExpiresDays: env.refreshTokenExpiresDays } });
};

exports.logout = async (req, res) => {
  const { refreshToken } = z.object({ refreshToken: z.string().min(20) }).parse(req.body);
  await RefreshToken.updateOne({ tokenHash: sha256(refreshToken), revokedAt: null }, { revokedAt: new Date() });
  res.json({ success: true, message: 'Logged out successfully' });
};

exports.me = async (req, res) => {
  const user = await User.findById(req.user.sub);
  if (!user) throw new ApiError(404, 'User not found', 'USER_NOT_FOUND');
  const appProfile = user.apps.find((a) => a.appId === req.user.appId);
  res.json({ success: true, user: { id: user._id, phone: user.phoneE164, appId: appProfile.appId, role: appProfile.role, profile: appProfile.profile } });
};

exports.updateProfile = async (req, res) => {
  const profile = z.object({ name: z.string().min(2).optional(), email: z.string().email().optional(), avatar: z.string().url().optional() }).parse(req.body);
  const user = await User.findById(req.user.sub);
  if (!user) throw new ApiError(404, 'User not found', 'USER_NOT_FOUND');
  const appProfile = user.apps.find((a) => a.appId === req.user.appId);
  appProfile.profile = { ...appProfile.profile, ...profile };
  await user.save();
  res.json({ success: true, profile: appProfile.profile });
};

exports.sessions = async (req, res) => {
  const sessions = await RefreshToken.find({ userId: req.user.sub, appId: req.user.appId, revokedAt: null, expiresAt: { $gt: new Date() } }).select('deviceId deviceName ip userAgent createdAt expiresAt');
  res.json({ success: true, sessions });
};

exports.logoutSession = async (req, res) => {
  await RefreshToken.updateMany({ userId: req.user.sub, appId: req.user.appId, deviceId: req.params.deviceId, revokedAt: null }, { revokedAt: new Date() });
  res.json({ success: true, message: 'Session logged out' });
};

exports.logoutAll = async (req, res) => {
  await RefreshToken.updateMany({ userId: req.user.sub, appId: req.user.appId, revokedAt: null }, { revokedAt: new Date() });
  res.json({ success: true, message: 'All sessions logged out' });
};
