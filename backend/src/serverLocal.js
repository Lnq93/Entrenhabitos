import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { getConfig } from './config/env.js';
import { createPgliteDb } from './db/pool.js';
import { createApp } from './app.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const sqlDir = path.resolve(__dirname, '../sql');

const config = getConfig();
const pglite = new PGlite();

for (const sqlFile of [
  '001_initial_extended_schema.sql',
  '003_legal_compliance_arco.sql',
  '004_admin_security_audit.sql',
  '005_security_hardening_tokens.sql',
  '006_wave1_auth_profile_push_admin.sql',
  '007_ui_themes_expansion.sql',
  '002_seed_demo_data.sql'
]) {
  const sql = await fs.readFile(path.join(sqlDir, sqlFile), 'utf8');
  await pglite.exec(sql);
}

const db = createPgliteDb(pglite);
const app = createApp({ db });

const server = app.listen(config.port, () => {
  console.log(`🧪 Entrenhabitos API (PGlite local temporal) en http://localhost:${config.port}`);
});

async function shutdown(signal) {
  console.log(`\n${signal} recibido. Cerrando servidor local PGlite...`);
  server.close(async () => {
    await db.close();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
