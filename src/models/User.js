const mongoose = require('mongoose');

const appProfileSchema = new mongoose.Schema({
  appId: { type: String, required: true, lowercase: true, trim: true },
  role: { type: String, default: 'user' },
  isActive: { type: Boolean, default: true },
  profile: { name: String, email: String, avatar: String },
  lastLoginAt: Date,
}, { _id: false });

const userSchema = new mongoose.Schema({
  phoneE164: { type: String, required: true, unique: true, index: true },
  countryCode: String,
  nationalNumber: String,
  isBlocked: { type: Boolean, default: false },
  blockedReason: String,
  blockedAt: Date,
  apps: [appProfileSchema],
}, { timestamps: true });

userSchema.index({ phoneE164: 1, 'apps.appId': 1 });
module.exports = mongoose.model('User', userSchema);
