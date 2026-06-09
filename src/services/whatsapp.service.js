const axios = require('axios');
const env = require('../config/env');

async function sendViaConsole({ phoneE164, otp, appId }) {
  console.log(`DEV OTP for ${phoneE164} / ${appId}: ${otp}`);
  return { provider: 'console', messageId: 'dev-console' };
}

async function sendViaOpenWA({ phoneE164, otp, appId }) {
  const chatId = `${phoneE164.replace('+', '')}@c.us`;
  const response = await axios.post(
    `${env.openwaBaseUrl}/api/sessions/${env.openwaSessionId}/messages/send-text`,
    { chatId, text: `Your ${appId} login OTP is ${otp}. Do not share it.` },
    { headers: { 'X-API-Key': env.openwaApiKey }, timeout: 10000 }
  );
  return { provider: 'openwa', data: response.data };
}

async function sendViaMetaCloud({ phoneE164, otp }) {
  const response = await axios.post(
    `https://graph.facebook.com/v20.0/${env.metaWaPhoneNumberId}/messages`,
    {
      messaging_product: 'whatsapp',
      to: phoneE164.replace('+', ''),
      type: 'template',
      template: {
        name: env.metaWaTemplateName,
        language: { code: env.metaWaLanguageCode },
        components: [{ type: 'body', parameters: [{ type: 'text', text: otp }] }],
      },
    },
    { headers: { Authorization: `Bearer ${env.metaWaAccessToken}`, 'Content-Type': 'application/json' }, timeout: 10000 }
  );
  return { provider: 'meta', data: response.data };
}

async function sendWhatsappOtp(args) {
  if (env.nodeEnv !== 'production' || env.whatsappProvider === 'console') return sendViaConsole(args);
  if (env.whatsappProvider === 'openwa') return sendViaOpenWA(args);
  if (env.whatsappProvider === 'meta') return sendViaMetaCloud(args);
  throw new Error('Unsupported WhatsApp provider');
}
module.exports = { sendWhatsappOtp };
