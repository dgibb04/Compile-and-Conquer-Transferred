// app.js
import express from 'express';
import session from 'express-session';
import helmet from 'helmet';
import cors from 'cors';
import multer from 'multer';

// local imports
import { sessionConfig } from './config/session.js';
import authRoutes from './modules/auth/auth.routes.js';
import groupRoutes from './modules/groups/groups.routes.js';
import fileRoutes from './modules/files/files.routes.js';
import peerRoutes from './modules/peers/peers.routes.js';
import sessionRoutes from './modules/sessions/sessions.routes.js';
import signalingRoutes from './modules/signaling/signaling.routes.js';

const app = express();

// Trust proxy is required for secure cookies behind Nginx
// This allows req.protocol to be 'https' when X-Forwarded-Proto is set
app.set('trust proxy', 1);

// ----------------------------------------------------
// DEBUG: Log every request (path, method, body, query)
// ----------------------------------------------------
/*app.use((req, res, next) => {
  console.log("Incoming Request:");
  console.log("  Method:", req.method);
  console.log("  URL:", req.originalUrl);
  console.log("  Headers:", req.headers["content-type"]);
  next();
});
*/

// Core middleware
app.use(helmet());
app.use(express.json());

const originList = (process.env.FRONTEND_ORIGINS || process.env.FRONTEND_ORIGIN || 'http://localhost:5173,http://localhost:5174')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    // Also explicitly allow file:// origin used by Electron apps
    if (!origin || originList.includes(origin) || origin === 'file://') {
      return callback(null, true);
    }
    console.warn(`[CORS] Blocked origin: ${origin}`);
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
};

app.use(cors(corsOptions));

app.use(session(sessionConfig));
app.use((req, _res, next) => {
  if (req.session?.user && !req.user) {
    req.user = req.session.user;
  }
  next();
});

// -------------------------------
// MULTER (STORE IN MEMORY FOR DB)
// -------------------------------
const upload = multer({ storage: multer.memoryStorage() });

// -------------------------------
// AUTH ROUTES
// -------------------------------
app.use('/api/auth', authRoutes);

// -------------------------------
// GROUPS ROUTES
// -------------------------------
app.use('/api/groups', groupRoutes);

// -------------------------------
// FILE ROUTES
// -------------------------------
app.use('/api/files', fileRoutes);

// -------------------------------
// PEER DISCOVERY ROUTES
// -------------------------------
app.use('/api/peers', peerRoutes);

// -------------------------------
// SESSION ROUTES
// -------------------------------
app.use('/api/sessions', sessionRoutes);

// -------------------------------
// WEBRTC SIGNALING ROUTES
// (For P2P connection setup only, not data transfer)
// -------------------------------
app.use('/api/signaling', signalingRoutes);

// -------------------------------
// HEALTH CHECK
// -------------------------------
app.get('/api/health', (req, res) => res.send({ ok: true }));

export default app;
