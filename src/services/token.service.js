const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const RefreshToken = require('../models/RefreshToken');
const env = require('../config/env');
const { sha256 } = require('../utils/hash');

function signAccessToken(user, appProfile) {
  return jwt.sign({ sub: user._id.toString(), phone: user.phoneE164, appId: appProfile.appId, role: appProfile.role }, env.jwtAccessSecret, { expiresIn: env.accessTokenExpiresIn });
}

function signRefreshToken(user, appId, deviceId) {
  return jwt.sign({ sub: user._id.toString(), appId, deviceId, type: 'refresh' }, env.jwtRefreshSecret, { expiresIn: `${env.refreshTokenExpiresDays}d` });
}

async function createRefreshToken({ user, appId, req, deviceName }) {
  const deviceId = uuidv4();
  const token = signRefreshToken(user, appId, deviceId);
  await RefreshToken.create({
    userId: user._id,
    appId,
    tokenHash: sha256(token),
    deviceId,
    deviceName,
    expiresAt: new Date(Date.now() + env.refreshTokenExpiresDays * 86400000),
    userAgent: req.headers['user-agent'],
    ip: req.ip,
  });
  return token;
}

async function rotateRefreshToken({ oldToken, user, appId, req }) {
  const existing = await RefreshToken.findOne({ tokenHash: sha256(oldToken), appId });
  if (!existing) return null;
  if (existing.revokedAt) {
    await RefreshToken.updateMany({ userId: existing.userId, appId: existing.appId, revokedAt: null }, { revokedAt: new Date() });
    return null;
  }
  if (existing.expiresAt < new Date()) return null;
  const newToken = signRefreshToken(user, appId, existing.deviceId);
  const newHash = sha256(newToken);
  existing.revokedAt = new Date();
  existing.replacedByTokenHash = newHash;
  await existing.save();
  await RefreshToken.create({
    userId: user._id,
    appId,
    tokenHash: newHash,
    deviceId: existing.deviceId,
    deviceName: existing.deviceName,
    expiresAt: new Date(Date.now() + env.refreshTokenExpiresDays * 86400000),
    userAgent: req.headers['user-agent'],
    ip: req.ip,
  });
  return newToken;
}

module.exports = { signAccessToken, createRefreshToken, rotateRefreshToken };
