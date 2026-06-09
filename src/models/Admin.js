const mongoose = require('mongoose');

const adminSchema = new mongoose.Schema({
  phoneE164: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['super_admin'], default: 'super_admin' },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('Admin', adminSchema);
