import pg from 'pg';
import { config } from '../config.js';

// NUMERIC -> JS number so prices serialize as numbers, not strings.
pg.types.setTypeParser(1700, (v) => (v === null ? null : parseFloat(v)));
// COUNT/SUM of bigint -> number (values here are well within safe range).
pg.types.setTypeParser(20, (v) => (v === null ? null : parseInt(v, 10)));

export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  max: 5,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

pool.on('error', (err) => {
  console.error('[postgres] Idle pooled connection error', {
    code: err.code,
    message: err.message,
  });
});

export const query = (text, params) => pool.query(text, params);

export async function connectDatabase({ maxRetries = 3, wait } = {}) {
  const delay = wait || ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
  for (let retry = 0; ; retry += 1) {
    try {
      await pool.query('SELECT 1');
      return;
    } catch (error) {
      if (retry >= maxRetries) throw error;
      const delayMs = Math.min(250 * (2 ** retry), 2000);
      console.warn(`[postgres] Initial connection failed; retrying in ${delayMs}ms (${retry + 1}/${maxRetries})`);
      await delay(delayMs);
    }
  }
}

/** Run fn(client) inside a transaction; rolls back on any error. */
export async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}
