import { Pool, QueryResult } from 'pg';
import { env } from './env.js';
import { logger } from './logger.js';

const pool = new Pool({
  connectionString: env.DATABASE_URL,
  ssl: env.DATABASE_SSL
    ? {
        rejectUnauthorized: false
      }
    : false
});

pool.on('error', (error) => {
  logger.error('Unexpected database error', error);
});

export const query = async <T = unknown>(text: string, params: unknown[] = []): Promise<QueryResult<T>> => {
  const start = Date.now();
  const result = await pool.query<T>(text, params);
  const duration = Date.now() - start;
  logger.debug('Executed query %s in %dms (%d rows)', text.split('\n')[0], duration, result.rowCount);
  return result;
};

export const withTransaction = async <T>(callback: (client: PoolClientLike) => Promise<T>): Promise<T> => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export interface PoolClientLike {
  query<T = unknown>(text: string, params?: unknown[]): Promise<QueryResult<T>>;
}

export const getPool = () => pool;

