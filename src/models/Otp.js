const mongoose = require('mongoose');

const otpSchema = new mongoose.Schema({
  phoneE164: { type: String, required: true, index: true },
  appId: { type: String, required: true, lowercase: true, index: true },
  otpHash: { type: String, required: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
  attempts: { type: Number, default: 0 },
  consumed: { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model('Otp', otpSchema);
