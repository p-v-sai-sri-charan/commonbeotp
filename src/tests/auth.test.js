const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let app;
let mongo;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_ACCESS_SECRET = 'test_access_secret_change_me_32_chars';
  process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_change_me_32_chars';
  process.env.WHATSAPP_PROVIDER = 'console';
  mongo = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongo.getUri();
  app = require('../app');
  await mongoose.connect(process.env.MONGO_URI);
  const AppClient = require('../models/AppClient');
  await AppClient.create({ appId: 'testapp', name: 'Test App', isActive: true, otpCooldownSeconds: 10, maxOtpRequestsPerHour: 10 });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test('health works', async () => {
  const res = await request(app).get('/health');
  expect(res.status).toBe(200);
  expect(res.body.success).toBe(true);
});

test('request otp validates app', async () => {
  const res = await request(app).post('/api/auth/request-otp').send({ phone: '9876543210', country: 'IN', appId: 'testapp' });
  expect(res.status).toBe(200);
  expect(res.body.success).toBe(true);
});
