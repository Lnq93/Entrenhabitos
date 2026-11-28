import { getConfig } from './config/env.js';
import { createPgDb } from './db/pool.js';
import { createApp } from './app.js';

const config = getConfig();

let db;
try {
  db = createPgDb(config.databaseUrl);
  await db.query('SELECT 1');
} catch (error) {
  console.error('❌ No se pudo conectar a PostgreSQL:', error.message);
  process.exit(1);
}

const app = createApp({ db });
const server = app.listen(config.port, () => {
  console.log(`🚀 Entrenhabitos API escuchando en http://localhost:${config.port}`);
});

async function shutdown(signal) {
  console.log(`\n${signal} recibido. Cerrando servidor y pool PostgreSQL...`);
  server.close(async () => {
    await db.close();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
