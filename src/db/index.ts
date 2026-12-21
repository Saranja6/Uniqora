import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

function readRawDatabaseUrl(): string {
  const raw =
    process.env['DATABASE_URL'] ||
    process.env['POSTGRES_URL'] ||
    process.env['SUPABASE_DB_URL'] ||
    process.env['POSTGRES_URL_NON_POOLING'] ||
    '';
  return raw.trim().replace(/^(['"])(.*)\1$/, '$2').trim();
}

function normalizeDatabaseUrl(raw: string): string {
  if (!raw) return '';
  if (process.env['DATABASE_SSL'] === 'false') return raw;
  try {
    const parsed = new URL(raw);
    // Remove sslmode so node-postgres honors explicit ssl: { rejectUnauthorized: false }
    // instead of failing certificate chain checks on Supabase pooler endpoints.
    parsed.searchParams.delete('sslmode');
    return parsed.toString();
  } catch {
    return raw;
  }
}

export function isDatabaseConfigured(): boolean {
  return Boolean(readRawDatabaseUrl() || process.env['SQL_HOST']);
}

export interface SafeDbErrorInfo {
  db: 'not_configured' | 'missing_tables' | 'error';
  code:
    | 'NOT_CONFIGURED'
    | 'INVALID_URL'
    | 'MISSING_TABLES'
    | 'SCHEMA_OUTDATED'
    | 'AUTH_FAILED'
    | 'TENANT_NOT_FOUND'
    | 'HOST_NOT_FOUND'
    | 'CONNECTION_REFUSED'
    | 'TIMEOUT'
    | 'SSL_ERROR'
    | 'TOO_MANY_CONNECTIONS'
    | 'DB_ERROR';
  message: string;
}

export function classifyDatabaseError(error: unknown): SafeDbErrorInfo | null {
  if (!isDatabaseConfigured()) {
    return {
      db: 'not_configured',
      code: 'NOT_CONFIGURED',
      message: 'Database is not configured. Set DATABASE_URL in your deployment environment variables.',
    };
  }
  if (!error || typeof error !== 'object') return null;

  const err = error as {
    code?: unknown;
    message?: unknown;
    cause?: { code?: unknown; message?: unknown };
  };
  const code = String(err.code ?? err.cause?.code ?? '');
  const message = `${String(err.message ?? '')} ${String(err.cause?.message ?? '')}`.toLowerCase();

  if (code === '42P01') {
    return {
      db: 'missing_tables',
      code: 'MISSING_TABLES',
      message: 'Database tables are missing. Run supabase/schema.sql in your Supabase SQL Editor.',
    };
  }
  if (code === '42703') {
    return {
      db: 'missing_tables',
      code: 'SCHEMA_OUTDATED',
      message: 'Database schema is outdated. Re-run supabase/schema.sql in your Supabase SQL Editor.',
    };
  }
  if (code === '28P01' || code === '28000' || message.includes('password authentication failed') || message.includes('sasl')) {
    return {
      db: 'error',
      code: 'AUTH_FAILED',
      message: 'Database authentication failed. Check the database password in DATABASE_URL.',
    };
  }
  if (message.includes('tenant or user not found')) {
    return {
      db: 'error',
      code: 'TENANT_NOT_FOUND',
      message: 'Supabase pooler host or username is incorrect. Copy the exact Session Pooler URI from Supabase.',
    };
  }
  if (
    code === 'ERR_INVALID_URL' ||
    message.includes('invalid url') ||
    message.includes('invalid port')
  ) {
    return {
      db: 'error',
      code: 'INVALID_URL',
      message: 'DATABASE_URL is malformed. URL-encode special characters in the password (such as @, #, :, /).',
    };
  }
  if (
    code === 'ENOTFOUND' ||
    code === 'EAI_AGAIN' ||
    code === 'ENETUNREACH' ||
    code === 'EHOSTUNREACH'
  ) {
    return {
      db: 'error',
      code: 'HOST_NOT_FOUND',
      message: 'Database host could not be reached. On Vercel, use the Supabase Session Pooler URI (IPv4).',
    };
  }
  if (code === 'ECONNREFUSED') {
    return {
      db: 'error',
      code: 'CONNECTION_REFUSED',
      message: 'Database connection was refused. Verify DATABASE_URL and make sure the Supabase project is active.',
    };
  }
  if (code === 'ETIMEDOUT' || code === 'ECONNRESET' || message.includes('timeout')) {
    return {
      db: 'error',
      code: 'TIMEOUT',
      message: 'Database connection timed out. Ensure your Supabase project is not paused and uses the Session Pooler URI.',
    };
  }
  if (
    code === 'SELF_SIGNED_CERT_IN_CHAIN' ||
    code === 'DEPTH_ZERO_SELF_SIGNED_CERT' ||
    code === 'UNABLE_TO_VERIFY_LEAF_SIGNATURE' ||
    code === 'ERR_TLS_CERT_ALTNAME_INVALID' ||
    message.includes('certificate') ||
    message.includes('ssl')
  ) {
    return {
      db: 'error',
      code: 'SSL_ERROR',
      message: 'Database SSL handshake failed. Remove conflicting sslmode parameters from DATABASE_URL.',
    };
  }
  if (code === '53300' || message.includes('max clients') || message.includes('too many connections')) {
    return {
      db: 'error',
      code: 'TOO_MANY_CONNECTIONS',
      message: 'Database is temporarily busy. Please try again in a moment.',
    };
  }

  return null;
}

export const createPool = () => {
  if (!global._postgresPool) {
    const rawUrl = readRawDatabaseUrl();
    const databaseUrl = normalizeDatabaseUrl(rawUrl);
    const isServerless = Boolean(process.env['VERCEL']);

    global._postgresPool = databaseUrl
      ? new Pool({
          connectionString: databaseUrl,
          ssl:
            process.env['DATABASE_SSL'] === 'false'
              ? false
              : { rejectUnauthorized: false },
          // Keep serverless pool at 1 connection per warm instance so concurrent
          // Vercel invocations do not exhaust Supabase Session Pooler limits.
          max: isServerless ? 1 : 5,
          idleTimeoutMillis: isServerless ? 5000 : 30000,
          connectionTimeoutMillis: 15000,
          allowExitOnIdle: isServerless,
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
