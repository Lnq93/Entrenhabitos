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

const schemaSql = await fs.readFile(path.join(sqlDir, '001_initial_extended_schema.sql'), 'utf8');
const seedSql = await fs.readFile(path.join(sqlDir, '002_seed_demo_data.sql'), 'utf8');
await pglite.exec(schemaSql);
await pglite.exec(seedSql);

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
