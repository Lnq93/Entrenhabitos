import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { createPgliteDb } from '../src/db/pool.js';
import { createApp } from '../src/app.js';
import { ensureAdminUser } from '../src/db/ensureAdmin.js';
import { runDailyAudit } from '../src/services/dailyAuditService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const sqlDir = path.resolve(__dirname, '../sql');

let pglite;
let db;
let server;
let baseUrl;

async function apiFetch(route, { method = 'GET', token = null, body = undefined } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${route}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });

  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}

test.before(async () => {
  pglite = new PGlite();
  const schemaSql = await fs.readFile(path.join(sqlDir, '001_initial_extended_schema.sql'), 'utf8');
  const legalSql = await fs.readFile(path.join(sqlDir, '003_legal_compliance_arco.sql'), 'utf8');
  const adminAuditSql = await fs.readFile(path.join(sqlDir, '004_admin_security_audit.sql'), 'utf8');
  const tokensSql = await fs.readFile(path.join(sqlDir, '005_security_hardening_tokens.sql'), 'utf8');
  const wave1Sql = await fs.readFile(path.join(sqlDir, '006_wave1_auth_profile_push_admin.sql'), 'utf8');
  const themesSql = await fs.readFile(path.join(sqlDir, '007_ui_themes_expansion.sql'), 'utf8');
  const seedSql = await fs.readFile(path.join(sqlDir, '002_seed_demo_data.sql'), 'utf8');

  await pglite.exec(schemaSql);
  await pglite.exec(legalSql);
  await pglite.exec(adminAuditSql);
  await pglite.exec(tokensSql);
  await pglite.exec(wave1Sql);
  await pglite.exec(themesSql);
  // Ejecutar semilla dos veces seguidas para demostrar 100% idempotencia
  await pglite.exec(seedSql);
  await pglite.exec(seedSql);

  db = createPgliteDb(pglite);
  const app = createApp({ db });

  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (db) {
    await db.close();
  }
});

