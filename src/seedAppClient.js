const connectDB = require('./config/db');
const AppClient = require('./models/AppClient');

async function seed() {
  await connectDB();
  await AppClient.updateOne({ appId: 'modmyspace' }, { $set: { appId: 'modmyspace', name: 'ModMySpace', isActive: true, allowedOrigins: ['http://localhost:3000'], defaultRole: 'user', otpCooldownSeconds: 60, maxOtpRequestsPerHour: 5 } }, { upsert: true });
  console.log('App client seeded');
  process.exit(0);
}
seed();
