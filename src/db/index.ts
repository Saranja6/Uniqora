import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

export const createPool = () => {
  if (!global._postgresPool) {
    const databaseUrl =
      process.env['DATABASE_URL'] ||
      process.env['POSTGRES_URL'] ||
      process.env['SUPABASE_DB_URL'] ||
      process.env['POSTGRES_URL_NON_POOLING'];

    global._postgresPool = databaseUrl
      ? new Pool({
          connectionString: databaseUrl,
          ssl:
            process.env['DATABASE_SSL'] === 'false'
              ? false
              : { rejectUnauthorized: false },
          max: 5,
          idleTimeoutMillis: 30000,
          connectionTimeoutMillis: 15000,
        })
      : new Pool({
          host: process.env['SQL_HOST'],
          user: process.env['SQL_USER'],
          password: process.env['SQL_PASSWORD'],
          database: process.env['SQL_DB_NAME'],
          max: 10,
          connectionTimeoutMillis: 15000,
        });

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

const pool = createPool();
export const db = drizzle(pool, { schema });
