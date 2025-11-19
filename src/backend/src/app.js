import express from 'express';
import session from 'express-session';
import helmet from 'helmet';
import cors from 'cors';

import { sessionConfig } from './config/session.js';
import authRoutes from './modules/auth/auth.routes.js';

const app = express();

app.use(helmet());
app.use(express.json());

app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));

app.use(session(sessionConfig));

app.use('/api/auth', authRoutes);

app.get('/api/health', (req, res) => res.send({ ok: true }));

export default app;
