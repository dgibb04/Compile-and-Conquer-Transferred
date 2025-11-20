import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { pool } from '../../database/index.js';
import { sendMfaEmail } from '../../config/mailer.js';
import { validatePasswordPolicy } from '../../utils/passwordPolicy.js';

//
// STEP 1 — REGISTER
//
export const register = async (req, res) => {
  console.log("REGISTER HIT:", req.body);

  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      console.log("REGISTER ERROR: Missing fields");
      return res.status(400).json({ error: "Missing required fields." });
    }

    // Check if user exists
    const existing = await pool.query(
      "SELECT id FROM users WHERE email = $1",
      [email]
    );
    console.log("EXISTING USER LOOKUP:", existing.rows);

    if (existing.rows.length > 0) {
      console.log("REGISTER ERROR: User already exists");
      return res.status(400).json({ error: "User already exists." });
    }

    // Hash password
    const hash = await bcrypt.hash(password, 12);
    console.log("HASH GENERATED:", hash);

    // Insert into users table
    console.log("INSERTING USER...");
    const insert = await pool.query(
      `INSERT INTO users (full_name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, full_name, email`,
      [name, email, hash]
    );

    console.log("INSERT RESULT:", insert.rows[0]);

    return res.json({ success: true });
  } catch (err) {
    console.error("REGISTER ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
};


//
// STEP 2 — LOGIN (send MFA code)
//
export async function login(req, res) {
  const { email, password } = req.body;

  try {
    const userRes = await pool.query(
      'SELECT * FROM users WHERE email=$1',
      [email]
    );

    if (userRes.rowCount === 0) return res.status(401).json({ error: 'Invalid credentials' });

    const user = userRes.rows[0];

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

    // Generate MFA code
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const codeHash = await bcrypt.hash(code, 10);

    await pool.query(
      `INSERT INTO mfa_codes (user_id, code_hash, purpose, expires_at)
       VALUES ($1, $2, 'login', NOW() + INTERVAL '5 minutes')`,
      [user.id, codeHash]
    );

    await sendMfaEmail(user.email, code);

    const mfaToken = jwt.sign(
      { sub: user.id, purpose: 'mfa-login' },
      process.env.MFA_TOKEN_SECRET,
      { expiresIn: '10m' }
    );

    return res.json({ status: 'MFA_REQUIRED', mfaToken });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error.' });
  }
}

//
// STEP 3 — VERIFY MFA & START SESSION
//
export async function mfaVerify(req, res) {
  const { code, mfaToken } = req.body;

  try {
    const payload = jwt.verify(mfaToken, process.env.MFA_TOKEN_SECRET);
    const userId = payload.sub;

    const mfa = await pool.query(
      `SELECT * FROM mfa_codes
       WHERE user_id=$1
       AND consumed=FALSE
       AND expires_at > NOW()
       ORDER BY created_at DESC
       LIMIT 1`,
      [userId]
    );

    if (mfa.rowCount === 0) return res.status(401).json({ error: 'Code expired' });

    const record = mfa.rows[0];

    const valid = await bcrypt.compare(code, record.code_hash);
    if (!valid) return res.status(401).json({ error: 'Invalid code' });

    await pool.query('UPDATE mfa_codes SET consumed=TRUE WHERE id=$1', [record.id]);

    const userRes = await pool.query(
      'SELECT id, full_name, email FROM users WHERE id=$1',
      [userId]
    );

    req.session.user = userRes.rows[0];

    return res.json({ ok: true, user: req.session.user });
  } catch (err) {
    console.error(err);
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'MFA expired' });
    }
    return res.status(500).json({ error: 'Server error.' });
  }
}
