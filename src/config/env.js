require('dotenv').config();

function required(name, fallback) {
  const value = process.env[name] || fallback;
  if (!value) throw new Error(`Missing required env: ${name}`);
  return value;
}

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5000),
  mongoUri: required('MONGO_URI', 'mongodb://127.0.0.1:27017/common-auth'),
  corsOrigins: (process.env.CORS_ORIGINS || '').split(',').map((x) => x.trim()).filter(Boolean),
  jwtAccessSecret: required('JWT_ACCESS_SECRET', 'dev_access_secret_change_me_32_chars'),
  jwtRefreshSecret: required('JWT_REFRESH_SECRET', 'dev_refresh_secret_change_me_32_chars'),
  accessTokenExpiresIn: process.env.ACCESS_TOKEN_EXPIRES_IN || '15m',
  refreshTokenExpiresDays: Number(process.env.REFRESH_TOKEN_EXPIRES_DAYS || 30),
  otpExpiresMinutes: Number(process.env.OTP_EXPIRES_MINUTES || 5),
  otpLength: Number(process.env.OTP_LENGTH || 6),
  maxOtpAttempts: Number(process.env.MAX_OTP_ATTEMPTS || 5),
  whatsappProvider: process.env.WHATSAPP_PROVIDER || 'console',
  openwaBaseUrl: process.env.OPENWA_BASE_URL,
  openwaSessionId: process.env.OPENWA_SESSION_ID,
  openwaApiKey: process.env.OPENWA_API_KEY,
  metaWaPhoneNumberId: process.env.META_WA_PHONE_NUMBER_ID,
  metaWaAccessToken: process.env.META_WA_ACCESS_TOKEN,
  metaWaTemplateName: process.env.META_WA_TEMPLATE_NAME || 'otp_login',
  metaWaLanguageCode: process.env.META_WA_LANGUAGE_CODE || 'en',
  adminSeedPhone: process.env.ADMIN_SEED_PHONE,
  adminSeedPassword: process.env.ADMIN_SEED_PASSWORD,
};
