import bcrypt from "bcrypt";
import { pool } from "../../database/index.js";

export async function generateMfaCode(userId) {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const codeHash = await bcrypt.hash(code, 10);

  await pool.query(
    `INSERT INTO mfa_codes (user_id, code_hash, purpose, expires_at)
     VALUES ($1, $2, 'login', NOW() + INTERVAL '5 minutes')`,
    [userId, codeHash]
  );

  return code;
}

export async function verifyMfaCode(userId, code) {
  const result = await pool.query(
    `SELECT * FROM mfa_codes
     WHERE user_id=$1
       AND consumed=FALSE
       AND expires_at > NOW()
     ORDER BY created_at DESC
     LIMIT 1`,
    [userId]
  );

  if (result.rowCount === 0) return false;

  const record = result.rows[0];

  const match = await bcrypt.compare(code, record.code_hash);
  if (!match) return false;

  await pool.query(`UPDATE mfa_codes SET consumed=TRUE WHERE id=$1`, [
    record.id
  ]);

  return true;
}
