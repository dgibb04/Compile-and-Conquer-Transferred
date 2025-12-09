import { pool } from '../../database/index.js';


export async function storeFile(filename, mime_type, data) {
  const query = `
    INSERT INTO files (filename, mime_type, data)
    VALUES ($1, $2, $3)
    RETURNING id
  `;

  const result = await pool.query(query, [filename, mime_type, data]);
  return result.rows[0].id;
}

export async function getAllFiles() {
  const query = `
    SELECT id, filename, mime_type, created_at
    FROM files
    ORDER BY created_at DESC
  `;

  const result = await pool.query(query);
  return result.rows;
}

export async function getFileById(id) {
  const query = `
    SELECT filename, mime_type, data
    FROM files
    WHERE id = $1
  `;

  const result = await pool.query(query, [id]);
  return result.rows[0];
}
