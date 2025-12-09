import { pool } from "../../database/index.js";

export async function getUserById(id) {
  const result = await pool.query(
    `SELECT id, full_name, email, role FROM users WHERE id=$1`,
    [id]
  );
  return result.rows[0];
}
