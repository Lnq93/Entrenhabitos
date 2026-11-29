import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getConfig } from '../config/env.js';
import { createPgDb } from './pool.js';
import { hashPassword } from '../utils/password.js';

export async function ensureAdminUser(
  db,
  {
    email = 'admin@entrenhabitos.app',
    password,
    nombre = 'Administrador Entrenhabitos'
  } = {}
) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('ADMIN_EMAIL invalido o faltante');
  }
  if (!password || String(password).length < 10) {
    throw new Error('ADMIN_PASSWORD es obligatorio y debe tener al menos 10 caracteres');
  }

  const passwordHash = hashPassword(password);

  const { rows } = await db.query(
    `INSERT INTO usuarios (
       codigo_externo, nombre, email, password_hash, rol, avatar, es_demo, activo
     ) VALUES ('admin_principal', $1, $2, $3, 'ADMIN', '🛡️', FALSE, TRUE)
     ON CONFLICT (codigo_externo) DO UPDATE SET
       nombre = EXCLUDED.nombre,
       email = EXCLUDED.email,
       password_hash = EXCLUDED.password_hash,
       rol = 'ADMIN',
       es_demo = FALSE,
       activo = TRUE,
       actualizado_en = NOW()
     RETURNING id, codigo_externo, nombre, email, rol, es_demo, activo`,
    [String(nombre).trim() || 'Administrador Entrenhabitos', cleanEmail, passwordHash]
  );

  return rows[0];
}

const __filename = import.meta?.url ? fileURLToPath(import.meta.url) : '';
const isDirectRun = Boolean(
  __filename && process.argv[1] && path.resolve(process.argv[1]) === __filename
);

if (isDirectRun) {
  const config = getConfig();
  const db = createPgDb(config.databaseUrl);
  try {
    const admin = await ensureAdminUser(db, {
      email: config.adminEmail,
      password: config.adminPassword,
      nombre: config.adminName
    });
    console.log(`✅ Usuario ADMIN garantizado: ${admin.email} (rol=${admin.rol}, es_demo=${admin.es_demo})`);
  } finally {
    await db.close();
  }
}
