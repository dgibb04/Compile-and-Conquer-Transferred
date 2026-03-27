import session from 'express-session';
import PgSession from 'connect-pg-simple';
import { pool } from '../database/index.js';

const PgStore = PgSession(session);

export const sessionConfig = {
  store: new PgStore({
    pool,
    tableName: 'session'
  }),
  secret: process.env.SESSION_SECRET || 'lkj23490sdjf23j4f09sdjf0934j',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production', // true in production w/ HTTPS
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 1000 * 60 * 60 * 12, // 12 hours max
  }
};
