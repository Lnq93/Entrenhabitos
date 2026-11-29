import { RulesEngine } from '../../../js/rules_engine.js';
import { AppError } from '../utils/errors.js';
import {
  buildRuleEngineProfileShape,
  getStudentSummary,
  resolveStudent,
  saveWeeklyPlanTx
} from './studentService.js';

const RISK_PRIORITY = { rojo: 0, amarillo: 1, verde: 2 };

function mapCohortStudentRow(row) {
  return {
    id: row.id,
    codigoExterno: row.codigo_externo,
    nombre: row.nombre,
    email: row.email,
    edad: row.edad,
    profesion: row.profesion,
    avatar: row.avatar,
    avatarUrl: row.avatar_url || null,
    temaUi: row.tema_ui || 'dark',
    esDemo: Boolean(row.es_demo),
    arquetipoKey: row.arquetipo_key,
    arquetipo: row.arquetipo_nombre,
    alertaRiesgo: row.alerta_riesgo || 'verde',
    scoreAdherencia: Number(row.score_adherencia ?? 0),
    tasaSalvatajeMinima: Number(row.tasa_salvataje_minima ?? 0),
    mttrDias: Number(row.mttr_dias ?? 0),
    rachaActualSemanas: Number(row.racha_actual_semanas ?? 0),
    frecuenciaObjetivo: Number(row.frecuencia_objetivo_sem ?? 3),
    onboardingCompletado: Boolean(row.onboarding_completado),
    barreraPredominanteId: row.barrera_predominante_id,
    barreraPredominanteNombre: row.barrera_nombre || null,
    totalCheckins: Number(row.total_checkins ?? 0),
    ultimaActividad: row.ultima_actividad
  };
}

function sortCohortByUrgency(alumnos) {
  return [...alumnos].sort((a, b) => {
    const pa = RISK_PRIORITY[a.alertaRiesgo] ?? 3;
    const pb = RISK_PRIORITY[b.alertaRiesgo] ?? 3;
    if (pa !== pb) return pa - pb;
    return a.scoreAdherencia - b.scoreAdherencia;
  });
}

const COHORT_BASE_SELECT = `
  SELECT u.id, u.codigo_externo, u.nombre, u.email, u.edad, u.profesion, u.avatar, u.avatar_url, u.tema_ui, u.es_demo,
         p.arquetipo_key, p.arquetipo_nombre, p.alerta_riesgo, p.score_adherencia,
         p.tasa_salvataje_minima, p.mttr_dias, p.racha_actual_semanas,
         p.frecuencia_objetivo_sem, p.onboarding_completado, p.barrera_predominante_id,
         b.nombre AS barrera_nombre,
         COUNT(c.id) AS total_checkins,
         MAX(c.fecha) AS ultima_actividad
  FROM usuarios u
  LEFT JOIN perfiles_adherencia p ON p.usuario_id = u.id
  LEFT JOIN catalogo_barreras b ON b.id = p.barrera_predominante_id
  LEFT JOIN checkins_adherencia c ON c.usuario_id = u.id
  WHERE u.rol = 'ALUMNO' AND u.activo = TRUE
`;

function appendCohortClause(coachId, actorRole, params) {
  if (actorRole === 'ADMIN') {
    return '';
  }
  params.push(coachId);
  return ` AND u.coach_asignado_id = $${params.length}`;
}

