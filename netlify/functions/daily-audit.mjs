import { getConfig } from '../../backend/src/config/env.js';
import { createPgDb } from '../../backend/src/db/pool.js';
import { runDailyAudit } from '../../backend/src/services/dailyAuditService.js';

// Todos los dias a las 11:00 UTC (08:00 ART GMT-3)
export const config = {
  schedule: '0 11 * * *'
};

export default async function handler() {
  const appConfig = getConfig();
  const db = createPgDb(appConfig.databaseUrl, {
    max: 2,
    idleTimeoutMillis: 8000,
    connectionTimeoutMillis: 8000
  });

  try {
    const result = await runDailyAudit(db);
    return new Response(
      JSON.stringify({
        ok: result.ok,
        nivel: result.nivel,
        mailDelivered: result.mailResult?.delivered || false,
        mailMode: result.mailResult?.mode || 'deferred'
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  } finally {
    await db.close();
  }
}
