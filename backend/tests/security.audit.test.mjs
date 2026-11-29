import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import jwt from 'jsonwebtoken';
import { PGlite } from '@electric-sql/pglite';
import { createPgliteDb } from '../src/db/pool.js';
import { createApp } from '../src/app.js';
import { assertSafeJwtSecret, DEV_JWT_FALLBACK, getConfig } from '../src/config/env.js';
import { ensureAdminUser } from '../src/db/ensureAdmin.js';
import { hashPassword } from '../src/utils/password.js';
import { createErrorHandler } from '../src/middleware/errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const sqlDir = path.resolve(__dirname, '../sql');

let pglite;
let db;
let server;
let baseUrl;

async function startTempServer(appInstance) {
  let srv;
  const url = await new Promise((resolve) => {
    srv = appInstance.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      resolve(`http://127.0.0.1:${addr.port}`);
    });
  });
  return { server: srv, url };
}

async function apiFetch(route, { method = 'GET', token = null, body = undefined, targetUrl = baseUrl, rawBody = null } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined || rawBody !== null) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${targetUrl}${route}`, {
    method,
    headers,
    body: rawBody !== null ? rawBody : body !== undefined ? JSON.stringify(body) : undefined
  });

  const data = await res.json().catch(() => null);
  return { status: res.status, headers: res.headers, data };
}

test.before(async () => {
  pglite = new PGlite();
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

  db = createPgliteDb(pglite);
  const app = createApp({ db });
  const started = await startTempServer(app);
  server = started.server;
  baseUrl = started.url;
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (db) {
    await db.close();
  }
});

test('SEC-02: Fail-Closed en configuracion de JWT_SECRET en produccion', () => {
  assert.throws(() => assertSafeJwtSecret('', 'production'), /SECURITY_CONFIG_ERROR/);
  assert.throws(() => assertSafeJwtSecret(DEV_JWT_FALLBACK, 'production'), /SECURITY_CONFIG_ERROR/);
  assert.throws(() => assertSafeJwtSecret('clave_demasiado_corta_12345', 'production'), /SECURITY_CONFIG_ERROR/);

  const strongSecret = 'A'.repeat(32);
  assert.equal(assertSafeJwtSecret(strongSecret, 'production'), strongSecret);
  assert.equal(assertSafeJwtSecret('', 'development'), DEV_JWT_FALLBACK);
});

test('SEC-04: Rate Limiting en Login y Arrepentimiento devuelve 429 y registra auditoria', async () => {
  const rlApp = createApp({
    db,
    rateLimits: {
      windowMs: 60_000,
      globalWindowMs: 60_000,
      globalMax: 50,
      loginMax: 3,
      registerMax: 2,
      publicLegalMax: 2
    }
  });
  const rlSrv = await startTempServer(rlApp);

  try {
    for (let i = 0; i < 3; i += 1) {
      const attempt = await apiFetch('/api/auth/login', {
        targetUrl: rlSrv.url,
        method: 'POST',
        body: { email: 'martin@entrenhabitos.app', password: `wrong_${i}` }
      });
      assert.equal(attempt.status, 401);
      assert.equal(attempt.headers.get('x-ratelimit-limit'), '3');
    }

    const blockedLogin = await apiFetch('/api/auth/login', {
      targetUrl: rlSrv.url,
      method: 'POST',
      body: { email: 'martin@entrenhabitos.app', password: 'wrong_4' }
    });
    assert.equal(blockedLogin.status, 429);
    assert.equal(blockedLogin.data.error.code, 'RATE_LIMITED');
    assert.ok(blockedLogin.headers.get('retry-after'));

    for (let i = 0; i < 2; i += 1) {
      const okPublic = await apiFetch('/api/legal/arrepentimiento', {
        targetUrl: rlSrv.url,
        method: 'POST',
        body: {
          nombre: `Visitante ${i}`,
          email: `visitante${i}@test.app`,
          motivo: 'Consulta valida dentro de limite.'
        }
      });
      assert.equal(okPublic.status, 201);
    }

    const blockedPublic = await apiFetch('/api/legal/arrepentimiento', {
      targetUrl: rlSrv.url,
      method: 'POST',
      body: {
        nombre: 'Spam Bot',
        email: 'bot@test.app',
        motivo: 'Flooding automatizado bloqueado.'
      }
    });
    assert.equal(blockedPublic.status, 429);

    const rlLogs = await db.query(
      `SELECT codigo_evento, status_http FROM logs_seguridad_auditoria WHERE codigo_evento = 'RATE_LIMITED'`
    );
    assert.ok(rlLogs.rows.length >= 2);
  } finally {
    await new Promise((resolve) => rlSrv.server.close(resolve));
  }
});

test('SEC-03: Rechazo 401 ante falsificacion JWT, payload manipulado, alg=none y token expirado', async () => {
  const { jwtSecret } = getConfig();
  const martinLogin = await apiFetch('/api/auth/demo-login', {
    method: 'POST',
    body: { codigoExterno: 'alumno_martin' }
  });
  const realToken = martinLogin.data.token;
  const parts = realToken.split('.');
  const decodedPayload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
  const forgedPayloadB64 = Buffer.from(JSON.stringify({ ...decodedPayload, rol: 'ADMIN' })).toString('base64url');
  const tamperedToken = `${parts[0]}.${forgedPayloadB64}.${parts[2]}`;

  const algNoneHeader = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const algNoneToken = `${algNoneHeader}.${forgedPayloadB64}.`;

  const wrongSecretToken = jwt.sign(
    { sub: 1, rol: 'ADMIN', tv: 1 },
    'secreto_externo_atacante_invalido_123456',
    { algorithm: 'HS256', expiresIn: '1h' }
  );

  const expiredToken = jwt.sign(
    { sub: decodedPayload.sub, rol: 'ALUMNO', tv: 1 },
    jwtSecret,
    { algorithm: 'HS256', expiresIn: -30 }
  );

  for (const badToken of [tamperedToken, algNoneToken, wrongSecretToken, expiredToken]) {
    const res = await apiFetch('/api/auth/me', { token: badToken });
    assert.equal(res.status, 401);
  }

  const unauthLogs = await db.query(
    `SELECT COUNT(*)::int AS cnt FROM logs_seguridad_auditoria WHERE codigo_evento = 'UNAUTHORIZED_ACCESS'`
  );
  assert.ok(unauthLogs.rows[0].cnt >= 4);
});

test('SEC-01: Revocacion inmediata de JWT tras rotar clave ADMIN y tras baja definitiva ARCO', async () => {
  const pwd1 = 'AdminAuditSegura2026!';
  const pwd2 = 'AdminAuditRotada2026!';
  await ensureAdminUser(db, {
    email: 'admin@entrenhabitos.app',
    password: pwd1,
    nombre: 'Admin Security Audit'
  });

  const adminLogin = await apiFetch('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@entrenhabitos.app', password: pwd1 }
  });
  assert.equal(adminLogin.status, 200);
  const oldAdminToken = adminLogin.data.token;

  const telBefore = await apiFetch('/api/admin/telemetry', { token: oldAdminToken });
  assert.equal(telBefore.status, 200);

  const rotateRes = await apiFetch('/api/admin/me/password', {
    method: 'PATCH',
    token: oldAdminToken,
    body: { currentPassword: pwd1, newPassword: pwd2 }
  });
  assert.equal(rotateRes.status, 200);
  assert.ok(rotateRes.data.token);

  // Token previo queda revocado al instante (token_version incrementado)
  const telWithOldToken = await apiFetch('/api/admin/telemetry', { token: oldAdminToken });
  assert.equal(telWithOldToken.status, 401);

  // El nuevo token rotado funciona inmediatamente
  const telWithNewToken = await apiFetch('/api/admin/telemetry', { token: rotateRes.data.token });
  assert.equal(telWithNewToken.status, 200);

  // Registro temporal y baja ARCO: el token del usuario borrado debe devolver 401 al instante
  const regRes = await apiFetch('/api/auth/register', {
    method: 'POST',
    body: {
      nombre: 'Usuario Baja Token',
      email: 'baja.token@test.app',
      password: 'PasswordBaja2026!',
      aceptoTerminos: true,
      aceptoDatosSensibles: true
    }
  });
  assert.equal(regRes.status, 201);
  const ephemeralToken = regRes.data.token;

  const delRes = await apiFetch('/api/legal/my-account', {
    method: 'DELETE',
    token: ephemeralToken,
    body: { confirmacion: 'ELIMINAR MI CUENTA' }
  });
  assert.equal(delRes.status, 200);

  const meAfterDelete = await apiFetch('/api/auth/me', { token: ephemeralToken });
  assert.equal(meAfterDelete.status, 401);

  const privAfterDelete = await apiFetch('/api/legal/my-privacy', { token: ephemeralToken });
  assert.equal(privAfterDelete.status, 401);
});

test('SEC-09 & SEC-10: Bloqueo de escalacion de privilegios en registro, claves debiles, demo-login ADMIN y kill-switch', async () => {
  // Intento de asignar rol=ADMIN al registrarse es ignorado -> siempre ALUMNO
  const escalateReg = await apiFetch('/api/auth/register', {
    method: 'POST',
    body: {
      nombre: 'Intento Admin',
      email: 'escalate@test.app',
      password: 'PasswordFuerte2026!',
      rol: 'ADMIN',
      esDemo: true,
      coachAsignadoId: 999,
      aceptoTerminos: true,
      aceptoDatosSensibles: true
    }
  });
  assert.equal(escalateReg.status, 201);
  assert.equal(escalateReg.data.user.rol, 'ALUMNO');
  assert.equal(escalateReg.data.user.esDemo, false);
  await db.query(`DELETE FROM usuarios WHERE id = $1`, [escalateReg.data.user.id]);

  // Politica minima de 8 caracteres
  const weakPwdReg = await apiFetch('/api/auth/register', {
    method: 'POST',
    body: {
      nombre: 'Clave Corta',
      email: 'weakpwd@test.app',
      password: '123456',
      aceptoTerminos: true,
      aceptoDatosSensibles: true
    }
  });
  assert.equal(weakPwdReg.status, 400);
  assert.equal(weakPwdReg.data.error.code, 'VALIDATION_ERROR');

  // Demo-login nunca permite obtener ADMIN por codigo ni por id
  const adminRow = await db.query(`SELECT id FROM usuarios WHERE rol = 'ADMIN' LIMIT 1`);
  const adminDemoCode = await apiFetch('/api/auth/demo-login', {
    method: 'POST',
    body: { codigoExterno: 'admin_principal' }
  });
  assert.equal(adminDemoCode.status, 404);

  const adminDemoId = await apiFetch('/api/auth/demo-login', {
    method: 'POST',
    body: { id: adminRow.rows[0].id }
  });
  assert.equal(adminDemoId.status, 404);

  // Kill-switch ENABLE_DEMO_MODE=false bloquea cuentas y login demo con 403
  const prevDemoFlag = process.env.ENABLE_DEMO_MODE;
  process.env.ENABLE_DEMO_MODE = 'false';
  try {
    const listOff = await apiFetch('/api/auth/demo-accounts');
    assert.equal(listOff.status, 403);
    assert.equal(listOff.data.error.code, 'DEMO_MODE_DISABLED');

    const loginOff = await apiFetch('/api/auth/demo-login', {
      method: 'POST',
      body: { codigoExterno: 'alumno_martin' }
    });
    assert.equal(loginOff.status, 403);
    assert.equal(loginOff.data.error.code, 'DEMO_MODE_DISABLED');
  } finally {
    if (prevDemoFlag === undefined) {
      delete process.env.ENABLE_DEMO_MODE;
    } else {
      process.env.ENABLE_DEMO_MODE = prevDemoFlag;
    }
  }
});

test('SEC-05: Aislamiento estricto multi-tenant Coach vs Coach (sin fuga NULL) y Alumno IDOR', async () => {
  const coachBHash = hashPassword('CoachBPassword2026!');
  const coachBRes = await db.query(
    `INSERT INTO usuarios (codigo_externo, nombre, email, password_hash, rol, es_demo, activo)
     VALUES ('coach_b_test', 'Coach B', 'coachb@test.app', $1, 'COACH', FALSE, TRUE)
     RETURNING id`,
    [coachBHash]
  );
  const coachBId = coachBRes.rows[0].id;

  const orphanRes = await db.query(
    `INSERT INTO usuarios (codigo_externo, nombre, email, password_hash, rol, coach_asignado_id, es_demo, activo)
     VALUES ('alumno_huerfano', 'Alumno Sin Coach', 'huerfano@test.app', $1, 'ALUMNO', NULL, FALSE, TRUE)
     RETURNING id`,
    [coachBHash]
  );
  const orphanId = orphanRes.rows[0].id;

  try {
    const coachBLogin = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: { email: 'coachb@test.app', password: 'CoachBPassword2026!' }
    });
    assert.equal(coachBLogin.status, 200);
    const coachBToken = coachBLogin.data.token;

    const dashB = await apiFetch('/api/coach/dashboard', { token: coachBToken });
    assert.equal(dashB.status, 200);
    assert.equal(dashB.data.alumnos.length, 0);

    const searchB = await apiFetch('/api/coach/students?q=Martin', { token: coachBToken });
    assert.equal(searchB.status, 200);
    assert.equal(searchB.data.alumnos.length, 0);

    for (const forbiddenUrl of [
      '/api/coach/students/alumno_martin/dossier',
      `/api/coach/students/${orphanId}/dossier`,
      '/api/students/alumno_martin/summary',
      `/api/students/${orphanId}/summary`
    ]) {
      const r = await apiFetch(forbiddenUrl, { token: coachBToken });
      assert.equal(r.status, 403);
    }

    const prescForbidden = await apiFetch('/api/coach/students/alumno_martin/prescriptions', {
      method: 'POST',
      token: coachBToken,
      body: { tipo: 'MENSAJE_RESCATE', mensaje: 'Intento transversal' }
    });
    assert.equal(prescForbidden.status, 403);

    const interviewsListB = await apiFetch('/api/coach/interviews', { token: coachBToken });
    assert.equal(interviewsListB.status, 200);
    assert.equal(interviewsListB.data.interviews.length, 0);

    const ivRes = await db.query(
      `INSERT INTO entrevistas_1a1 (codigo_externo, alumno_id, coach_id, fecha, hora, estado, notas_alumno)
       VALUES ('iv_sec_test', (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_martin'),
               (SELECT id FROM usuarios WHERE codigo_externo = 'coach_mariano'),
               '2026-12-10', '18:00', 'pendiente', 'Nota test aislamiento')
       RETURNING id`
    );
    const foreignIvId = ivRes.rows[0].id;
    try {
      const ivPatchForbidden = await apiFetch(`/api/coach/interviews/${foreignIvId}`, {
        method: 'PATCH',
        token: coachBToken,
        body: { estado: 'confirmada' }
      });
      assert.equal(ivPatchForbidden.status, 403);
    } finally {
      await db.query(`DELETE FROM entrevistas_1a1 WHERE id = $1`, [foreignIvId]);
    }

    // ADMIN mantiene supervision de cohorte en /api/coach/dashboard
    const adminLogin = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@entrenhabitos.app', password: 'AdminAuditRotada2026!' }
    });
    const adminCoachDash = await apiFetch('/api/coach/dashboard', { token: adminLogin.data.token });
    assert.equal(adminCoachDash.status, 200);
    assert.ok(adminCoachDash.data.alumnos.length >= 4);

    // Alumno IDOR horizontal bloqueado
    const martinLogin = await apiFetch('/api/auth/demo-login', {
      method: 'POST',
      body: { codigoExterno: 'alumno_martin' }
    });
    const martinToken = martinLogin.data.token;

    const idorSummary = await apiFetch('/api/students/alumno_carlos/summary', { token: martinToken });
    assert.equal(idorSummary.status, 403);

    const idorCheckin = await apiFetch('/api/students/alumno_carlos/checkins', {
      method: 'POST',
      token: martinToken,
      body: { estado: 'ideal', energia: 4, dificultad: 2 }
    });
    assert.equal(idorCheckin.status, 403);

    const idorPlan = await apiFetch('/api/students/alumno_carlos/plan', {
      method: 'PUT',
      token: martinToken,
      body: { frecuenciaObjetivo: 2 }
    });
    assert.equal(idorPlan.status, 403);
  } finally {
    await db.query(`DELETE FROM usuarios WHERE id IN ($1, $2)`, [orphanId, coachBId]);
  }
});

test('SQLi y Fuzzing de parametros: cero 500, Fail-Closed e integridad de tablas', async () => {
  const coachLogin = await apiFetch('/api/auth/demo-login', {
    method: 'POST',
    body: { codigoExterno: 'coach_mariano' }
  });
  const coachToken = coachLogin.data.token;

  const adminLogin = await apiFetch('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@entrenhabitos.app', password: 'AdminAuditRotada2026!' }
  });
  const adminToken = adminLogin.data.token;

  const sqliStrings = ["' OR '1'='1", "admin' --", "'; DROP TABLE usuarios; --", '%_\\\\'];

  for (const payload of sqliStrings) {
    const loginAttempt = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: { email: 'martin@entrenhabitos.app', password: payload }
    });
    assert.equal(loginAttempt.status, 401);

    const searchAttempt = await apiFetch(`/api/coach/students?q=${encodeURIComponent(payload)}`, {
      token: coachToken
    });
    assert.equal(searchAttempt.status, 200);
    assert.ok(Array.isArray(searchAttempt.data.alumnos));

    const logsStatusAttempt = await apiFetch(
      `/api/admin/security-logs?statusMin=${encodeURIComponent(payload)}`,
      { token: adminToken }
    );
    assert.equal(logsStatusAttempt.status, 200);
    assert.deepEqual(logsStatusAttempt.data.logs, []);
  }

  const wildcardOnly = await apiFetch('/api/coach/students?q=%%___', { token: coachToken });
  assert.equal(wildcardOnly.status, 200);
  assert.deepEqual(wildcardOnly.data.alumnos, []);

  const userIntact = await db.query(`SELECT COUNT(*)::int AS cnt FROM usuarios`);
  assert.ok(userIntact.rows[0].cnt >= 5);
});

test('SEC-06 & SEC-07: Rechazo de Mass Assignment y Payload Bomb (>100 KB)', async () => {
  const sofiaLogin = await apiFetch('/api/auth/demo-login', {
    method: 'POST',
    body: { codigoExterno: 'alumno_sofia' }
  });
  const sofiaToken = sofiaLogin.data.token;

  const massAssignOnb = await apiFetch('/api/students/alumno_sofia/onboarding', {
    method: 'POST',
    token: sofiaToken,
    body: {
      q_historial: 'principiante',
      isAdmin: true,
      injectedField: 'payload'
    }
  });
  assert.equal(massAssignOnb.status, 400);
  assert.equal(massAssignOnb.data.error.code, 'VALIDATION_ERROR');

  const coachLogin = await apiFetch('/api/auth/demo-login', {
    method: 'POST',
    body: { codigoExterno: 'coach_mariano' }
  });
  const badPayloadPresc = await apiFetch('/api/coach/students/alumno_martin/prescriptions', {
    method: 'POST',
    token: coachLogin.data.token,
    body: {
      tipo: 'MENSAJE_RESCATE',
      mensaje: 'Prueba payload anidado',
      payload: { nestedObj: { a: 1 } }
    }
  });
  assert.equal(badPayloadPresc.status, 400);

  const oversizedJson = JSON.stringify({
    email: 'martin@entrenhabitos.app',
    password: 'A'.repeat(130_000)
  });
  const bombRes = await apiFetch('/api/auth/login', {
    method: 'POST',
    rawBody: oversizedJson
  });
  assert.equal(bombRes.status, 413);
  assert.equal(bombRes.data.error.code, 'PAYLOAD_TOO_LARGE');
});

test('SEC-08: Cero fuga de password_hash, secretos o detalles SQL internos en produccion', async () => {
  const wrongSecretMarker = 'SuperSecretPasswordLeakCheck_98765!';
  await apiFetch('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@entrenhabitos.app', password: wrongSecretMarker }
  });

  const adminLogin = await apiFetch('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@entrenhabitos.app', password: 'AdminAuditRotada2026!' }
  });
  const adminToken = adminLogin.data.token;

  const martinLogin = await apiFetch('/api/auth/demo-login', {
    method: 'POST',
    body: { codigoExterno: 'alumno_martin' }
  });
  const coachLogin = await apiFetch('/api/auth/demo-login', {
    method: 'POST',
    body: { codigoExterno: 'coach_mariano' }
  });

  const responsesToInspect = [
    martinLogin.data,
    (await apiFetch('/api/auth/me', { token: martinLogin.data.token })).data,
    (await apiFetch('/api/students/alumno_martin/summary', { token: martinLogin.data.token })).data,
    (await apiFetch('/api/coach/students/alumno_martin/dossier', { token: coachLogin.data.token })).data,
    (await apiFetch('/api/legal/my-data/export', { token: martinLogin.data.token })).data,
    (await apiFetch('/api/admin/legal-audit', { token: adminToken })).data,
    (await apiFetch('/api/admin/security-logs?limit=50', { token: adminToken })).data
  ];

  const serialized = JSON.stringify(responsesToInspect);
  assert.equal(serialized.includes('password_hash'), false);
  assert.equal(serialized.includes('scrypt$'), false);
  assert.equal(serialized.includes(wrongSecretMarker), false);

  // Error handler en NODE_ENV=production oculta details de DB constraint
  const prevEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  try {
    const middleware = createErrorHandler(null);
    let capturedStatus = null;
    let capturedBody = null;
    const mockRes = {
      status(code) {
        capturedStatus = code;
        return this;
      },
      json(body) {
        capturedBody = body;
        return this;
      }
    };
    await middleware(
      { code: '23514', detail: 'Key (estado)=(invalid) failing constraint', message: 'raw pg error' },
      { method: 'POST', originalUrl: '/api/test', headers: {} },
      mockRes,
      () => {}
    );
    assert.equal(capturedStatus, 400);
    assert.equal(capturedBody.error.code, 'DATABASE_CONSTRAINT_ERROR');
    assert.equal(capturedBody.error.details, undefined);
  } finally {
    process.env.NODE_ENV = prevEnv;
  }
});

test('SEC-07: Headers de seguridad HTTP endurecidos y x-powered-by deshabilitado', async () => {
  const health = await apiFetch('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.headers.get('x-powered-by'), null);
  assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(health.headers.get('x-frame-options'), 'DENY');
  assert.equal(health.headers.get('referrer-policy'), 'no-referrer');
  const csp = health.headers.get('content-security-policy') || '';
  assert.ok(csp.includes("default-src 'none'"));
  assert.ok(csp.includes("frame-ancestors 'none'"));
});

test('Auditoría XSS: Persistencia segura de payloads XSS sin ejecucion + 0 sinks inseguros en frontend/src', async () => {
  const xssPayload = '<script>alert("xss")</script><img src=x onerror=alert(1)>';
  const martinLogin = await apiFetch('/api/auth/demo-login', {
    method: 'POST',
    body: { codigoExterno: 'alumno_martin' }
  });
  const martinToken = martinLogin.data.token;

  const chkRes = await apiFetch('/api/students/alumno_martin/checkins', {
    method: 'POST',
    token: martinToken,
    body: {
      estado: 'ideal',
      energia: 4,
      dificultad: 3,
      notas: xssPayload,
      fecha: '2026-11-29'
    }
  });
  assert.equal(chkRes.status, 201);
  assert.ok(chkRes.data.checkInId);
  assert.equal(chkRes.headers.get('content-type')?.includes('application/json'), true);
  assert.equal(chkRes.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(
    chkRes.data.summary.historialCheckins.some((c) => c.id === chkRes.data.checkInId && c.notas === xssPayload),
    true
  );

  // Limpiar check-in temporal para no alterar estado seed en otras aserciones
  await db.query(`DELETE FROM checkins_adherencia WHERE id = $1`, [chkRes.data.checkInId]);

  // Escaneo estatico del frontend buscando sinks XSS peligrosos
  const frontendSrcDir = path.resolve(__dirname, '../../frontend/src');
  const queue = [frontendSrcDir];
  const dangerousHits = [];
  const sinkRegex = /(dangerouslySetInnerHTML|\.innerHTML\s*=|\.outerHTML\s*=|document\.write\s*\(|\beval\s*\(|new Function\s*\()/;

  while (queue.length > 0) {
    const dir = queue.shift();
    const entries = await fs.readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        queue.push(fullPath);
      } else if (/\.(js|jsx|ts|tsx)$/i.test(entry.name)) {
        const content = await fs.readFile(fullPath, 'utf8');
        if (sinkRegex.test(content)) {
          dangerousHits.push(path.relative(frontendSrcDir, fullPath));
        }
      }
    }
  }

  assert.deepEqual(dangerousHits, []);
});

test('SEC-11..14: Rechazo avatar SVG/XSS, anti-enumeracion forgot-password y RBAC en endpoints ejecutivos Admin', async () => {
  const martinLogin = await apiFetch('/api/auth/demo-login', {
    method: 'POST',
    body: { codigoExterno: 'alumno_martin' }
  });
  const coachLogin = await apiFetch('/api/auth/demo-login', {
    method: 'POST',
    body: { codigoExterno: 'coach_mariano' }
  });
  const martinToken = martinLogin.data.token;
  const coachToken = coachLogin.data.token;

  // Rechazo de SVG malicioso en avatarUrl
  const svgAvatarRes = await apiFetch('/api/auth/me/profile', {
    method: 'PATCH',
    token: martinToken,
    body: { avatarUrl: 'data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+PC9zdmc+' }
  });
  assert.equal(svgAvatarRes.status, 400);
  assert.equal(svgAvatarRes.data.error.code, 'INVALID_AVATAR');

  // Rechazo de URL externa arbitraria en avatarUrl
  const extAvatarRes = await apiFetch('/api/auth/me/profile', {
    method: 'PATCH',
    token: martinToken,
    body: { avatarUrl: 'https://evil.example/tracker.png' }
  });
  assert.equal(extAvatarRes.status, 400);

  // Anti-enumeracion identica en forgot-password
  const unknownForgot = await apiFetch('/api/auth/forgot-password', {
    method: 'POST',
    body: { email: 'inexistente_12345@example.com' }
  });
  const knownForgot = await apiFetch('/api/auth/forgot-password', {
    method: 'POST',
    body: { email: 'martin@entrenhabitos.app' }
  });
  assert.equal(unknownForgot.status, 200);
  assert.equal(knownForgot.status, 200);
  assert.equal(unknownForgot.data.message, knownForgot.data.message);
  assert.equal('token' in knownForgot.data, false);

  // RBAC estricto 403 en nuevos endpoints ejecutivos Admin
  for (const pathUrl of ['/api/admin/executive-report', '/api/admin/users', '/api/admin/export-report']) {
    const rStudent = await apiFetch(pathUrl, { token: martinToken });
    const rCoach = await apiFetch(pathUrl, { token: coachToken });
    assert.equal(rStudent.status, 403);
    assert.equal(rCoach.status, 403);
  }
});

