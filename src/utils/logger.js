const pino = require('pino');
const env = require('../config/env');

module.exports = pino({
  level: env.nodeEnv === 'test' ? 'silent' : 'info',
  redact: ['req.headers.authorization', 'refreshToken', 'otp', 'password'],
});