export async function getDashboard(db, coachId, actorRole = 'COACH') {
  const studentsParams = [];
  const cohortClause = appendCohortClause(coachId, actorRole, studentsParams);
  const interviewParams = [];
  const interviewCohortClause = appendCohortClause(coachId, actorRole, interviewParams);

  const [studentsRes, interviewsRes] = await Promise.all([
    db.query(
      `${COHORT_BASE_SELECT}
       ${cohortClause}
       GROUP BY u.id, p.id, b.nombre`,
      studentsParams
    ),
    db.query(
      `SELECT COUNT(*)::int AS pendientes
       FROM entrevistas_1a1 e
       JOIN usuarios u ON u.id = e.alumno_id
       WHERE u.rol = 'ALUMNO' AND u.activo = TRUE
         ${interviewCohortClause}
         AND e.estado IN ('pendiente', 'confirmada')`,
      interviewParams
    )
  ]);

  const alumnos = sortCohortByUrgency(studentsRes.rows.map(mapCohortStudentRow));
  const totalAlumnos = alumnos.length;
  const enRiesgoRojo = alumnos.filter((a) => a.alertaRiesgo === 'rojo').length;
  const enAtencionAmarillo = alumnos.filter((a) => a.alertaRiesgo === 'amarillo').length;
  const optimosVerde = alumnos.filter((a) => a.alertaRiesgo === 'verde').length;

  const activeStudents = alumnos.filter((a) => a.totalCheckins > 0);
  const adherenciaPromedio =
    activeStudents.length > 0
      ? Number(
          (activeStudents.reduce((acc, a) => acc + a.scoreAdherencia, 0) / activeStudents.length).toFixed(1)
        )
      : 0;
  const tasaSalvatajePromedio =
    activeStudents.length > 0
      ? Number(
          (activeStudents.reduce((acc, a) => acc + a.tasaSalvatajeMinima, 0) / activeStudents.length).toFixed(1)
        )
      : 0;

  return {
    kpis: {
      totalAlumnos,
      enRiesgoRojo,
      enAtencionAmarillo,
      optimosVerde,
      adherenciaPromedio,
      tasaSalvatajePromedio,
      entrevistasPendientes: interviewsRes.rows[0]?.pendientes ?? 0
    },
    alumnos
  };
}

/**
 * Busqueda Fail-Closed de alumnos (Regla anti-filtros abiertos).
 * Si el cliente envia q con texto no vacio y al sanitizar caracteres queda "", retorna [] inmediatamente.
 */
export async function searchStudents(db, coachId, { q, risk } = {}, actorRole = 'COACH') {
  let cleanQ = null;
  if (q !== undefined && q !== null && String(q).trim().length > 0) {
    cleanQ = String(q)
      .replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑüÜ\s]/g, '')
      .trim();
    if (cleanQ.length === 0) {
      return [];
    }
  }

  let cleanRisk = null;
  if (risk !== undefined && risk !== null && String(risk).trim().length > 0) {
    const r = String(risk).trim().toLowerCase();
    if (!['verde', 'amarillo', 'rojo'].includes(r)) {
      return [];
    }
    cleanRisk = r;
  }

  const params = [];
  let whereExtra = appendCohortClause(coachId, actorRole, params);
  if (cleanQ) {
    params.push(`%${cleanQ}%`);
    whereExtra += ` AND (u.nombre ILIKE $${params.length} OR u.email ILIKE $${params.length} OR COALESCE(u.profesion, '') ILIKE $${params.length} OR COALESCE(p.arquetipo_nombre, '') ILIKE $${params.length})`;
  }
  if (cleanRisk) {
    params.push(cleanRisk);
    whereExtra += ` AND p.alerta_riesgo = $${params.length}`;
  }

  const { rows } = await db.query(
    `${COHORT_BASE_SELECT}
     ${whereExtra}
     GROUP BY u.id, p.id, b.nombre`,
    params
  );

  return sortCohortByUrgency(rows.map(mapCohortStudentRow));
}

async function assertStudentBelongsToCoach(db, coachId, studentIdOrCode, actorRole = 'COACH') {
  const student = await resolveStudent(db, studentIdOrCode);
  if (
    actorRole !== 'ADMIN' &&
    (student.coach_asignado_id === null || Number(student.coach_asignado_id) !== Number(coachId))
  ) {
    throw new AppError(403, 'FORBIDDEN', 'El alumno no pertenece a tu cohorte');
  }
  return student;
}

