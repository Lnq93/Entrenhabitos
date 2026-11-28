import pg from 'pg';

const { Pool } = pg;

function isLocalDatabaseUrl(databaseUrl) {
  return (
    databaseUrl.includes('localhost') ||
    databaseUrl.includes('127.0.0.1') ||
    databaseUrl.includes('sslmode=disable')
  );
}

/**
 * Crea un adaptador uniforme de base de datos PostgreSQL usando pg.Pool.
 * @param {string} databaseUrl URI de conexion PostgreSQL (Supabase Pooler o local)
 */
export function createPgDb(databaseUrl, options = {}) {
  if (!databaseUrl || databaseUrl.includes('[TU_DB_PASSWORD]')) {
    throw new Error(
      'DATABASE_URL no configurada o contiene el marcador [TU_DB_PASSWORD]. Configura backend/.env con la URI del Session Pooler de Supabase.'
    );
  }

  const pool = new Pool({
    connectionString: databaseUrl,
    ssl: isLocalDatabaseUrl(databaseUrl) ? false : { rejectUnauthorized: false },
    max: options.max ?? 10,
    idleTimeoutMillis: options.idleTimeoutMillis ?? 30000,
    connectionTimeoutMillis: options.connectionTimeoutMillis ?? 10000
  });

  return {
    engine: 'pg',
    async query(text, params = []) {
      return pool.query(text, params);
    },
    async transaction(fn) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const tx = {
          query: (text, params = []) => client.query(text, params)
        };
        const result = await fn(tx);
        await client.query('COMMIT');
        return result;
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    },
    async close() {
      await pool.end();
    }
  };
}

/**
 * Crea un adaptador compatible con la misma interfaz sobre PGlite para tests E2E con PostgreSQL real.
 * @param {import('@electric-sql/pglite').PGlite} pglite
 */
export function createPgliteDb(pglite) {
  return {
    engine: 'pglite',
    async query(text, params = []) {
      return pglite.query(text, params);
    },
    async transaction(fn) {
      return pglite.transaction(async (tx) => {
        return fn({
          query: (text, params = []) => tx.query(text, params)
        });
      });
    },
    async close() {
      await pglite.close();
    }
  };
}
