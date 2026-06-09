const mongoose = require('mongoose');

const appClientSchema = new mongoose.Schema({
  appId: { type: String, required: true, unique: true, lowercase: true, trim: true },
  name: { type: String, required: true },
  isActive: { type: Boolean, default: true },
  allowedOrigins: [String],
  defaultRole: { type: String, default: 'user' },
  otpCooldownSeconds: { type: Number, default: 60 },
  maxOtpRequestsPerHour: { type: Number, default: 5 },
}, { timestamps: true });

module.exports = mongoose.model('AppClient', appClientSchema);
