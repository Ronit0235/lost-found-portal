const express      = require('express');
const http         = require('http');
const { Server }   = require('socket.io');
const mongoose     = require('mongoose');
const cors         = require('cors');
const dotenv       = require('dotenv');
const path         = require('path');
const rateLimit    = require('express-rate-limit');

dotenv.config();

const authRoutes    = require('./routes/auth');
const itemRoutes    = require('./routes/items');
const claimRoutes   = require('./routes/claims');
const messageRoutes = require('./routes/messages');
const userRoutes    = require('./routes/users');
const analyticsRoutes = require('./routes/analytics');
const { errorHandler } = require('./middleware/errorHandler');
const { initSocket }   = require('./sockets/socket');
const { initCronJobs } = require('./services/cronService');

const app    = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: process.env.CLIENT_URL || 'http://localhost:5173', methods: ['GET','POST'], credentials: true },
});

// ── Rate Limiters ──────────────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20, // max 20 login/register attempts per 15 min
  message: { success: false, message: 'Too many auth attempts, please try again in 15 minutes.' },
});

const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 30, // max 30 uploads per hour
  message: { success: false, message: 'Upload limit reached, please try again later.' },
});

// ── Middleware ─────────────────────────────────────────────
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(globalLimiter);

// Static files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── Routes ─────────────────────────────────────────────────
app.use('/api/auth',      authLimiter, authRoutes);
app.use('/api/items',     itemRoutes);
app.use('/api/claims',    claimRoutes);
app.use('/api/messages',  messageRoutes);
app.use('/api/users',     userRoutes);
app.use('/api/analytics', analyticsRoutes);

app.get('/api/health', (req, res) => res.json({
  status: 'OK',
  timestamp: new Date().toISOString(),
  uptime: Math.round(process.uptime()),
}));

app.use(errorHandler);

// ── Socket & Cron ──────────────────────────────────────────
initSocket(io);

// ── MongoDB ────────────────────────────────────────────────
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected');
    initCronJobs();
    const PORT = process.env.PORT || 5000;
    server.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
  })
  .catch(err => { console.error('❌ MongoDB failed:', err.message); process.exit(1); });

module.exports = { app, io };
