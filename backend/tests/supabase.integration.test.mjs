import test from 'node:test';
import assert from 'node:assert/strict';
import { getConfig } from '../src/config/env.js';
import { createPgDb } from '../src/db/pool.js';
import { createApp } from '../src/app.js';

let db;
let server;
let baseUrl;
let tempUserId = null;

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
  const config = getConfig();
  db = createPgDb(config.databaseUrl);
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
  try {
    if (db && tempUserId) {
      await db.query(`DELETE FROM usuarios WHERE id = $1`, [tempUserId]);
      tempUserId = null;
    }
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (db) {
      await db.close();
    }
  }
});

test('1. Salud de Supabase Cloud (motor pg), catalogos y cuentas demo', async () => {
  const health = await apiFetch('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.status, 'ok');
  assert.equal(health.data.dbEngine, 'pg');

  const catalogs = await apiFetch('/api/catalogs');
  assert.equal(catalogs.status, 200);
  assert.equal(catalogs.data.barreras.length, 5);
  assert.equal(catalogs.data.intervenciones.length, 7);

  const demos = await apiFetch('/api/auth/demo-accounts');
  assert.equal(demos.status, 200);
  assert.ok(demos.data.accounts.length >= 5);

  const docs = await apiFetch('/api/legal/documents');
  assert.equal(docs.status, 200);
  assert.ok(docs.data.documents.faqs.length >= 10);
  assert.ok(docs.data.documents.leyendaAaip.includes('Ley Nº 25.326'));
});

test('2. Login Coach real, Dashboard, busqueda Fail-Closed y dossier de Martin Rossi en Supabase', async () => {
  const coachLogin = await apiFetch('/api/auth/login', {
    method: 'POST',
    body: { email: 'coach@entrenhabitos.app', password: 'entrenhabitos123' }
  });
  assert.equal(coachLogin.status, 200);
  assert.equal(coachLogin.data.user.rol, 'COACH');
  const coachToken = coachLogin.data.token;

  const dash = await apiFetch('/api/coach/dashboard', { token: coachToken });
  assert.equal(dash.status, 200);
  assert.ok(dash.data.alumnos.length >= 4);

  const failClosed = await apiFetch('/api/coach/students?q=!!!', { token: coachToken });
  assert.equal(failClosed.status, 200);
  assert.deepEqual(failClosed.data.alumnos, []);

  const searchMartin = await apiFetch('/api/coach/students?q=Martin', { token: coachToken });
  assert.equal(searchMartin.status, 200);
  assert.equal(searchMartin.data.alumnos[0].codigoExterno, 'alumno_martin');

  const dossier = await apiFetch('/api/coach/students/alumno_martin/dossier', { token: coachToken });
  assert.equal(dossier.status, 200);
  assert.equal(dossier.data.alumno.codigoExterno, 'alumno_martin');
  assert.ok(dossier.data.planSemanal.dias.length >= 1);
});

test('3. Viaje E2E completo en Supabase Cloud con alumno temporal aislado', async () => {
  const coachLogin = await apiFetch('/api/auth/login', {
    method: 'POST',
    body: { email: 'coach@entrenhabitos.app', password: 'entrenhabitos123' }
  });
  const coachToken = coachLogin.data.token;

  // 3.1 Registro alumno temporal (valida consentimiento obligatorio + alta real)
  const tempEmail = `e2e_cloud_${Date.now()}@entrenhabitos.test`;
  const rejectedReg = await apiFetch('/api/auth/register', {
    method: 'POST',
    body: {
      nombre: 'Rechazado Sin Consentimiento',
      email: tempEmail,
      password: 'CloudPassword2026!',
      aceptoTerminos: true,
      aceptoDatosSensibles: false
    }
  });
  assert.equal(rejectedReg.status, 400);

  const regRes = await apiFetch('/api/auth/register', {
    method: 'POST',
    body: {
      nombre: 'Temporal Cloud E2E',
      email: tempEmail,
      password: 'CloudPassword2026!',
      edad: 31,
      profesion: 'Tester Cloud',
      aceptoTerminos: true,
      aceptoDatosSensibles: true
    }
  });
  assert.equal(regRes.status, 201);
  tempUserId = regRes.data.user.id;
  const studentToken = regRes.data.token;

  const privRes = await apiFetch('/api/legal/my-privacy', { token: studentToken });
  assert.equal(privRes.status, 200);
  assert.equal(privRes.data.consentimientos.length, 1);
  assert.equal(privRes.data.consentimientos[0].acepto_datos_sensibles, true);

  // 3.2 Onboarding + Plan Dual con anclaje horario
  const onbRes = await apiFetch(`/api/students/${tempUserId}/onboarding`, {
    method: 'POST',
    token: studentToken,
    body: {
      q_historial: 'principiante',
      q_motivo_abandono: 'energia',
      q_reaccion_fallo: 'agotado',
      q_disponibilidad: '3_dias',
      q_version_minima: 'si_clave'
    }
  });
  assert.equal(onbRes.status, 200);
  assert.equal(onbRes.data.summary.perfil.onboardingCompletado, true);
  assert.equal(onbRes.data.summary.planSemanal.dias.length, 3);
  assert.equal(onbRes.data.summary.planSemanal.dias[2].esDiaComodin, true);

  // 3.3 Edicion de anclaje horario y gatillo cotidiano
  const currentPlan = onbRes.data.summary.planSemanal;
  const updatedDays = currentPlan.dias.map((d, idx) =>
    idx === 0
      ? { ...d, bloqueHorario: '07:45 hs', gatilloCotidiano: 'Inmediatamente despues de desayunar' }
      : d
  );
  const putPlan = await apiFetch(`/api/students/${tempUserId}/plan`, {
    method: 'PUT',
    token: studentToken,
    body: { frecuenciaObjetivo: currentPlan.frecuenciaObjetivo, dias: updatedDays }
  });
  assert.equal(putPlan.status, 200);
  assert.equal(putPlan.data.planSemanal.dias[0].bloqueHorario, '07:45 hs');

  // 3.4 Check-in missed B2_ENERGY -> dispara INT_02
  const chkRes = await apiFetch(`/api/students/${tempUserId}/checkins`, {
    method: 'POST',
    token: studentToken,
    body: {
      estado: 'missed',
      barreraId: 'B2_ENERGY',
      energia: 1,
      dificultad: 5,
      fecha: '2026-11-28'
    }
  });
  assert.equal(chkRes.status, 201);
  assert.equal(chkRes.data.recommendation.intervention.id, 'INT_02');
  const appliedId = chkRes.data.appliedInterventionId;

  // 3.5 Feedback positivo calibra peso a 0.65 en pesos_intervenciones_usuario
  const fbRes = await apiFetch(`/api/students/${tempUserId}/interventions/${appliedId}/feedback`, {
    method: 'POST',
    token: studentToken,
    body: { feedback: 'si' }
  });
  assert.equal(fbRes.status, 200);
  assert.equal(fbRes.data.pesoEfectividad, 0.65);

  // 3.6 Coach receta SEMANA_DESCARGA y alumno marca leida (UTC)
  const prescRes = await apiFetch(`/api/coach/students/${tempUserId}/prescriptions`, {
    method: 'POST',
    token: coachToken,
    body: { tipo: 'SEMANA_DESCARGA' }
  });
  assert.equal(prescRes.status, 201);
  assert.equal(prescRes.data.dossier.planSemanal.preferirMinima, true);
  const prescriptionId = prescRes.data.prescription.id;

  const readRes = await apiFetch(`/api/students/${tempUserId}/prescriptions/${prescriptionId}/read`, {
    method: 'PATCH',
    token: studentToken
  });
  assert.equal(readRes.status, 200);
  assert.equal(readRes.data.leidaPorAlumno, true);
  assert.ok(readRes.data.leidaEn);

  // 3.7 Entrevista 1-a-1: agendar -> confirmar -> completar -> reabrir (completadaEn === null)
  const ivRes = await apiFetch(`/api/students/${tempUserId}/interviews`, {
    method: 'POST',
    token: studentToken,
    body: { fecha: '2026-12-05', hora: '18:00', notas: 'Prueba cloud E2E' }
  });
  assert.equal(ivRes.status, 201);
  const interviewId = ivRes.data.interview.id;

  const confRes = await apiFetch(`/api/coach/interviews/${interviewId}`, {
    method: 'PATCH',
    token: coachToken,
    body: { estado: 'confirmada' }
  });
  assert.equal(confRes.status, 200);
  assert.equal(confRes.data.interview.estado, 'confirmada');

  const compRes = await apiFetch(`/api/coach/interviews/${interviewId}`, {
    method: 'PATCH',
    token: coachToken,
    body: {
      estado: 'completada',
      acuerdoSesion: 'Micro-meta matutina de 10 minutos',
      puntosAbordadosCount: 3
    }
  });
  assert.equal(compRes.status, 200);
  assert.equal(compRes.data.interview.estado, 'completada');
  assert.ok(compRes.data.interview.completadaEn);

  const reopenRes = await apiFetch(`/api/coach/interviews/${interviewId}`, {
    method: 'PATCH',
    token: coachToken,
    body: { estado: 'confirmada' }
  });
  assert.equal(reopenRes.status, 200);
  assert.equal(reopenRes.data.interview.estado, 'confirmada');
  assert.equal(reopenRes.data.interview.completadaEn, null);
});

test('4. Cleanup en cascada deja la base Supabase limpia y verifica aislamiento ADMIN', async () => {
  assert.ok(tempUserId, 'Debe existir usuario temporal previo');
  await db.query(`DELETE FROM usuarios WHERE id = $1`, [tempUserId]);
  tempUserId = null;

  const { rows } = await db.query(
    `SELECT
       COUNT(*) FILTER (WHERE rol != 'ADMIN')::int AS no_admin,
       COUNT(*) FILTER (WHERE es_demo = TRUE)::int AS demos,
       COUNT(*) FILTER (WHERE rol = 'ADMIN')::int AS admins
     FROM usuarios`
  );
  assert.equal(rows[0].no_admin, 5);
  assert.equal(rows[0].demos, 5);
  assert.ok(rows[0].admins >= 1);

  const coachLogin = await apiFetch('/api/auth/login', {
    method: 'POST',
    body: { email: 'coach@entrenhabitos.app', password: 'entrenhabitos123' }
  });
  const forbiddenAdmin = await apiFetch('/api/admin/telemetry', { token: coachLogin.data.token });
  assert.equal(forbiddenAdmin.status, 403);

  const cfg = getConfig();
  if (cfg.adminPassword) {
    const adminLogin = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: { email: cfg.adminEmail, password: cfg.adminPassword }
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.data.user.rol, 'ADMIN');

    const tel = await apiFetch('/api/admin/telemetry', { token: adminLogin.data.token });
    assert.equal(tel.status, 200);
    assert.equal(tel.data.rlsStatus.todasProtegidas, true);
    assert.ok(tel.data.rlsStatus.totalTablas >= 19);

    const logs = await apiFetch('/api/admin/security-logs?limit=10', { token: adminLogin.data.token });
    assert.equal(logs.status, 200);
    assert.ok(Array.isArray(logs.data.logs));
  }
});
