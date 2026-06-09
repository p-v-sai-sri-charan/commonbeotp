const { z } = require('zod');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const AppClient = require('../models/AppClient');
const User = require('../models/User');
const OtpAuditLog = require('../models/OtpAuditLog');
const Admin = require('../models/Admin');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');
const { normalizePhone } = require('../utils/phone');

exports.login = async (req, res) => {
  const body = z.object({ phone: z.string(), country: z.string().length(2).default('IN'), password: z.string().min(8) }).parse(req.body);
  const { phoneE164 } = normalizePhone(body.phone, body.country);
  const admin = await Admin.findOne({ phoneE164, isActive: true });
  if (!admin || !(await bcrypt.compare(body.password, admin.passwordHash))) throw new ApiError(401, 'Invalid admin credentials', 'ADMIN_INVALID');
  const accessToken = jwt.sign({ sub: admin._id.toString(), phone: admin.phoneE164, role: admin.role, appId: 'admin' }, env.jwtAccessSecret, { expiresIn: env.accessTokenExpiresIn });
  res.json({ success: true, accessToken, tokenType: 'Bearer' });
};

exports.createApp = async (req, res) => {
  const body = z.object({ appId: z.string().min(2), name: z.string().min(2), allowedOrigins: z.array(z.string()).default([]), defaultRole: z.string().default('user'), otpCooldownSeconds: z.number().min(10).default(60), maxOtpRequestsPerHour: z.number().min(1).default(5) }).parse(req.body);
  const app = await AppClient.create({ ...body, appId: body.appId.toLowerCase() });
  res.status(201).json({ success: true, app });
};

exports.listApps = async (_req, res) => {
  const apps = await AppClient.find().sort({ createdAt: -1 });
  res.json({ success: true, apps });
};

exports.updateApp = async (req, res) => {
  const body = z.object({ name: z.string().optional(), isActive: z.boolean().optional(), allowedOrigins: z.array(z.string()).optional(), defaultRole: z.string().optional(), otpCooldownSeconds: z.number().min(10).optional(), maxOtpRequestsPerHour: z.number().min(1).optional() }).parse(req.body);
  const app = await AppClient.findOneAndUpdate({ appId: req.params.appId.toLowerCase() }, body, { new: true });
  if (!app) throw new ApiError(404, 'App not found', 'APP_NOT_FOUND');
  res.json({ success: true, app });
};

exports.listUsers = async (req, res) => {
  const { appId, phone } = req.query;
  const query = {};
  if (phone) query.phoneE164 = phone;
  if (appId) query['apps.appId'] = String(appId).toLowerCase();
  const users = await User.find(query).sort({ createdAt: -1 }).limit(100);
  res.json({ success: true, users });
};

exports.updateUser = async (req, res) => {
  const body = z.object({ isBlocked: z.boolean().optional(), blockedReason: z.string().optional() }).parse(req.body);
  const user = await User.findByIdAndUpdate(req.params.userId, { ...body, blockedAt: body.isBlocked ? new Date() : undefined }, { new: true });
  if (!user) throw new ApiError(404, 'User not found', 'USER_NOT_FOUND');
  res.json({ success: true, user });
};

exports.auditLogs = async (req, res) => {
  const query = {};
  if (req.query.appId) query.appId = String(req.query.appId).toLowerCase();
  if (req.query.phone) query.phoneE164 = String(req.query.phone);
  const logs = await OtpAuditLog.find(query).sort({ createdAt: -1 }).limit(200);
  res.json({ success: true, logs });
};
