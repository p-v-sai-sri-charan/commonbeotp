const jwt = require('jsonwebtoken');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

function auth(req, _res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) throw new ApiError(401, 'Access token missing', 'TOKEN_MISSING');
  try {
    req.user = jwt.verify(header.split(' ')[1], env.jwtAccessSecret);
    next();
  } catch {
    throw new ApiError(401, 'Invalid or expired access token', 'TOKEN_INVALID');
  }
}
function requireRole(...roles) {
  return (req, _res, next) => {
    if (!roles.includes(req.user?.role)) throw new ApiError(403, 'Forbidden', 'FORBIDDEN');
    next();
  };
}
module.exports = { auth, requireRole };
