import { readFile } from 'node:fs/promises';
import { Pool } from 'pg';

const DEFAULT_PHASE02_TEST_DATABASE_URL =
  'postgres://postgres:synthetic_test_password@127.0.0.1:55432/career_intelligence_test';
const DEDICATED_DATABASE_NAME = 'career_intelligence_test';

export class UnsafePhase02TestDatabaseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UnsafePhase02TestDatabaseError';
  }
}

/**
 * Validates a local, dedicated Phase 02 test target before any pool or
 * destructive statement is created. Generic DATABASE_URL is intentionally not
 * consulted.
 */
export function validatePhase02TestDatabaseUrl(raw: string): string {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new UnsafePhase02TestDatabaseError(
      'Phase 02 test database URL is malformed',
    );
  }

  if (url.protocol !== 'postgres:' && url.protocol !== 'postgresql:') {
    throw new UnsafePhase02TestDatabaseError(
      'Phase 02 test database target must use postgres:// or postgresql://',
    );
  }

  const hostname = url.hostname.toLowerCase();
  if (!['127.0.0.1', 'localhost', '::1', '[::1]'].includes(hostname)) {
    throw new UnsafePhase02TestDatabaseError(
      'Phase 02 test database target must be a loopback host',
    );
  }

  let database: string;
  try {
    database = decodeURIComponent(url.pathname.replace(/^\/+/, ''));
  } catch {
    throw new UnsafePhase02TestDatabaseError(
      'Phase 02 test database URL is malformed',
    );
  }
  if (database !== DEDICATED_DATABASE_NAME) {
    throw new UnsafePhase02TestDatabaseError(
      `Phase 02 test database name must be exactly ${DEDICATED_DATABASE_NAME}`,
    );
  }

  if (url.search !== '' || url.hash !== '') {
    throw new UnsafePhase02TestDatabaseError(
      'Phase 02 test database target must not include query parameters or fragments',
    );
  }

  return `${DEDICATED_DATABASE_NAME}@${hostname}:${url.port || '5432'}`;
}

export function resolvePhase02TestDatabaseLabel(
  env: Record<string, string | undefined> = process.env,
): string {
  const raw =
    env.PHASE02_TEST_DATABASE_URL ?? DEFAULT_PHASE02_TEST_DATABASE_URL;
  return validatePhase02TestDatabaseUrl(raw);
}

const phase02TestDatabase = {
  connectionString:
    process.env.PHASE02_TEST_DATABASE_URL ?? DEFAULT_PHASE02_TEST_DATABASE_URL,
  safeLabel: resolvePhase02TestDatabaseLabel(),
};

export const PHASE02_TEST_DATABASE_LABEL = phase02TestDatabase.safeLabel;

export function createPhase02TestPool(): Pool {
  return new Pool({
    connectionString: phase02TestDatabase.connectionString,
    max: 8,
  });
}

/**
 * Read-only identity check. This must run before destructive reset/migration
 * work so a misconfigured pool cannot target another database.
 */
export async function assertPhase02TestDatabaseConnection(
  pool: Pool,
): Promise<void> {
  let connectedDatabase: string | undefined;
  try {
    const result = await pool.query<{ current_database: string }>(
      'select current_database() as current_database',
    );
    connectedDatabase = result.rows[0]?.current_database;
  } catch {
    throw new UnsafePhase02TestDatabaseError(
      `Phase 02 PostgreSQL is unavailable at ${PHASE02_TEST_DATABASE_LABEL}; test:pg requires the dedicated local synthetic test database`,
    );
  }

  if (connectedDatabase !== DEDICATED_DATABASE_NAME) {
    throw new UnsafePhase02TestDatabaseError(
      'Connected PostgreSQL database is not the dedicated local synthetic test database',
    );
  }
}

export async function resetPhase02Schema(pool: Pool): Promise<void> {
  await assertPhase02TestDatabaseConnection(pool);
  await pool.query('drop schema if exists app cascade');
}

export async function applyPhase02Migrations(pool: Pool): Promise<void> {
  await assertPhase02TestDatabaseConnection(pool);
  const sql = await readFile(
    new URL('./migrations/0001_phase02_identity.sql', import.meta.url),
    'utf8',
  );
  await pool.query(sql);
}
