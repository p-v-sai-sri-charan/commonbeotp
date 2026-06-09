const AppClient = require('../models/AppClient');
const ApiError = require('../utils/ApiError');

async function validateApp(req, _res, next) {
  const appId = String(req.body.appId || req.query.appId || req.user?.appId || '').toLowerCase();
  if (!appId) throw new ApiError(400, 'appId is required', 'APP_ID_REQUIRED');
  const appClient = await AppClient.findOne({ appId });
  if (!appClient || !appClient.isActive) throw new ApiError(403, 'Invalid or inactive app client', 'APP_INVALID');
  req.appClient = appClient;
  next();
}
module.exports = validateApp;