test('1. Semilla idempotente, /api/health y /api/catalogs sobre PostgreSQL real', async () => {
  const counts = await db.query(
    `SELECT
       (SELECT COUNT(*)::int FROM usuarios) AS usuarios,
       (SELECT COUNT(*)::int FROM catalogo_barreras) AS barreras,
       (SELECT COUNT(*)::int FROM catalogo_intervenciones) AS intervenciones,
       (SELECT COUNT(*)::int FROM sesiones_plan_dual) AS sesiones,
       (SELECT COUNT(*)::int FROM checkins_adherencia) AS checkins`
  );
  assert.equal(counts.rows[0].usuarios, 5);
  assert.equal(counts.rows[0].barreras, 5);
  assert.equal(counts.rows[0].intervenciones, 7);
  assert.equal(counts.rows[0].sesiones, 10);
  assert.equal(counts.rows[0].checkins, 13);

  const health = await apiFetch('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.status, 'ok');
  assert.equal(health.data.dbEngine, 'pglite');

  const catalogs = await apiFetch('/api/catalogs');
  assert.equal(catalogs.status, 200);
  assert.equal(catalogs.data.barreras.length, 5);
  assert.equal(catalogs.data.intervenciones.length, 7);
  assert.equal(catalogs.data.preguntasOnboarding.length, 5);
});

test('2. Autenticacion Demo, Login Credenciales, Registro y Control RBAC', async () => {
  const demos = await apiFetch('/api/auth/demo-accounts');
  assert.equal(demos.status, 200);
  assert.equal(demos.data.accounts.length, 5);
  assert.equal(demos.data.accounts[0].rol, 'COACH');

  const coachLogin = await apiFetch('/api/auth/demo-login', {
    method: 'POST',
    body: { codigoExterno: 'coach_mariano' }
  });
  assert.equal(coachLogin.status, 200);
  assert.ok(coachLogin.data.token);
  assert.equal(coachLogin.data.user.rol, 'COACH');

  const martinCredLogin = await apiFetch('/api/auth/login', {
    method: 'POST',
    body: { email: 'martin@entrenhabitos.app', password: 'entrenhabitos123' }
  });
  assert.equal(martinCredLogin.status, 200);
  assert.equal(martinCredLogin.data.user.codigoExterno, 'alumno_martin');
  const martinToken = martinCredLogin.data.token;

  const badLogin = await apiFetch('/api/auth/login', {
    method: 'POST',
    body: { email: 'martin@entrenhabitos.app', password: 'clave_incorrecta' }
  });
  assert.equal(badLogin.status, 401);

  const meRes = await apiFetch('/api/auth/me', { token: martinToken });
  assert.equal(meRes.status, 200);
  assert.equal(meRes.data.user.email, 'martin@entrenhabitos.app');

  // RBAC: Alumno no puede entrar al panel del Coach ni al resumen de otro alumno
  const forbiddenCoach = await apiFetch('/api/coach/dashboard', { token: martinToken });
  assert.equal(forbiddenCoach.status, 403);

  const forbiddenOtherStudent = await apiFetch('/api/students/alumno_carlos/summary', { token: martinToken });
  assert.equal(forbiddenOtherStudent.status, 403);

  // Registro nuevo alumno con consentimientos legales AR
  const regRes = await apiFetch('/api/auth/register', {
    method: 'POST',
    body: {
      nombre: 'Valentina Cruz',
      email: 'valentina@test.app',
      password: 'Password2026!',
      edad: 28,
      profesion: 'Arquitecta',
      aceptoTerminos: true,
      aceptoDatosSensibles: true
    }
  });
  assert.equal(regRes.status, 201);
  assert.equal(regRes.data.user.rol, 'ALUMNO');
});

test('3. Onboarding de Sofia + Plan Dual con Anclajes Horarios y Dia Comodin', async () => {
  const sofiaLogin = await apiFetch('/api/auth/demo-login', {
    method: 'POST',
    body: { identifier: 'alumno_sofia' }
  });
  assert.equal(sofiaLogin.status, 200);
  const sofiaToken = sofiaLogin.data.token;

  const onbRes = await apiFetch('/api/students/alumno_sofia/onboarding', {
    method: 'POST',
    token: sofiaToken,
    body: {
      q_historial: 'principiante',
      q_motivo_abandono: 'tiempo',
      q_reaccion_fallo: 'todo_o_nada',
      q_disponibilidad: '4_dias',
      q_version_minima: 'si_clave'
    }
  });
  assert.equal(onbRes.status, 200);
  // Principiante pidiendo 4 dias -> Piso sostenible frena en 3 dias
  assert.equal(onbRes.data.diagnosis.frecuenciaRecomendada, 3);
  assert.equal(onbRes.data.summary.perfil.onboardingCompletado, true);
  assert.equal(onbRes.data.summary.planSemanal.dias.length, 3);
  assert.ok(onbRes.data.summary.planSemanal.dias[0].bloqueHorario);
  assert.ok(onbRes.data.summary.planSemanal.dias[0].gatilloCotidiano);
  assert.equal(onbRes.data.summary.planSemanal.dias[2].esDiaComodin, true);

  // Edicion personalizada del Plan Dual preservando anclajes
  const editPlanRes = await apiFetch('/api/students/alumno_sofia/plan', {
    method: 'PUT',
    token: sofiaToken,
    body: {
      frecuenciaObjetivo: 2,
      dias: [
        {
          dia: 'Martes',
          nombreSesion: 'Full Body Diseno',
          bloqueHorario: '08:00 hs',
          gatilloCotidiano: 'Despues del primer cafe de la manana',
          esDiaComodin: false,
          ideal: { titulo: 'Fuerza 45 min', duracionMin: 45, ejercicios: ['Goblet Squat 3x10', 'Remo 3x10'] },
          minima: { titulo: 'Escudo 15 min', duracionMin: 15, ejercicios: ['Goblet Squat 2x10'] }
        },
        {
          dia: 'Sabado',
          nombreSesion: 'Movilidad Flexible',
          bloqueHorario: '11:00 hs',
          gatilloCotidiano: 'Ventana flexible de fin de semana',
          esDiaComodin: true,
          ideal: { titulo: 'Full Body B 45 min', duracionMin: 45, ejercicios: ['Peso Muerto Rumano 3x10'] },
          minima: { titulo: 'Casa 15 min', duracionMin: 15, ejercicios: ['Puente gluteos 3x15'] }
        }
      ]
    }
  });
  assert.equal(editPlanRes.status, 200);
  assert.equal(editPlanRes.data.planSemanal.frecuenciaObjetivo, 2);
  assert.equal(editPlanRes.data.planSemanal.dias[0].bloqueHorario, '08:00 hs');
  assert.equal(editPlanRes.data.planSemanal.dias[1].esDiaComodin, true);
});

test('4. Check-ins, Reglas Adaptativas, Descanso Protegido y Aprendizaje Bayesiano', async () => {
  const sofiaLogin = await apiFetch('/api/auth/demo-login', {
    method: 'POST',
    body: { identifier: 'alumno_sofia' }
  });
  const token = sofiaLogin.data.token;

  // Rechazo 400 si missed sin barreraId
  const missingBarrier = await apiFetch('/api/students/alumno_sofia/checkins', {
    method: 'POST',
    token,
    body: { estado: 'missed', energia: 1, dificultad: 5 }
  });
  assert.equal(missingBarrier.status, 400);
  assert.equal(missingBarrier.data.error.code, 'BARRIER_REQUIRED');

  // Check-in minima con B1_TIME
  const minChk = await apiFetch('/api/students/alumno_sofia/checkins', {
    method: 'POST',
    token,
    body: { estado: 'minima', barreraId: 'B1_TIME', energia: 3, dificultad: 4, fecha: '2026-11-24' }
  });
  assert.equal(minChk.status, 201);
  assert.equal(minChk.data.recommendation.ruleId, 'RULE_RESCUE_CONFIRMED_01');
  assert.equal(minChk.data.metricas.tasaAdherencia, 100);
  assert.equal(minChk.data.metricas.tasaSalvatajeMinima, 100);

  // Descanso protegido NO requiere barrera y NO penaliza la tasa de adherencia
  const restChk = await apiFetch('/api/students/alumno_sofia/checkins', {
    method: 'POST',
    token,
    body: { estado: 'descanso_protegido', energia: 2, fecha: '2026-11-25' }
  });
  assert.equal(restChk.status, 201);
  assert.equal(restChk.data.recommendation.ruleId, 'RULE_PROTECTED_REST_01');
  assert.equal(restChk.data.metricas.tasaAdherencia, 100);
  assert.equal(restChk.data.metricas.descansosProtegidosCount, 1);

  // Check-in missed con B2_ENERGY dispara INT_02 (Micro-meta 2 min)
  const missedChk = await apiFetch('/api/students/alumno_sofia/checkins', {
    method: 'POST',
    token,
    body: { estado: 'missed', barreraId: 'B2_ENERGY', energia: 1, dificultad: 5, fecha: '2026-11-27' }
  });
  assert.equal(missedChk.status, 201);
  assert.equal(missedChk.data.recommendation.intervention.id, 'INT_02');
  const appliedId = missedChk.data.appliedInterventionId;
  assert.ok(appliedId);

  // Feedback positivo calibra peso hacia arriba (0.50 -> 0.65)
  const evalYes = await apiFetch(`/api/students/alumno_sofia/interventions/${appliedId}/feedback`, {
    method: 'POST',
    token,
    body: { feedback: 'si' }
  });
  assert.equal(evalYes.status, 200);
  assert.equal(evalYes.data.pesoEfectividad, 0.65);

  // Feedback negativo calibra peso hacia abajo (0.65 -> 0.45)
  const evalNo = await apiFetch(`/api/students/alumno_sofia/interventions/${appliedId}/feedback`, {
    method: 'POST',
    token,
    body: { feedback: 'no' }
  });
  assert.equal(evalNo.status, 200);
  assert.equal(evalNo.data.pesoEfectividad, 0.45);
});

test('5. Coach Dashboard, Busqueda Fail-Closed, Prescripciones en Vivo y Ciclo Entrevista 1-a-1', async () => {
  const coachLogin = await apiFetch('/api/auth/demo-login', {
    method: 'POST',
    body: { identifier: 'coach_mariano' }
  });
  const coachToken = coachLogin.data.token;

  const carlosLogin = await apiFetch('/api/auth/demo-login', {
    method: 'POST',
    body: { identifier: 'alumno_carlos' }
  });
  const carlosToken = carlosLogin.data.token;

  // Dashboard prioridad rojo -> amarillo -> verde
  const dash = await apiFetch('/api/coach/dashboard', { token: coachToken });
  assert.equal(dash.status, 200);
  assert.equal(dash.data.alumnos[0].codigoExterno, 'alumno_carlos');
  assert.equal(dash.data.alumnos[0].alertaRiesgo, 'rojo');

  // Busqueda Fail-Closed
  const failClosedRes = await apiFetch('/api/coach/students?q=!!!', { token: coachToken });
  assert.equal(failClosedRes.status, 200);
  assert.deepEqual(failClosedRes.data.alumnos, []);

  const validSearch = await apiFetch('/api/coach/students?q=Carlos', { token: coachToken });
  assert.equal(validSearch.status, 200);
  assert.equal(validSearch.data.alumnos.length, 1);
  assert.equal(validSearch.data.alumnos[0].codigoExterno, 'alumno_carlos');

  // Coach receta Semana de Descarga a Carlos
  const descargaRes = await apiFetch('/api/coach/students/alumno_carlos/prescriptions', {
    method: 'POST',
    token: coachToken,
    body: { tipo: 'SEMANA_DESCARGA' }
  });
  assert.equal(descargaRes.status, 201);
  assert.equal(descargaRes.data.dossier.planSemanal.preferirMinima, true);
  assert.equal(descargaRes.data.dossier.planSemanal.dias[0].preferirMinima, true);
  const prescId = descargaRes.data.prescription.id;

  // Alumno marca prescripcion como leida (registra timestamp UTC)
  const readRes = await apiFetch(`/api/students/alumno_carlos/prescriptions/${prescId}/read`, {
    method: 'PATCH',
    token: carlosToken
  });
  assert.equal(readRes.status, 200);
  assert.equal(readRes.data.leidaPorAlumno, true);
  assert.ok(readRes.data.leidaEn);

  // Coach recalibra a Carlos a 2 dias blindados
  const calRes = await apiFetch('/api/coach/students/alumno_carlos/prescriptions', {
    method: 'POST',
    token: coachToken,
    body: { tipo: 'CALIBRAR_FRECUENCIA', frecuenciaObjetivo: 2 }
  });
  assert.equal(calRes.status, 201);
  assert.equal(calRes.data.dossier.planSemanal.frecuenciaObjetivo, 2);
  assert.equal(calRes.data.dossier.planSemanal.dias.length, 2);

  // Ciclo completo de Entrevista 1-a-1 + Invariante de Reapertura
  const schedRes = await apiFetch('/api/students/alumno_carlos/interviews', {
    method: 'POST',
    token: carlosToken,
    body: { fecha: '2026-12-02', hora: '18:30', notas: 'Ajustar guardias de diciembre.' }
  });
  assert.equal(schedRes.status, 201);
  const interviewId = schedRes.data.interview.id;
  assert.ok(schedRes.data.interview.talkingPointsSugeridos.length >= 3);

  const confirmRes = await apiFetch(`/api/coach/interviews/${interviewId}`, {
    method: 'PATCH',
    token: coachToken,
    body: { estado: 'confirmada' }
  });
  assert.equal(confirmRes.status, 200);
  assert.equal(confirmRes.data.interview.estado, 'confirmada');

  const completeRes = await apiFetch(`/api/coach/interviews/${interviewId}`, {
    method: 'PATCH',
    token: coachToken,
    body: {
      estado: 'completada',
      acuerdoSesion: 'Mantener 2 dias fijos + 10 min en casa post-guardia durante diciembre.',
      puntosAbordadosCount: 4
    }
  });
  assert.equal(completeRes.status, 200);
  assert.equal(completeRes.data.interview.estado, 'completada');
  assert.ok(completeRes.data.interview.completadaEn);

  // Reabrir entrevista debe limpiar completadaEn = null obligatoriamente
  const reopenRes = await apiFetch(`/api/coach/interviews/${interviewId}`, {
    method: 'PATCH',
    token: coachToken,
    body: { estado: 'confirmada' }
  });
  assert.equal(reopenRes.status, 200);
  assert.equal(reopenRes.data.interview.estado, 'confirmada');
  assert.equal(reopenRes.data.interview.completadaEn, null);
});

test('6. Cumplimiento Legal AR, Consentimiento Obligatorio, Boton de Arrepentimiento y Derechos ARCO Completo', async () => {
  // 6.1 Documentacion legal publica (B2C, B2B, Terminos, FAQ, leyenda AAIP)
  const docsRes = await apiFetch('/api/legal/documents');
  assert.equal(docsRes.status, 200);
  assert.ok(docsRes.data.documents.privacidadB2C.secciones.length >= 4);
  assert.ok(docsRes.data.documents.privacidadB2B.secciones.length >= 4);
  assert.ok(docsRes.data.documents.terminos.secciones.length >= 4);
  assert.ok(docsRes.data.documents.faqs.length >= 10);
  assert.ok(docsRes.data.documents.leyendaAaip.includes('AGENCIA DE ACCESO'));

  // 6.2 Registro sin consentimientos obligatorios debe fallar con 400
  const rejectedReg = await apiFetch('/api/auth/register', {
    method: 'POST',
    body: {
      nombre: 'Sin Consentimiento',
      email: 'sinconsent@test.app',
      password: 'Password2026!',
      aceptoTerminos: true,
      aceptoDatosSensibles: false
    }
  });
  assert.equal(rejectedReg.status, 400);

  // 6.3 Registro valido guarda consentimiento auditable en PostgreSQL
  const regArco = await apiFetch('/api/auth/register', {
    method: 'POST',
    body: {
      nombre: 'Camila Legal AR',
      email: 'camila.arco@test.app',
      password: 'Password2026!',
      edad: 32,
      profesion: 'Abogada',
      aceptoTerminos: true,
      aceptoDatosSensibles: true,
      aceptoComunicaciones: true
    }
  });
  assert.equal(regArco.status, 201);
  const camilaToken = regArco.data.token;
  const camilaId = regArco.data.user.id;

  const privRes = await apiFetch('/api/legal/my-privacy', { token: camilaToken });
  assert.equal(privRes.status, 200);
  assert.equal(privRes.data.consentimientos.length, 1);
  assert.equal(privRes.data.consentimientos[0].acepto_datos_sensibles, true);
  assert.equal(privRes.data.aceptoComunicaciones, true);

  // 6.4 Boton de Arrepentimiento publico sin login (Res. 424/2020)
  const arrepRes = await apiFetch('/api/legal/arrepentimiento', {
    method: 'POST',
    body: {
      nombre: 'Cliente Invitado',
      email: 'invitado@test.app',
      motivo: 'Solicito revocar suscripcion dentro de los 10 dias corridos.',
      tipo: 'ARREPENTIMIENTO'
    }
  });
  assert.equal(arrepRes.status, 201);
  assert.ok(arrepRes.data.codigoTramite.startsWith('ARREP-'));

  // 6.5 Derecho O (Oposicion a comunicaciones)
  const opoRes = await apiFetch('/api/legal/my-privacy/preferences', {
    method: 'PATCH',
    token: camilaToken,
    body: { aceptoComunicaciones: false }
  });
  assert.equal(opoRes.status, 200);
  assert.equal(opoRes.data.aceptoComunicaciones, false);
  assert.ok(opoRes.data.codigoTramite.startsWith('ARCO-OPO-'));

  // 6.6 Derecho A (Acceso y portabilidad JSON sin password_hash)
  const expRes = await apiFetch('/api/legal/my-data/export', { token: camilaToken });
  assert.equal(expRes.status, 200);
  assert.ok(expRes.data.codigoTramite.startsWith('ARCO-ACC-'));
  assert.equal(expRes.data.datos.usuario.email, 'camila.arco@test.app');
  assert.equal(expRes.data.datos.usuario.password_hash, undefined);
  assert.ok(expRes.data.datos.consentimientosLegales.length >= 2);

  // 6.7 Derecho R (Rectificacion perfil personal + proteccion de cuenta demo)
  const rectRes = await apiFetch('/api/legal/my-data/rectify', {
    method: 'PATCH',
    token: camilaToken,
    body: { nombre: 'Camila Legal Rectificada', profesion: 'Escribana' }
  });
  assert.equal(rectRes.status, 200);
  assert.ok(rectRes.data.codigoTramite.startsWith('ARCO-REC-'));
  assert.equal(rectRes.data.user.nombre, 'Camila Legal Rectificada');
  assert.equal(rectRes.data.user.profesion, 'Escribana');

  const demoMartin = await apiFetch('/api/auth/demo-login', {
    method: 'POST',
    body: { codigoExterno: 'alumno_martin' }
  });
  const demoRectBlocked = await apiFetch('/api/legal/my-data/rectify', {
    method: 'PATCH',
    token: demoMartin.data.token,
    body: { nombre: 'Hack Demo' }
  });
  assert.equal(demoRectBlocked.status, 403);

  const demoDeleteBlocked = await apiFetch('/api/legal/my-account', {
    method: 'DELETE',
    token: demoMartin.data.token,
    body: { confirmacion: 'ELIMINAR MI CUENTA' }
  });
  assert.equal(demoDeleteBlocked.status, 403);

  // 6.8 Derecho C (Cancelacion / Supresion fisica irreversible en cascada + anonimizacion)
  const delRes = await apiFetch('/api/legal/my-account', {
    method: 'DELETE',
    token: camilaToken,
    body: { confirmacion: 'ELIMINAR MI CUENTA' }
  });
  assert.equal(delRes.status, 200);
  assert.equal(delRes.data.eliminado, true);
  assert.ok(delRes.data.codigoTramite.startsWith('ARCO-DEL-'));

  const userAfterDelete = await db.query(`SELECT id FROM usuarios WHERE id = $1`, [camilaId]);
  assert.equal(userAfterDelete.rows.length, 0);

  const consentsAfterDelete = await db.query(`SELECT id FROM consentimientos_legales WHERE usuario_id = $1`, [camilaId]);
  assert.equal(consentsAfterDelete.rows.length, 0);

  const delReceipt = await db.query(
    `SELECT usuario_id, email_contacto, nombre_solicitante, estado FROM solicitudes_arco_arrepentimiento WHERE codigo_tramite = $1`,
    [delRes.data.codigoTramite]
  );
  assert.equal(delReceipt.rows.length, 1);
  assert.equal(delReceipt.rows[0].usuario_id, null);
  assert.equal(delReceipt.rows[0].email_contacto, null);
  assert.equal(delReceipt.rows[0].nombre_solicitante, null);
  assert.equal(delReceipt.rows[0].estado, 'completada');
});

test('7. Modulo Privado ADMIN (Torre de Control), Auditoria de Seguridad y Ciclo de Solicitudes Legales', async () => {
  // 7.1 Provisionar ADMIN en base local y comprobar que nunca aparece en demo-accounts
  const initialAdminPwd = 'AdminSuperSegura2026!';
  await ensureAdminUser(db, {
    email: 'admin@entrenhabitos.app',
    password: initialAdminPwd,
    nombre: 'Admin Principal Test'
  });

  const demosRes = await apiFetch('/api/auth/demo-accounts');
  assert.equal(demosRes.status, 200);
  assert.equal(demosRes.data.accounts.some((a) => a.rol === 'ADMIN'), false);

  // 7.2 Login fallido (401) registra evento LOGIN_FAILED en logs_seguridad_auditoria sin guardar password
  const wrongSecret = 'ClaveErroneaUltraSecreta999';
  const badLogin = await apiFetch('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@entrenhabitos.app', password: wrongSecret }
  });
  assert.equal(badLogin.status, 401);

  // 7.3 ALUMNO y COACH reciben 403 en rutas ADMIN y generan eventos RBAC_FORBIDDEN
  const martinLogin = await apiFetch('/api/auth/demo-login', {
    method: 'POST',
    body: { codigoExterno: 'alumno_martin' }
  });
  const coachLogin = await apiFetch('/api/auth/demo-login', {
    method: 'POST',
    body: { codigoExterno: 'coach_mariano' }
  });

  for (const endpoint of ['/api/admin/telemetry', '/api/admin/security-logs', '/api/admin/legal-audit']) {
    const resStudent = await apiFetch(endpoint, { token: martinLogin.data.token });
    assert.equal(resStudent.status, 403);
    const resCoach = await apiFetch(endpoint, { token: coachLogin.data.token });
    assert.equal(resCoach.status, 403);
  }

  // 7.4 Login real ADMIN (200) y consulta de Telemetria + RLS + Logs + Auditoria Legal
  const adminLogin = await apiFetch('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@entrenhabitos.app', password: initialAdminPwd }
  });
  assert.equal(adminLogin.status, 200);
  assert.equal(adminLogin.data.user.rol, 'ADMIN');
  const adminToken = adminLogin.data.token;

  const telRes = await apiFetch('/api/admin/telemetry', { token: adminToken });
  assert.equal(telRes.status, 200);
  assert.ok(telRes.data.dbLatencyMs >= 0);
  assert.equal(telRes.data.rlsStatus.todasProtegidas, true);
  assert.ok(telRes.data.rlsStatus.totalTablas >= 15);
  assert.ok(telRes.data.usuarios.admins >= 1);
  assert.ok(telRes.data.seguridad24h.fallosAuth401 >= 1);
  assert.ok(telRes.data.seguridad24h.rechazosRbac403 >= 6);

  const logsRes = await apiFetch('/api/admin/security-logs?limit=50', { token: adminToken });
  assert.equal(logsRes.status, 200);
  const codes = logsRes.data.logs.map((l) => l.codigo_evento);
  assert.ok(codes.includes('LOGIN_FAILED'));
  assert.ok(codes.includes('RBAC_FORBIDDEN'));
  assert.ok(codes.includes('ADMIN_LOGIN'));
  assert.equal(
    logsRes.data.logs.some((l) => (l.detalle_sanitizado || '').includes(wrongSecret)),
    false
  );

  // 7.5 Auditoria legal y ciclo completar/reabrir solicitud (limpiando resuelto_en al reabrir)
  const auditRes = await apiFetch('/api/admin/legal-audit', { token: adminToken });
  assert.equal(auditRes.status, 200);
  assert.ok(auditRes.data.solicitudes.length >= 1);
  const sampleReq = auditRes.data.solicitudes[0];

  const completeReq = await apiFetch(`/api/admin/legal-requests/${sampleReq.id}`, {
    method: 'PATCH',
    token: adminToken,
    body: { estado: 'completada', notaAdmin: 'Verificado por Administrador.' }
  });
  assert.equal(completeReq.status, 200);
  assert.equal(completeReq.data.solicitud.estado, 'completada');
  assert.ok(completeReq.data.solicitud.resuelto_en);

  const reopenReq = await apiFetch(`/api/admin/legal-requests/${sampleReq.id}`, {
    method: 'PATCH',
    token: adminToken,
    body: { estado: 'en_revision' }
  });
  assert.equal(reopenReq.status, 200);
  assert.equal(reopenReq.data.solicitud.estado, 'en_revision');
  assert.equal(reopenReq.data.solicitud.resuelto_en, null);

  // 7.6 Rotacion de clave ADMIN y re-login exitoso con la nueva clave
  const rotatedPwd = 'AdminNuevaClaveSegura2026!';
  const pwdRes = await apiFetch('/api/admin/me/password', {
    method: 'PATCH',
    token: adminToken,
    body: { currentPassword: initialAdminPwd, newPassword: rotatedPwd }
  });
  assert.equal(pwdRes.status, 200);
  assert.equal(pwdRes.data.updated, true);

  const reloginRes = await apiFetch('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@entrenhabitos.app', password: rotatedPwd }
  });
  assert.equal(reloginRes.status, 200);
  assert.equal(reloginRes.data.user.rol, 'ADMIN');
});