export async function getStudentDossier(db, coachId, studentIdOrCode, actorRole = 'COACH') {
  const student = await assertStudentBelongsToCoach(db, coachId, studentIdOrCode, actorRole);
  const summary = await getStudentSummary(db, student.id);

  const shape = buildRuleEngineProfileShape(
    student,
    {
      arquetipo_nombre: summary.perfil?.arquetipo,
      hipotesis_activa: summary.perfil?.hipotesis,
      racha_actual_semanas: summary.metricas.rachaActualSemanas
    },
    summary.historialCheckins.map((c) => ({
      codigo_externo: c.codigoExterno || String(c.id),
      fecha: c.fecha,
      estado: c.estado,
      barrera_id: c.barreraId,
      dificultad: c.dificultad,
      energia: c.energia,
      tiempo_real_min: c.tiempoRealMin,
      tiempo_registro_seg: c.tiempoRegistroSeg,
      intervencion_id: c.intervencionAplicada?.intervencionId || null,
      feedback_alumno: c.intervencionAplicada?.feedbackAlumno || null
    }))
  );

  const talkingPoints = RulesEngine.generateInterviewTalkingPoints(shape);

  return {
    ...summary,
    talkingPoints
  };
}

export async function applyPrescription(db, coachId, studentIdOrCode, payload, actorRole = 'COACH') {
  const student = await assertStudentBelongsToCoach(db, coachId, studentIdOrCode, actorRole);
  const { tipo, mensaje, frecuenciaObjetivo = 2, payload: extraPayload = {} } = payload;

  const created = await db.transaction(async (tx) => {
    let titulo = '💬 Mensaje Directo de tu Coach 1-a-1';
    let finalMessage = mensaje;
    let fijada = false;
    let vigenteHasta = null;
    const storedPayload = { ...extraPayload };

    if (tipo === 'SEMANA_DESCARGA') {
      titulo = '🛡️ Semana de Descarga Activada por tu Coach';
      finalMessage =
        finalMessage ||
        'Tu Coach activo el Modo Version Minima (15-20 min) como meta principal de los proximos 7 dias para proteger tu continuidad sin sobrecarga.';
      const sevenDays = new Date(Date.now() + 7 * 86400000).toISOString();
      vigenteHasta = sevenDays;

      const planUpdate = await tx.query(
        `UPDATE planes_semanales
         SET preferir_minima = TRUE,
             descarga_hasta = $1::timestamptz,
             actualizado_en = NOW()
         WHERE usuario_id = $2 AND vigente = TRUE
         RETURNING id`,
        [sevenDays, student.id]
      );
      if (planUpdate.rows[0]) {
        await tx.query(
          `UPDATE sesiones_plan_dual SET preferir_minima = TRUE WHERE plan_id = $1`,
          [planUpdate.rows[0].id]
        );
      }
      storedPayload.descargaHasta = sevenDays;
    } else if (tipo === 'CALIBRAR_FRECUENCIA') {
      const targetFreq = Number(frecuenciaObjetivo) || 2;
      titulo = `🎯 Plan Recalibrado a ${targetFreq} Dias Blindados por tu Coach`;
      finalMessage =
        finalMessage ||
        `Tu Coach recalibro tu plan semanal a ${targetFreq} sesiones clave para garantizar un piso sostenible del 100%.`;

      const defaultPlan = RulesEngine.buildDefaultPlan(targetFreq);
      await saveWeeklyPlanTx(tx, student.id, {
        frecuenciaObjetivo: targetFreq,
        dias: defaultPlan.dias
      });

      await tx.query(
        `UPDATE perfiles_adherencia
         SET frecuencia_objetivo_sem = $1, actualizado_en = NOW()
         WHERE usuario_id = $2`,
        [targetFreq, student.id]
      );
      storedPayload.frecuenciaObjetivo = targetFreq;
    } else if (tipo === 'ACUERDO_1A1') {
      titulo = '🤝 Acuerdo Quincenal Fijado con tu Coach';
      finalMessage = finalMessage || 'Compromiso pactado en tu sesion 1-a-1 para las proximas dos semanas.';
      fijada = true;
    } else {
      finalMessage =
        finalMessage ||
        `¡Hola ${student.nombre.split(' ')[0]}! Vi que esta semana estuvo intensa. Hoy con 15 minutos en Version Minima salvamos tu racha al 100%. Cero culpa.`;
    }

    const res = await tx.query(
      `INSERT INTO prescripciones_coach (
         codigo_externo, alumno_id, coach_id, tipo, titulo, mensaje, payload_json, activa, fijada, vigente_hasta
       ) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, TRUE, $8, $9::timestamptz)
       RETURNING *`,
      [
        `presc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        student.id,
        coachId,
        tipo,
        titulo,
        finalMessage,
        JSON.stringify(storedPayload),
        fijada,
        vigenteHasta
      ]
    );
    return res.rows[0];
  });

  const dossier = await getStudentDossier(db, coachId, student.id, actorRole);
  return {
    prescription: {
      id: created.id,
      codigoExterno: created.codigo_externo,
      tipo: created.tipo,
      titulo: created.titulo,
      mensaje: created.mensaje,
      payload: created.payload_json,
      fijada: Boolean(created.fijada),
      vigenteHasta: created.vigente_hasta,
      creadoEn: created.creado_en
    },
    dossier
  };
}

export async function listInterviews(db, coachId, actorRole = 'COACH') {
  const params = [];
  const cohortClause = appendCohortClause(coachId, actorRole, params);
  const { rows } = await db.query(
    `SELECT e.*, u.codigo_externo AS alumno_codigo, u.nombre AS alumno_nombre,
            u.avatar AS alumno_avatar, u.avatar_url AS alumno_avatar_url, p.arquetipo_nombre, p.alerta_riesgo
     FROM entrevistas_1a1 e
     JOIN usuarios u ON u.id = e.alumno_id
     LEFT JOIN perfiles_adherencia p ON p.usuario_id = u.id
     WHERE u.rol = 'ALUMNO' AND u.activo = TRUE
       ${cohortClause}
     ORDER BY CASE e.estado WHEN 'pendiente' THEN 0 WHEN 'confirmada' THEN 1 WHEN 'completada' THEN 2 ELSE 3 END,
              e.fecha DESC, e.id DESC`,
    params
  );

  return rows.map((e) => ({
    id: e.id,
    codigoExterno: e.codigo_externo,
    alumnoId: e.alumno_id,
    alumnoCodigo: e.alumno_codigo,
    alumnoNombre: e.alumno_nombre,
    alumnoAvatar: e.alumno_avatar,
    alumnoAvatarUrl: e.alumno_avatar_url || null,
    alumnoArquetipo: e.arquetipo_nombre,
    alumnoAlertaRiesgo: e.alerta_riesgo,
    fecha: e.fecha instanceof Date ? e.fecha.toISOString().split('T')[0] : String(e.fecha).split('T')[0],
    hora: e.hora,
    estado: e.estado,
    notasAlumno: e.notas_alumno,
    acuerdoSesion: e.acuerdo_sesion,
    puntosAbordadosCount: e.puntos_abordados_count,
    resumenTelemetrico: e.resumen_telemetrico_json,
    talkingPointsSugeridos: e.talking_points_sugeridos_json,
    completadaEn: e.completada_en,
    creadoEn: e.creado_en,
    actualizadoEn: e.actualizado_en
  }));
}

export async function updateInterview(db, coachId, interviewIdOrCode, payload, actorRole = 'COACH') {
  const raw = String(interviewIdOrCode || '').trim();
  const isNumeric = /^\d+$/.test(raw);

  const existingRes = isNumeric
    ? await db.query(
        `SELECT e.*, u.coach_asignado_id
         FROM entrevistas_1a1 e
         JOIN usuarios u ON u.id = e.alumno_id
         WHERE e.id = $1`,
        [Number(raw)]
      )
    : await db.query(
        `SELECT e.*, u.coach_asignado_id
         FROM entrevistas_1a1 e
         JOIN usuarios u ON u.id = e.alumno_id
         WHERE e.codigo_externo = $1`,
        [raw]
      );

  const current = existingRes.rows[0];
  if (!current) {
    throw new AppError(404, 'INTERVIEW_NOT_FOUND', `Entrevista "${raw}" no encontrada`);
  }
  if (
    actorRole !== 'ADMIN' &&
    (current.coach_asignado_id === null || Number(current.coach_asignado_id) !== Number(coachId))
  ) {
    throw new AppError(403, 'FORBIDDEN', 'Esta entrevista no pertenece a tu cohorte');
  }

  const nextEstado = payload.estado || current.estado;
  const nextFecha = payload.fecha || (current.fecha instanceof Date ? current.fecha.toISOString().split('T')[0] : String(current.fecha).split('T')[0]);
  const nextHora = payload.hora || current.hora;
  const nextAcuerdo = payload.acuerdoSesion !== undefined ? payload.acuerdoSesion : current.acuerdo_sesion;
  const nextPuntos =
    payload.puntosAbordadosCount !== undefined ? Number(payload.puntosAbordadosCount) : current.puntos_abordados_count;

  // Invariante de reapertura: si se pasa a pendiente o confirmada, limpiar completada_en obligatoriamente
  const nextCompletadaEn =
    nextEstado === 'completada' ? current.completada_en || new Date().toISOString() : null;

  const updatedRow = await db.transaction(async (tx) => {
    const upd = await tx.query(
      `UPDATE entrevistas_1a1
       SET estado = $1,
           fecha = $2::date,
           hora = $3,
           acuerdo_sesion = $4,
           puntos_abordados_count = $5,
           completada_en = $6::timestamptz,
           actualizado_en = NOW()
       WHERE id = $7
       RETURNING *`,
      [
        nextEstado,
        nextFecha,
        nextHora,
        nextAcuerdo,
        nextPuntos,
        nextCompletadaEn,
        current.id
      ]
    );
    const updated = upd.rows[0];

    if (nextEstado === 'confirmada' && current.estado === 'pendiente') {
      await tx.query(
        `INSERT INTO prescripciones_coach (
           codigo_externo, alumno_id, coach_id, tipo, titulo, mensaje, payload_json, activa, fijada
         ) VALUES ($1, $2, $3, 'TURNO_CONFIRMADO', '📅 Turno 1-a-1 Confirmado por tu Coach', $4, $5::jsonb, TRUE, FALSE)`,
        [
          `presc_turno_${current.id}_${Date.now()}`,
          current.alumno_id,
          coachId,
          `Tu sesion 1-a-1 del ${nextFecha} a las ${nextHora} hs fue confirmada con tu ficha conductual lista.`,
          JSON.stringify({ entrevistaId: current.id, fecha: nextFecha, hora: nextHora })
        ]
      );
    }

    if (nextEstado === 'completada' && nextAcuerdo && String(nextAcuerdo).trim().length > 0) {
      await tx.query(
        `INSERT INTO prescripciones_coach (
           codigo_externo, alumno_id, coach_id, tipo, titulo, mensaje, payload_json, activa, fijada
         ) VALUES ($1, $2, $3, 'ACUERDO_1A1', '🤝 Acuerdo Quincenal Fijado con tu Coach', $4, $5::jsonb, TRUE, TRUE)`,
        [
          `presc_acuerdo_${current.id}_${Date.now()}`,
          current.alumno_id,
          coachId,
          String(nextAcuerdo).trim(),
          JSON.stringify({ entrevistaId: current.id, puntosAbordadosCount: nextPuntos })
        ]
      );
    }

    return updated;
  });

  return {
    id: updatedRow.id,
    codigoExterno: updatedRow.codigo_externo,
    alumnoId: updatedRow.alumno_id,
    coachId: updatedRow.coach_id,
    fecha: updatedRow.fecha instanceof Date ? updatedRow.fecha.toISOString().split('T')[0] : String(updatedRow.fecha).split('T')[0],
    hora: updatedRow.hora,
    estado: updatedRow.estado,
    notasAlumno: updatedRow.notas_alumno,
    acuerdoSesion: updatedRow.acuerdo_sesion,
    puntosAbordadosCount: updatedRow.puntos_abordados_count,
    completadaEn: updatedRow.completada_en,
    actualizadoEn: updatedRow.actualizado_en
  };
}
