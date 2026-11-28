import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getConfig } from '../config/env.js';
import { createPgDb } from './pool.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function runSeed(db) {
  const seedPath = path.resolve(__dirname, '../../sql/002_seed_demo_data.sql');
  const sql = await fs.readFile(seedPath, 'utf8');
  await db.query(sql);
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === __filename;

if (isDirectRun) {
  const config = getConfig();
  const db = createPgDb(config.databaseUrl);
  try {
    await runSeed(db);
    console.log('✅ Semilla demo 002 ejecutada correctamente (idempotente).');
  } finally {
    await db.close();
  }
}
