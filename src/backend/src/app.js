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
const app = express();
// ----------------------------------------------------
// DEBUG: Log every request (path, method, body, query)
// ----------------------------------------------------
app.use((req, res, next) => {
  console.log("Incoming Request:");
  console.log("  Method:", req.method);
  console.log("  URL:", req.originalUrl);
  console.log("  Headers:", req.headers["content-type"]);
  next();
});


// Core middleware
app.use(helmet());
app.use(express.json());

app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));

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
// HEALTH CHECK
// -------------------------------
app.get('/api/health', (req, res) => res.send({ ok: true }));

// -------------------------------
// FILE ROUTES
// -------------------------------
app.use('/api/files', fileRoutes);

export default app;
