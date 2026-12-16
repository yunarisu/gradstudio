import pg from 'pg';
import { env } from '../config/env.js';

const { Pool } = pg;

export const pool = new Pool({
  connectionString: env.databaseUrl,
});

/**
 * Execute a parameterized SQL query against the shared pool.
 */
export function query(text, params = []) {
  return pool.query(text, params);
}

/**
 * Run a callback inside a PostgreSQL transaction using a dedicated client.
 */
export async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Close the shared PostgreSQL pool cleanly.
 */
export async function closePool() {
  await pool.end();
}
