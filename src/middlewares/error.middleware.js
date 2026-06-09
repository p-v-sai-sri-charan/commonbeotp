const { ZodError } = require('zod');
const logger = require('../utils/logger');

function errorMiddleware(err, req, res, _next) {
  logger.error({ err, requestId: req.id }, 'Request failed');
  if (err instanceof ZodError) return res.status(400).json({ success: false, message: 'Validation error', errors: err.errors });
  if (err.message === 'Not allowed by CORS') return res.status(403).json({ success: false, message: err.message });
  return res.status(err.statusCode || 500).json({ success: false, message: err.message || 'Internal server error', code: err.code, requestId: req.id });
}
module.exports = errorMiddleware;
