const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');
const pinoHttp = require('pino-http');
const { v4: uuidv4 } = require('uuid');
const swaggerUi = require('swagger-ui-express');
const env = require('./config/env');
const logger = require('./utils/logger');
const authRoutes = require('./routes/auth.routes');
const adminRoutes = require('./routes/admin.routes');
const errorMiddleware = require('./middlewares/error.middleware');
const openapi = require('./docs/openapi');

const app = express();
app.set('trust proxy', 1);
app.use((req, res, next) => { req.id = req.headers['x-request-id'] || uuidv4(); res.setHeader('x-request-id', req.id); next(); });
app.use(pinoHttp({ logger, genReqId: (req) => req.id }));
app.use(helmet());
app.use(cors({
  origin(origin, cb) {
    if (!origin || env.nodeEnv !== 'production') return cb(null, true);
    return env.corsOrigins.includes(origin) ? cb(null, true) : cb(new Error('Not allowed by CORS'));
  },
  credentials: true,
}));
app.use(express.json({ limit: '20kb' }));
app.use(mongoSanitize());
app.use(hpp());
app.use(compression());
app.use('/api/auth/request-otp', rateLimit({ windowMs: 15 * 60 * 1000, max: 5, standardHeaders: true, legacyHeaders: false }));
app.get('/health', (_req, res) => res.json({ success: true, message: 'Auth server running' }));
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openapi));
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use(errorMiddleware);
module.exports = app;
