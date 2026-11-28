import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getConfig } from '../config/env.js';
import { createPgDb } from './pool.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function runMigrations(db) {
  const schemaPath = path.resolve(__dirname, '../../sql/001_initial_extended_schema.sql');
  const sql = await fs.readFile(schemaPath, 'utf8');
  await db.query(sql);
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === __filename;

if (isDirectRun) {
  const config = getConfig();
  const db = createPgDb(config.databaseUrl);
  try {
    await runMigrations(db);
    console.log('✅ Migracion 001 aplicada correctamente en PostgreSQL.');
  } finally {
    await db.close();
  }
}
