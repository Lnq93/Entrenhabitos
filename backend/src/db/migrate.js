import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getConfig } from '../config/env.js';
import { createPgDb } from './pool.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function runMigrations(db) {
  const migrationFiles = [
    '001_initial_extended_schema.sql',
    '003_legal_compliance_arco.sql',
    '004_admin_security_audit.sql',
    '005_security_hardening_tokens.sql',
    '006_wave1_auth_profile_push_admin.sql',
    '007_ui_themes_expansion.sql'
  ];
  for (const fileName of migrationFiles) {
    const schemaPath = path.resolve(__dirname, '../../sql', fileName);
    const sql = await fs.readFile(schemaPath, 'utf8');
    await db.query(sql);
  }
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === __filename;

if (isDirectRun) {
  const config = getConfig();
  const db = createPgDb(config.databaseUrl);
  try {
    await runMigrations(db);
    console.log('✅ Migraciones 001, 003, 004, 005, 006 y 007 aplicadas correctamente en PostgreSQL.');
  } finally {
    await db.close();
  }
}
