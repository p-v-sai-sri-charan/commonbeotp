const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const Admin = require('./models/Admin');
const env = require('./config/env');
const { normalizePhone } = require('./utils/phone');

async function seed() {
  await connectDB();
  if (!env.adminSeedPhone || !env.adminSeedPassword) throw new Error('ADMIN_SEED_PHONE and ADMIN_SEED_PASSWORD are required');
  const { phoneE164 } = normalizePhone(env.adminSeedPhone, 'IN');
  await Admin.updateOne({ phoneE164 }, { $set: { phoneE164, passwordHash: await bcrypt.hash(env.adminSeedPassword, 12), role: 'super_admin', isActive: true } }, { upsert: true });
  console.log('Admin seeded');
  process.exit(0);
}
seed();
