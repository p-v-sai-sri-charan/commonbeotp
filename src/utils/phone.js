const { parsePhoneNumberFromString } = require('libphonenumber-js');
const ApiError = require('./ApiError');

function normalizePhone(phone, country = 'IN') {
  const parsed = parsePhoneNumberFromString(phone, country);
  if (!parsed || !parsed.isValid()) throw new ApiError(400, 'Invalid phone number', 'INVALID_PHONE');
  return { phoneE164: parsed.number, countryCode: parsed.countryCallingCode, nationalNumber: parsed.nationalNumber };
}
module.exports = { normalizePhone };