test('8. Oleada 1: Perfil/Avatar WebP + Preset, Clave/Reset/Verify, WebAuthn, Web Push, Comodin y Admin Ejecutivo', async () => {
  const regEmail = `oleada1_${Date.now()}@entrenhabitos.test`;
  const reg = await apiFetch('/api/auth/register', {
    method: 'POST',
    body: {
      nombre: 'Lucas Oleada',
      email: regEmail,
      password: 'PasswordInicial123!',
      edad: 31,
      profesion: 'Docente',
      aceptoTerminos: true,
      aceptoDatosSensibles: true,
      aceptoComunicaciones: true
    }
  });
  assert.equal(reg.status, 201);
  let studentToken = reg.data.token;
  const studentId = reg.data.user.id;

  const updPreset = await apiFetch('/api/auth/me/profile', {
    method: 'PATCH',
    token: studentToken,
    body: { avatarUrl: 'preset:rosa', temaUi: 'light', profesion: 'Docente EF' }
  });
  assert.equal(updPreset.status, 200);
  assert.equal(updPreset.data.user.avatarUrl, 'preset:rosa');
  assert.equal(updPreset.data.user.temaUi, 'light');

  const updCustomTheme = await apiFetch('/api/auth/me/profile', {
    method: 'PATCH',
    token: studentToken,
    body: { avatarUrl: 'preset:db_av_fit42', temaUi: 'cobalt' }
  });
  assert.equal(updCustomTheme.status, 200);
  assert.equal(updCustomTheme.data.user.avatarUrl, 'preset:db_av_fit42');
  assert.equal(updCustomTheme.data.user.temaUi, 'cobalt');

  const tinyWebp = 'data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA';
  const updWebp = await apiFetch('/api/auth/me/profile', {
    method: 'PATCH',
    token: studentToken,
    body: { avatarUrl: tinyWebp }
  });
  assert.equal(updWebp.status, 200);
  assert.equal(updWebp.data.user.avatarUrl, tinyWebp);

  const chgPwd = await apiFetch('/api/auth/me/password', {
    method: 'PATCH',
    token: studentToken,
    body: { currentPassword: 'PasswordInicial123!', newPassword: 'NuevaClaveSegura2026!' }
  });
  assert.equal(chgPwd.status, 200);
  assert.ok(chgPwd.data.token);
  const oldMe = await apiFetch('/api/auth/me', { token: studentToken });
  assert.equal(oldMe.status, 401);
  studentToken = chgPwd.data.token;

  const logoutOthers = await apiFetch('/api/auth/me/logout-all', {
    method: 'POST',
    token: studentToken,
    body: { keepCurrent: true }
  });
  assert.equal(logoutOthers.status, 200);
  assert.ok(logoutOthers.data.token);
  studentToken = logoutOthers.data.token;

  const forgotOk = await apiFetch('/api/auth/forgot-password', {
    method: 'POST',
    body: { email: regEmail }
  });
  assert.equal(forgotOk.status, 200);
  assert.equal(forgotOk.data.ok, true);
  assert.equal('token' in forgotOk.data, false);

  const rawReset = 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2';
  const cryptoMod = await import('node:crypto');
  const resetHash = cryptoMod.createHash('sha256').update(rawReset).digest('hex');
  await db.query(
    `INSERT INTO tokens_autenticacion (usuario_id, tipo, token_hash, expira_en)
     VALUES ($1, 'RESET_PASSWORD', $2, NOW() + INTERVAL '30 minutes')`,
    [studentId, resetHash]
  );

  const resetRes = await apiFetch('/api/auth/reset-password', {
    method: 'POST',
    body: { token: rawReset, newPassword: 'ClaveRecuperada2026!' }
  });
  assert.equal(resetRes.status, 200);

  const reloginStudent = await apiFetch('/api/auth/login', {
    method: 'POST',
    body: { email: regEmail, password: 'ClaveRecuperada2026!' }
  });
  assert.equal(reloginStudent.status, 200);
  studentToken = reloginStudent.data.token;

  const rawVerify = 'v1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2';
  const verifyHash = cryptoMod.createHash('sha256').update(rawVerify).digest('hex');
  await db.query(
    `INSERT INTO tokens_autenticacion (usuario_id, tipo, token_hash, expira_en)
     VALUES ($1, 'VERIFY_EMAIL', $2, NOW() + INTERVAL '1 day')`,
    [studentId, verifyHash]
  );
  const verRes = await apiFetch('/api/auth/verify-email', {
    method: 'POST',
    body: { token: rawVerify }
  });
  assert.equal(verRes.status, 200);
  assert.equal(verRes.data.user.emailVerificado, true);

  const waCreds = await apiFetch('/api/auth/webauthn/credentials', { token: studentToken });
  assert.equal(waCreds.status, 200);
  assert.deepEqual(waCreds.data.credentials, []);

  const waRegOpts = await apiFetch('/api/auth/webauthn/register/options', {
    method: 'POST',
    token: studentToken,
    body: {}
  });
  assert.equal(waRegOpts.status, 200);
  assert.ok(waRegOpts.data.options?.challenge);

  const waLoginOpts = await apiFetch('/api/auth/webauthn/login/options', {
    method: 'POST',
    body: { email: regEmail }
  });
  assert.equal(waLoginOpts.status, 200);
  assert.ok(waLoginOpts.data.options?.challenge);

  const vapidPub = await apiFetch('/api/push/vapid-public-key');
  assert.equal(vapidPub.status, 200);

  const pushSub = await apiFetch('/api/push/subscribe', {
    method: 'POST',
    token: studentToken,
    body: {
      endpoint: 'https://fcm.googleapis.com/fcm/send/example-endpoint-123456',
      keys: { p256dh: 'BOr7ExamplePublicKeyP256DH123456', auth: 'AuthSecret123' }
    }
  });
  assert.equal(pushSub.status, 201);

  const pushStatus = await apiFetch('/api/push/status', { token: studentToken });
  assert.equal(pushStatus.status, 200);
  assert.equal(pushStatus.data.subscribedCount, 1);

  const pushDel = await apiFetch('/api/push/subscribe', {
    method: 'DELETE',
    token: studentToken,
    body: { endpoint: 'https://fcm.googleapis.com/fcm/send/example-endpoint-123456' }
  });
  assert.equal(pushDel.status, 200);
  assert.equal(pushDel.data.unsubscribed, 1);

  await apiFetch(`/api/students/${studentId}/onboarding`, {
    method: 'POST',
    token: studentToken,
    body: {
      q_historial: 'medio',
      q_motivo_abandono: 'tiempo',
      q_reaccion_fallo: 'culpa',
      q_disponibilidad: '3',
      q_version_minima: 'si'
    }
  });
  const moveWildcard = await apiFetch(`/api/students/${studentId}/plan/move-to-wildcard`, {
    method: 'POST',
    token: studentToken,
    body: { fromOrdenDia: 1 }
  });
  assert.equal(moveWildcard.status, 200);
  assert.equal(moveWildcard.data.moved, true);
  assert.ok(moveWildcard.data.summary.planSemanal.dias.some((d) => d.esDiaComodin));

  const adminLogin = await apiFetch('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@entrenhabitos.app', password: 'AdminNuevaClaveSegura2026!' }
  });
  assert.equal(adminLogin.status, 200);
  const adminToken = adminLogin.data.token;

  const execRes = await apiFetch('/api/admin/executive-report', { token: adminToken });
  assert.equal(execRes.status, 200);
  assert.equal(execRes.data.telemetria.rlsStatus.totalTablas, 19);
  assert.equal(execRes.data.telemetria.rlsStatus.todasProtegidas, true);
  assert.ok(Array.isArray(execRes.data.anomalias));
  assert.ok(Array.isArray(execRes.data.coaches));

  const usersRes = await apiFetch('/api/admin/users', { token: adminToken });
  assert.equal(usersRes.status, 200);
  const coachRow = usersRes.data.users.find((u) => u.rol === 'COACH');
  assert.ok(coachRow);

  const assignCoach = await apiFetch(`/api/admin/users/${studentId}/coach`, {
    method: 'PATCH',
    token: adminToken,
    body: { coachId: coachRow.id }
  });
  assert.equal(assignCoach.status, 200);

  const revokeStudent = await apiFetch(`/api/admin/users/${studentId}/revoke-sessions`, {
    method: 'POST',
    token: adminToken,
    body: {}
  });
  assert.equal(revokeStudent.status, 200);
  const deniedAfterRevoke = await apiFetch('/api/auth/me', { token: studentToken });
  assert.equal(deniedAfterRevoke.status, 401);

  const exportCsv = await fetch(`${baseUrl}/api/admin/export-report?format=csv`, {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(exportCsv.status, 200);
  const csvBody = await exportCsv.text();
  assert.ok(csvBody.startsWith('ref,arquetipo,riesgo'));
  assert.equal(csvBody.includes(regEmail), false);

  const dailyResult = await runDailyAudit(db);
  assert.equal(dailyResult.ok, true);
  assert.ok(dailyResult.summaryText.includes('RLS=19/19'));
});
