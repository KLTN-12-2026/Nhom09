import dns from 'node:dns';
dns.setDefaultResultOrder('ipv4first');

import './config/env.js';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import compression from 'compression';
import path from 'path';
import { fileURLToPath } from 'url';
import http from 'http';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import connectDB from './config/db.js';
import User from './models/User.js';
import { isAdminEmail } from './utils/securityHelpers.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import { createRateLimiter, securityHeaders } from './middleware/securityMiddleware.js';
import authRoutes from './routes/authRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import foodRoutes from './routes/foodRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import contactRoutes from './routes/contactRoutes.js';

const validateRequiredEnv = () => {
  const requiredVars = ['MONGO_URI', 'JWT_SECRET'];
  const missing = requiredVars.filter((key) => !String(process.env[key] || '').trim());
  if (missing.length > 0) {
    throw new Error(`Thiếu biến môi trường bắt buộc: ${missing.join(', ')}`);
  }
  if (process.env.JWT_SECRET === 'your_jwt_secret') {
    console.warn('[SECURITY WARNING] JWT_SECRET đang dùng giá trị mẫu. Hãy đổi sang chuỗi bí mật mạnh.');
  }
};

const getAllowedOrigins = () => {
  const defaultOrigins = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost',
    'http://127.0.0.1',
  ];
  const configured = String(process.env.CLIENT_URL || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  return new Set([...defaultOrigins, ...configured]);
};

const allowedOrigins = getAllowedOrigins();
const corsOriginValidator = (origin, callback) => {
  if (!origin || process.env.CORS_ALLOW_ALL === 'true' || allowedOrigins.has(origin)) {
    return callback(null, true);
  }
  const err = new Error(`Origin ${origin} không được phép truy cập CORS.`);
  err.statusCode = 403;
  return callback(err);
};

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: corsOriginValidator,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true,
  },
});

io.use(async (socket, next) => {
  try {
    const authToken = socket.handshake.auth?.token;
    const headerAuth = socket.handshake.headers?.authorization;
    const rawToken =
      authToken ||
      (typeof headerAuth === 'string' && headerAuth.startsWith('Bearer ')
        ? headerAuth.split(' ')[1]
        : null);

    if (!rawToken) {
      return next(new Error('Unauthorized: missing socket token'));
    }

    const decoded = jwt.verify(rawToken, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select('role email isBlocked').lean();
    if (!user || user.isBlocked) {
      return next(new Error('Unauthorized: user invalid or blocked'));
    }

    socket.user = user;
    return next();
  } catch {
    return next(new Error('Unauthorized: invalid socket token'));
  }
});

io.on('connection', (socket) => {
  if (socket.user?._id) {
    socket.join(`user:${socket.user._id.toString()}`);
  }
  if (socket.user?.role === 'admin' && isAdminEmail(socket.user.email)) {
    socket.join('admin');
  }
});

app.set('io', io);

app.use(securityHeaders);
app.use(cors({ origin: corsOriginValidator, credentials: true }));
app.use(compression({ level: 6, threshold: 1024 }));
app.use(express.json({ limit: '2mb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

const __dirname = path.dirname(fileURLToPath(import.meta.url));
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), {
  maxAge: '7d',
  etag: true,
  lastModified: true,
}));

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 40,
  message: 'Bạn thao tác xác thực quá nhiều lần. Vui lòng thử lại sau vài phút.',
});
const aiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 20,
  message: 'Bạn gửi yêu cầu tư vấn AI quá nhanh. Vui lòng chờ giây lát.',
});
const contactLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Bạn gửi liên hệ quá nhiều lần. Vui lòng thử lại sau.',
});

app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/google', authLimiter);
app.use('/api/ai/recommend', aiLimiter);
app.use('/api/contact', contactLimiter);

app.use('/api/auth', authRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/foods', foodRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/contact', contactRoutes);

app.get('/', (req, res) => {
  res.send('API is running...');
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

process.on('unhandledRejection', (reason, promise) => {
  console.error('[Unhandled Rejection at]:', promise, 'reason:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[Uncaught Exception]:', err);
  server.close(() => process.exit(1));
  setTimeout(() => process.exit(1), 5000).unref();
});

const startServer = async () => {
  try {
    validateRequiredEnv();
    await connectDB();
    server.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
    });
  } catch (error) {
    console.error('Không thể khởi động server:', error.message);
    process.exit(1);
  }
};

startServer();
