import { RulesEngine } from '../../../js/rules_engine.js';
import { BARRIERS_CATALOG, INTERVENTIONS_CATALOG } from '../../../js/demo_data.js';
import { AppError } from '../utils/errors.js';

const DEFAULT_ANCHORS = {
  lunes: { bloqueHorario: '19:00 hs', gatilloCotidiano: 'Inmediatamente al finalizar la jornada laboral' },
  martes: { bloqueHorario: '19:00 hs', gatilloCotidiano: 'Despues de terminar tus obligaciones de la tarde' },
  miercoles: { bloqueHorario: '19:00 hs', gatilloCotidiano: 'Inmediatamente al finalizar la jornada laboral' },
  jueves: { bloqueHorario: '19:00 hs', gatilloCotidiano: 'Despues de terminar tus obligaciones de la tarde' },
  viernes: { bloqueHorario: '18:30 hs', gatilloCotidiano: 'Al salir antes de arrancar el fin de semana' },
  sabado: { bloqueHorario: '10:30 hs', gatilloCotidiano: 'Despues del desayuno tranquilo (Dia Comodin)' },
  domingo: { bloqueHorario: '11:00 hs', gatilloCotidiano: 'Bloque matutino de recuperacion activa (Dia Comodin)' }
};

function normalizeDayKey(dia = '') {
  return String(dia)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function enrichPlanDaysWithAnchors(dias = []) {
  const count = dias.length;
  return dias.map((d, idx) => {
    const key = normalizeDayKey(d.dia || d.diaSemana);
    const defaults = DEFAULT_ANCHORS[key] || {
      bloqueHorario: '19:00 hs',
      gatilloCotidiano: 'Despues de tu bloque principal del dia'
    };
    const isLastFlexible = count >= 3 && idx === count - 1;
    return {
      ordenDia: idx + 1,
      dia: d.dia || d.diaSemana,
      nombreSesion: d.nombreSesion || `Sesion ${idx + 1}`,
      bloqueHorario: d.bloqueHorario ?? defaults.bloqueHorario,
      gatilloCotidiano: d.gatilloCotidiano ?? defaults.gatilloCotidiano,
      esDiaComodin: d.esDiaComodin !== undefined ? Boolean(d.esDiaComodin) : isLastFlexible,
      preferirMinima: Boolean(d.preferirMinima),
      ideal: {
        titulo: d.ideal?.titulo || `${d.nombreSesion || 'Sesion'} Ideal`,
        duracionMin: Number(d.ideal?.duracionMin ?? 50),
        ejercicios: Array.isArray(d.ideal?.ejercicios) ? d.ideal.ejercicios : []
      },
      minima: {
        titulo: d.minima?.titulo || `${d.nombreSesion || 'Sesion'} Express (Dia Dificil)`,
        duracionMin: Number(d.minima?.duracionMin ?? 15),
        ejercicios: Array.isArray(d.minima?.ejercicios) ? d.minima.ejercicios : []
      }
    };
  });
}

export async function resolveStudent(db, studentIdOrCode) {
  const raw = String(studentIdOrCode || '').trim();
  if (!raw) {
    throw new AppError(400, 'INVALID_STUDENT_ID', 'Identificador de alumno requerido');
  }
  const isNumeric = /^\d+$/.test(raw);
  const { rows } = isNumeric
    ? await db.query(
        `SELECT * FROM usuarios WHERE id = $1 AND rol = 'ALUMNO' AND activo = TRUE`,
        [Number(raw)]
      )
    : await db.query(
        `SELECT * FROM usuarios WHERE codigo_externo = $1 AND rol = 'ALUMNO' AND activo = TRUE`,
        [raw]
      );
  if (!rows[0]) {
    throw new AppError(404, 'STUDENT_NOT_FOUND', `Alumno "${raw}" no encontrado`);
  }
  return rows[0];
}

export function buildRuleEngineProfileShape(userRow, profileRow, checkinRows) {
  return {
    id: userRow.codigo_externo || String(userRow.id),
    nombre: userRow.nombre,
    arquetipo: profileRow?.arquetipo_nombre || 'Evaluacion Pendiente',
    hipotesis: profileRow?.hipotesis_activa || '',
    rachaActualSemanas: profileRow?.racha_actual_semanas || 0,
    historialCheckins: checkinRows
      .filter((c) => c.estado !== 'descanso_protegido')
      .map((c) => ({
        id: c.codigo_externo || String(c.id),
        fecha: c.fecha instanceof Date ? c.fecha.toISOString().split('T')[0] : String(c.fecha).split('T')[0],
        estado: c.estado,
        barrera: c.barrera_id,
        dificultad: c.dificultad,
        energia: c.energia,
        tiempoRealMin: c.tiempo_real_min,
        tiempoRegistroSeg: c.tiempo_registro_seg,
        intervencion: c.intervencion_id || null,
        feedbackIntervencion: c.feedback_alumno || null
      }))
  };
}

export async function recalculateAndPersistMetrics(tx, studentId) {
  const userRes = await tx.query(`SELECT * FROM usuarios WHERE id = $1`, [studentId]);
  const profRes = await tx.query(`SELECT * FROM perfiles_adherencia WHERE usuario_id = $1`, [studentId]);
  const chkRes = await tx.query(
    `SELECT c.*, ia.intervencion_id, ia.feedback_alumno
     FROM checkins_adherencia c
     LEFT JOIN intervenciones_aplicadas ia ON ia.checkin_id = c.id
     WHERE c.usuario_id = $1
     ORDER BY c.fecha ASC, c.id ASC`,
    [studentId]
  );

  const shape = buildRuleEngineProfileShape(userRes.rows[0], profRes.rows[0], chkRes.rows);
  const metrics = RulesEngine.calculateMetrics(shape);
  const protectedRestCount = chkRes.rows.filter((c) => c.estado === 'descanso_protegido').length;
  const topBarrier = metrics.barrerasFrecuentes?.[0]?.id || profRes.rows[0]?.barrera_predominante_id || null;

  await tx.query(
    `UPDATE perfiles_adherencia
     SET alerta_riesgo = $1,
         score_adherencia = $2,
         tasa_salvataje_minima = $3,
         mttr_dias = $4,
         racha_actual_semanas = $5,
         barrera_predominante_id = COALESCE($6, barrera_predominante_id),
         actualizado_en = NOW()
     WHERE usuario_id = $7`,
    [
      metrics.alertaRiesgo,
      metrics.tasaAdherencia,
      metrics.tasaSalvatajeMinima,
      metrics.mttrDias,
      metrics.rachaActualSemanas,
      topBarrier,
      studentId
    ]
  );

  return {
    ...metrics,
    descansosProtegidosCount: protectedRestCount
  };
}

export async function saveWeeklyPlanTx(tx, studentId, { frecuenciaObjetivo, preferirMinima = false, dias }) {
  await tx.query(
    `UPDATE planes_semanales SET vigente = FALSE, actualizado_en = NOW() WHERE usuario_id = $1 AND vigente = TRUE`,
    [studentId]
  );

  const normalizedDays = enrichPlanDaysWithAnchors(dias);
  const planRes = await tx.query(
    `INSERT INTO planes_semanales (usuario_id, frecuencia_objetivo, preferir_minima, vigente)
     VALUES ($1, $2, $3, TRUE)
     RETURNING *`,
    [studentId, frecuenciaObjetivo, Boolean(preferirMinima)]
  );
  const plan = planRes.rows[0];

  const insertedDays = [];
  for (const d of normalizedDays) {
    const dayRes = await tx.query(
      `INSERT INTO sesiones_plan_dual (
         plan_id, orden_dia, dia_semana, nombre_sesion, bloque_horario, gatillo_cotidiano,
         es_dia_comodin, ideal_titulo, ideal_duracion_min, ideal_ejercicios_json,
         minima_titulo, minima_duracion_min, minima_ejercicios_json, preferir_minima
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11, $12, $13::jsonb, $14)
       RETURNING *`,
      [
        plan.id,
        d.ordenDia,
        d.dia,
        d.nombreSesion,
        d.bloqueHorario,
        d.gatilloCotidiano,
        d.esDiaComodin,
        d.ideal.titulo,
        d.ideal.duracionMin,
        JSON.stringify(d.ideal.ejercicios),
        d.minima.titulo,
        d.minima.duracionMin,
        JSON.stringify(d.minima.ejercicios),
        Boolean(d.preferirMinima || preferirMinima)
      ]
    );
    insertedDays.push(dayRes.rows[0]);
  }

  return { plan, dias: insertedDays };
}

function formatPlanResponse(planRow, dayRows) {
  if (!planRow) return null;
  return {
    id: planRow.id,
    frecuenciaObjetivo: planRow.frecuencia_objetivo,
    preferirMinima: Boolean(planRow.preferir_minima),
    descargaHasta: planRow.descarga_hasta,
    creadoEn: planRow.creado_en,
    actualizadoEn: planRow.actualizado_en,
    dias: dayRows.map((d) => ({
      id: d.id,
      ordenDia: d.orden_dia,
      dia: d.dia_semana,
      nombreSesion: d.nombre_sesion,
      bloqueHorario: d.bloque_horario,
      gatilloCotidiano: d.gatillo_cotidiano,
      esDiaComodin: Boolean(d.es_dia_comodin),
      preferirMinima: Boolean(d.preferir_minima),
      ideal: {
        titulo: d.ideal_titulo,
        duracionMin: d.ideal_duracion_min,
        ejercicios: d.ideal_ejercicios_json || []
      },
      minima: {
        titulo: d.minima_titulo,
        duracionMin: d.minima_duracion_min,
        ejercicios: d.minima_ejercicios_json || []
      }
    }))
  };
}

export async function getStudentSummary(db, studentIdOrCode) {
  const user = await resolveStudent(db, studentIdOrCode);
  const studentId = user.id;

  const [profRes, planRes, chkRes, prescRes, intvRes, weightsRes] = await Promise.all([
    db.query(`SELECT * FROM perfiles_adherencia WHERE usuario_id = $1`, [studentId]),
    db.query(
      `SELECT * FROM planes_semanales WHERE usuario_id = $1 AND vigente = TRUE ORDER BY id DESC LIMIT 1`,
      [studentId]
    ),
    db.query(
      `SELECT c.*, b.nombre AS barrera_nombre, b.icono AS barrera_icono,
              ia.id AS applied_id, ia.intervencion_id, ia.regla_disparada, ia.prioridad,
              ia.rationale, ia.feedback_alumno, ia.evaluada_en,
              ci.codigo AS intervencion_codigo, ci.titulo AS intervencion_titulo, ci.badge AS intervencion_badge
       FROM checkins_adherencia c
       LEFT JOIN catalogo_barreras b ON b.id = c.barrera_id
       LEFT JOIN intervenciones_aplicadas ia ON ia.checkin_id = c.id
       LEFT JOIN catalogo_intervenciones ci ON ci.id = ia.intervencion_id
       WHERE c.usuario_id = $1
       ORDER BY c.fecha ASC, c.id ASC`,
      [studentId]
    ),
    db.query(
      `SELECT p.*, c.nombre AS coach_nombre, c.avatar AS coach_avatar
       FROM prescripciones_coach p
       LEFT JOIN usuarios c ON c.id = p.coach_id
       WHERE p.alumno_id = $1 AND p.activa = TRUE
       ORDER BY p.fijada DESC, p.creado_en DESC, p.id DESC`,
      [studentId]
    ),
    db.query(
      `SELECT e.*, c.nombre AS coach_nombre
       FROM entrevistas_1a1 e
       LEFT JOIN usuarios c ON c.id = e.coach_id
       WHERE e.alumno_id = $1
       ORDER BY e.fecha DESC, e.id DESC`,
      [studentId]
    ),
    db.query(
      `SELECT barrera_id, intervencion_id, peso_efectividad, actualizado_en
       FROM pesos_intervenciones_usuario
       WHERE usuario_id = $1
       ORDER BY peso_efectividad DESC`,
      [studentId]
    )
  ]);

  const profileRow = profRes.rows[0] || null;
  const planRow = planRes.rows[0] || null;
  let dayRows = [];
  if (planRow) {
    const daysResult = await db.query(
      `SELECT * FROM sesiones_plan_dual WHERE plan_id = $1 ORDER BY orden_dia ASC`,
      [planRow.id]
    );
    dayRows = daysResult.rows;
  }

  const ruleShape = buildRuleEngineProfileShape(user, profileRow, chkRes.rows);
  const metrics = RulesEngine.calculateMetrics(ruleShape);
  const protectedRestCount = chkRes.rows.filter((c) => c.estado === 'descanso_protegido').length;

  return {
    alumno: {
      id: user.id,
      codigoExterno: user.codigo_externo,
      nombre: user.nombre,
      email: user.email,
      rol: user.rol,
      edad: user.edad,
      profesion: user.profesion,
      avatar: user.avatar,
      avatarUrl: user.avatar_url || null,
      temaUi: user.tema_ui || 'dark',
      emailVerificado: Boolean(user.email_verificado),
      coachAsignadoId: user.coach_asignado_id,
      esDemo: Boolean(user.es_demo)
    },
    perfil: profileRow
      ? {
          arquetipoKey: profileRow.arquetipo_key,
          arquetipo: profileRow.arquetipo_nombre,
          hipotesis: profileRow.hipotesis_activa,
          objetivos: profileRow.objetivos,
          estrategiaInnegociable: profileRow.estrategia_innegociable,
          barreraPredominante: profileRow.barrera_predominante_id,
          frecuenciaObjetivo: profileRow.frecuencia_objetivo_sem,
          alertaRiesgo: metrics.alertaRiesgo,
          scoreAdherencia: metrics.tasaAdherencia,
          tasaSalvatajeMinima: metrics.tasaSalvatajeMinima,
          mttrDias: metrics.mttrDias,
          rachaActualSemanas: metrics.rachaActualSemanas,
          onboardingCompletado: Boolean(profileRow.onboarding_completado),
          respuestasOnboarding: profileRow.respuestas_onboarding_json || {},
          actualizadoEn: profileRow.actualizado_en
        }
      : null,
    metricas: {
      ...metrics,
      descansosProtegidosCount: protectedRestCount
    },
    planSemanal: formatPlanResponse(planRow, dayRows),
    historialCheckins: chkRes.rows.map((c) => ({
      id: c.id,
      codigoExterno: c.codigo_externo,
      sesionDualId: c.sesion_dual_id,
      fecha: c.fecha instanceof Date ? c.fecha.toISOString().split('T')[0] : String(c.fecha).split('T')[0],
      estado: c.estado,
      barreraId: c.barrera_id,
      barreraNombre: c.barrera_nombre,
      barreraIcono: c.barrera_icono,
      dificultad: c.dificultad,
      energia: c.energia,
      tiempoRealMin: c.tiempo_real_min,
      tiempoRegistroSeg: c.tiempo_registro_seg,
      modoAdaptado: c.modo_adaptado,
      notas: c.notas,
      creadoEn: c.creado_en,
      intervencionAplicada: c.applied_id
        ? {
            id: c.applied_id,
            intervencionId: c.intervencion_id,
            codigo: c.intervencion_codigo,
            titulo: c.intervencion_titulo,
            badge: c.intervencion_badge,
            reglaDisparada: c.regla_disparada,
            prioridad: c.prioridad,
            rationale: c.rationale,
            feedbackAlumno: c.feedback_alumno,
            evaluadaEn: c.evaluada_en
          }
        : null
    })),
    prescripcionesCoach: prescRes.rows.map((p) => ({
      id: p.id,
      codigoExterno: p.codigo_externo,
      tipo: p.tipo,
      titulo: p.titulo,
      mensaje: p.mensaje,
      payload: p.payload_json || {},
      fijada: Boolean(p.fijada),
      leidaPorAlumno: Boolean(p.leida_por_alumno),
      leidaEn: p.leida_en,
      vigenteHasta: p.vigente_hasta,
      creadoEn: p.creado_en,
      coachNombre: p.coach_nombre,
      coachAvatar: p.coach_avatar
    })),
    entrevistas: intvRes.rows.map((e) => ({
      id: e.id,
      codigoExterno: e.codigo_externo,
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
      coachNombre: e.coach_nombre
    })),
    pesosIntervenciones: weightsRes.rows.map((w) => ({
      barreraId: w.barrera_id,
      intervencionId: w.intervencion_id,
      pesoEfectividad: Number(w.peso_efectividad),
      actualizadoEn: w.actualizado_en
    }))
  };
}

export async function completeOnboarding(db, studentIdOrCode, answers) {
  const user = await resolveStudent(db, studentIdOrCode);
  const diagnosis = RulesEngine.diagnoseProfile(answers);

  await db.transaction(async (tx) => {
    await tx.query(
      `INSERT INTO perfiles_adherencia (
         usuario_id, arquetipo_key, arquetipo_nombre, hipotesis_activa, estrategia_innegociable,
         barrera_predominante_id, frecuencia_objetivo_sem, alerta_riesgo, onboarding_completado,
         respuestas_onboarding_json, actualizado_en
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'verde', TRUE, $8::jsonb, NOW())
       ON CONFLICT (usuario_id) DO UPDATE SET
         arquetipo_key = EXCLUDED.arquetipo_key,
         arquetipo_nombre = EXCLUDED.arquetipo_nombre,
         hipotesis_activa = EXCLUDED.hipotesis_activa,
         estrategia_innegociable = EXCLUDED.estrategia_innegociable,
         barrera_predominante_id = EXCLUDED.barrera_predominante_id,
         frecuencia_objetivo_sem = EXCLUDED.frecuencia_objetivo_sem,
         onboarding_completado = TRUE,
         respuestas_onboarding_json = EXCLUDED.respuestas_onboarding_json,
         actualizado_en = NOW()`,
      [
        user.id,
        diagnosis.arquetipoKey,
        diagnosis.arquetipo,
        diagnosis.hipotesis,
        diagnosis.keyStrategy,
        diagnosis.barreraPredominante,
        diagnosis.frecuenciaRecomendada,
        JSON.stringify(answers)
      ]
    );

    await saveWeeklyPlanTx(tx, user.id, {
      frecuenciaObjetivo: diagnosis.frecuenciaRecomendada,
      dias: diagnosis.planRecomendado.dias
    });
  });

  const summary = await getStudentSummary(db, user.id);
  return { diagnosis, summary };
}

export async function updateWeeklyPlan(db, studentIdOrCode, planPayload) {
  const user = await resolveStudent(db, studentIdOrCode);

  await db.transaction(async (tx) => {
    const diasSource =
      Array.isArray(planPayload.dias) && planPayload.dias.length > 0
        ? planPayload.dias
        : RulesEngine.buildDefaultPlan(planPayload.frecuenciaObjetivo).dias;

    await saveWeeklyPlanTx(tx, user.id, {
      frecuenciaObjetivo: planPayload.frecuenciaObjetivo,
      preferirMinima: Boolean(planPayload.preferirMinima),
      dias: diasSource
    });

    await tx.query(
      `UPDATE perfiles_adherencia
       SET frecuencia_objetivo_sem = $1, actualizado_en = NOW()
       WHERE usuario_id = $2`,
      [planPayload.frecuenciaObjetivo, user.id]
    );
  });

  return getStudentSummary(db, user.id);
}

export async function submitCheckIn(db, studentIdOrCode, payload) {
  const user = await resolveStudent(db, studentIdOrCode);
  const {
    estado,
    barreraId = null,
    dificultad = 3,
    energia = 3,
    tiempoRealMin,
    tiempoRegistroSeg = 20,
    modoAdaptado = null,
    notas = '',
    sesionDualId = null,
    fecha = null
  } = payload;

  if ((estado === 'minima' || estado === 'missed') && !barreraId) {
    throw new AppError(
      400,
      'BARRIER_REQUIRED',
      'Para sesiones en Version Minima o No Realizadas debes indicar la barrera principal'
    );
  }

  if (barreraId && !BARRIERS_CATALOG[barreraId]) {
    throw new AppError(400, 'INVALID_BARRIER', `La barrera "${barreraId}" no existe en el catalogo`);
  }

  const effectiveTimeMin =
    tiempoRealMin !== undefined && tiempoRealMin !== null
      ? Number(tiempoRealMin)
      : estado === 'ideal'
        ? 55
        : estado === 'minima'
          ? 18
          : 0;

  const checkInDate = fecha || new Date().toISOString().split('T')[0];

  const txResult = await db.transaction(async (tx) => {
    const profRes = await tx.query(`SELECT * FROM perfiles_adherencia WHERE usuario_id = $1`, [user.id]);
    const histRes = await tx.query(
      `SELECT * FROM checkins_adherencia WHERE usuario_id = $1 ORDER BY fecha ASC, id ASC`,
      [user.id]
    );
    const shape = buildRuleEngineProfileShape(user, profRes.rows[0], histRes.rows);

    let recommendation;
    if (estado === 'descanso_protegido') {
      recommendation = {
        ruleId: 'RULE_PROTECTED_REST_01',
        priority: 'low',
        type: 'protected_rest',
        title: 'Descanso Biologico Protegido Sin Culpa',
        rationale:
          'Escuchar al cuerpo tambien es parte de la consistencia sostenible. Este descanso protege tu racha y no cuenta como falta.',
        intervention: null,
        expectedCheck: 'Retomar tu proximo bloque horario programado.'
      };
    } else {
      recommendation = RulesEngine.evaluate(
        {
          status: estado,
          barrierId: barreraId,
          difficulty: dificultad,
          energyLevel: energia,
          fecha: checkInDate
        },
        shape
      );
    }

    const chkRes = await tx.query(
      `INSERT INTO checkins_adherencia (
         usuario_id, sesion_dual_id, fecha, estado, barrera_id, dificultad, energia,
         tiempo_real_min, tiempo_registro_seg, modo_adaptado, notas
       ) VALUES ($1, $2, $3::date, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [
        user.id,
        sesionDualId,
        checkInDate,
        estado,
        barreraId,
        dificultad,
        energia,
        effectiveTimeMin,
        tiempoRegistroSeg,
        modoAdaptado,
        notas
      ]
    );
    const createdCheckIn = chkRes.rows[0];

    let appliedRow = null;
    if (recommendation.intervention && recommendation.intervention.id && INTERVENTIONS_CATALOG[recommendation.intervention.id]) {
      const appRes = await tx.query(
        `INSERT INTO intervenciones_aplicadas (
           checkin_id, usuario_id, intervencion_id, regla_disparada, prioridad, rationale
         ) VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [
          createdCheckIn.id,
          user.id,
          recommendation.intervention.id,
          recommendation.ruleId,
          recommendation.priority || 'medium',
          recommendation.rationale || ''
        ]
      );
      appliedRow = appRes.rows[0];
    }

    const updatedMetrics = await recalculateAndPersistMetrics(tx, user.id);

    return {
      createdCheckIn,
      appliedRow,
      recommendation,
      updatedMetrics
    };
  });

  const summary = await getStudentSummary(db, user.id);
  return {
    checkInId: txResult.createdCheckIn.id,
    appliedInterventionId: txResult.appliedRow?.id || null,
    recommendation: txResult.recommendation,
    metricas: txResult.updatedMetrics,
    summary
  };
}

export async function evaluateIntervention(db, studentIdOrCode, appliedId, feedback) {
  const user = await resolveStudent(db, studentIdOrCode);
  const cleanId = Number(appliedId);
  if (!Number.isInteger(cleanId) || cleanId <= 0) {
    throw new AppError(400, 'INVALID_INTERVENTION_ID', 'Identificador de intervencion invalido');
  }

  const updated = await db.transaction(async (tx) => {
    const existingRes = await tx.query(
      `SELECT ia.*, c.barrera_id
       FROM intervenciones_aplicadas ia
       JOIN checkins_adherencia c ON c.id = ia.checkin_id
       WHERE ia.id = $1 AND ia.usuario_id = $2`,
      [cleanId, user.id]
    );
    const existing = existingRes.rows[0];
    if (!existing) {
      throw new AppError(404, 'INTERVENTION_NOT_FOUND', 'Intervencion aplicada no encontrada para este alumno');
    }

    const evalRes = await tx.query(
      `UPDATE intervenciones_aplicadas
       SET feedback_alumno = $1, evaluada_en = NOW()
       WHERE id = $2
       RETURNING *`,
      [feedback, cleanId]
    );

    const barreraKey = existing.barrera_id || 'GENERAL';
    const weightRes = await tx.query(
      `SELECT peso_efectividad FROM pesos_intervenciones_usuario
       WHERE usuario_id = $1 AND barrera_id = $2 AND intervencion_id = $3`,
      [user.id, barreraKey, existing.intervencion_id]
    );

    let currWeight = weightRes.rows[0] ? Number(weightRes.rows[0].peso_efectividad) : 0.5;
    if (feedback === 'si') {
      currWeight = Math.min(1.0, currWeight + 0.15);
    } else if (feedback === 'parcial') {
      currWeight = Math.min(1.0, Math.max(0.1, currWeight + 0.05));
    } else {
      currWeight = Math.max(0.1, currWeight - 0.2);
    }
    const nextWeight = Number(currWeight.toFixed(2));

    await tx.query(
      `INSERT INTO pesos_intervenciones_usuario (usuario_id, barrera_id, intervencion_id, peso_efectividad, actualizado_en)
       VALUES ($1, $2, $3, $4, NOW())
       ON CONFLICT (usuario_id, barrera_id, intervencion_id) DO UPDATE SET
         peso_efectividad = EXCLUDED.peso_efectividad,
         actualizado_en = NOW()`,
      [user.id, barreraKey, existing.intervencion_id, nextWeight]
    );

    return {
      applied: evalRes.rows[0],
      pesoEfectividad: nextWeight,
      barreraId: barreraKey
    };
  });

  const summary = await getStudentSummary(db, user.id);
  return { ...updated, summary };
}

export async function markPrescriptionRead(db, studentIdOrCode, prescriptionId) {
  const user = await resolveStudent(db, studentIdOrCode);
  const cleanId = Number(prescriptionId);
  if (!Number.isInteger(cleanId) || cleanId <= 0) {
    throw new AppError(400, 'INVALID_PRESCRIPTION_ID', 'Identificador de prescripcion invalido');
  }

  const { rows } = await db.query(
    `UPDATE prescripciones_coach
     SET leida_por_alumno = TRUE,
         leida_en = COALESCE(leida_en, NOW())
     WHERE id = $1 AND alumno_id = $2
     RETURNING *`,
    [cleanId, user.id]
  );

  if (!rows[0]) {
    throw new AppError(404, 'PRESCRIPTION_NOT_FOUND', 'Prescripcion no encontrada para este alumno');
  }

  return {
    id: rows[0].id,
    leidaPorAlumno: Boolean(rows[0].leida_por_alumno),
    leidaEn: rows[0].leida_en
  };
}

export async function scheduleInterview(db, studentIdOrCode, payload) {
  const user = await resolveStudent(db, studentIdOrCode);
  const summary = await getStudentSummary(db, user.id);

  const shape = {
    id: user.codigo_externo,
    nombre: user.nombre,
    arquetipo: summary.perfil?.arquetipo || 'Evaluacion Pendiente',
    hipotesis: summary.perfil?.hipotesis || '',
    rachaActualSemanas: summary.metricas.rachaActualSemanas,
    historialCheckins: summary.historialCheckins.filter((c) => c.estado !== 'descanso_protegido').map((c) => ({
      id: String(c.id),
      fecha: c.fecha,
      estado: c.estado,
      barrera: c.barreraId,
      dificultad: c.dificultad,
      energia: c.energia,
      intervencion: c.intervencionAplicada?.intervencionId || null,
      feedbackIntervencion: c.intervencionAplicada?.feedbackAlumno || null
    }))
  };

  const talkingPoints = RulesEngine.generateInterviewTalkingPoints(shape);
  const resumenTelemetrico = {
    scoreAdherencia: summary.metricas.tasaAdherencia,
    tasaSalvatajeMinima: summary.metricas.tasaSalvatajeMinima,
    rachaActualSemanas: summary.metricas.rachaActualSemanas,
    alertaRiesgo: summary.metricas.alertaRiesgo,
    mttrDias: summary.metricas.mttrDias,
    totalCheckins: summary.metricas.totalCheckins,
    topBarrera: summary.metricas.barrerasFrecuentes?.[0]?.name || 'Ninguna registrada'
  };

  const fecha = payload.fecha || new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0];
  const hora = payload.hora || '18:00';
  const notasAlumno = payload.notas || 'Revision de adherencia y calibracion del plan dual.';

  const { rows } = await db.query(
    `INSERT INTO entrevistas_1a1 (
       codigo_externo, alumno_id, coach_id, fecha, hora, estado, notas_alumno,
       resumen_telemetrico_json, talking_points_sugeridos_json
     ) VALUES ($1, $2, $3, $4::date, $5, 'pendiente', $6, $7::jsonb, $8::jsonb)
     RETURNING *`,
    [
      `req_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      user.id,
      user.coach_asignado_id,
      fecha,
      hora,
      notasAlumno,
      JSON.stringify(resumenTelemetrico),
      JSON.stringify(talkingPoints)
    ]
  );

  const row = rows[0];
  return {
    id: row.id,
    codigoExterno: row.codigo_externo,
    alumnoId: row.alumno_id,
    coachId: row.coach_id,
    fecha: row.fecha instanceof Date ? row.fecha.toISOString().split('T')[0] : String(row.fecha).split('T')[0],
    hora: row.hora,
    estado: row.estado,
    notasAlumno: row.notas_alumno,
    resumenTelemetrico: row.resumen_telemetrico_json,
    talkingPointsSugeridos: row.talking_points_sugeridos_json,
    creadoEn: row.creado_en
  };
}

export async function movePlanSessionToWildcard(db, studentIdOrCode, { fromOrdenDia = null } = {}) {
  const user = await resolveStudent(db, studentIdOrCode);

  const moveResult = await db.transaction(async (tx) => {
    const planRes = await tx.query(
      `SELECT id FROM planes_semanales WHERE usuario_id = $1 AND vigente = TRUE ORDER BY id DESC LIMIT 1`,
      [user.id]
    );
    const plan = planRes.rows[0];
    if (!plan) {
      throw new AppError(404, 'PLAN_NOT_FOUND', 'Todavia no tenes un plan semanal activo');
    }

    const daysRes = await tx.query(
      `SELECT * FROM sesiones_plan_dual WHERE plan_id = $1 ORDER BY orden_dia ASC`,
      [plan.id]
    );
    const days = daysRes.rows;
    if (days.length === 0) {
      throw new AppError(400, 'EMPTY_PLAN', 'El plan no tiene dias configurados');
    }

    let sourceDay = fromOrdenDia
      ? days.find((d) => Number(d.orden_dia) === Number(fromOrdenDia))
      : days.find((d) => !d.es_dia_comodin) || days[0];
    if (!sourceDay) {
      sourceDay = days[0];
    }

    let wildcardDay = days.find((d) => d.es_dia_comodin);
    if (!wildcardDay) {
      wildcardDay = days[days.length - 1];
      await tx.query(
        `UPDATE sesiones_plan_dual SET es_dia_comodin = TRUE WHERE id = $1`,
        [wildcardDay.id]
      );
    }

    if (sourceDay.id !== wildcardDay.id) {
      await tx.query(
        `UPDATE sesiones_plan_dual
         SET nombre_sesion = $1,
             ideal_titulo = $2,
             ideal_duracion_min = $3,
             ideal_ejercicios_json = $4::jsonb,
             minima_titulo = $5,
             minima_duracion_min = $6,
             minima_ejercicios_json = $7::jsonb,
             es_dia_comodin = TRUE
         WHERE id = $8`,
        [
          sourceDay.nombre_sesion,
          sourceDay.ideal_titulo,
          sourceDay.ideal_duracion_min,
          JSON.stringify(sourceDay.ideal_ejercicios_json || []),
          sourceDay.minima_titulo,
          sourceDay.minima_duracion_min,
          JSON.stringify(sourceDay.minima_ejercicios_json || []),
          wildcardDay.id
        ]
      );

      await tx.query(
        `UPDATE sesiones_plan_dual
         SET nombre_sesion = $1,
             ideal_titulo = $2,
             ideal_duracion_min = $3,
             ideal_ejercicios_json = $4::jsonb,
             minima_titulo = $5,
             minima_duracion_min = $6,
             minima_ejercicios_json = $7::jsonb
         WHERE id = $8`,
        [
          wildcardDay.nombre_sesion,
          wildcardDay.ideal_titulo,
          wildcardDay.ideal_duracion_min,
          JSON.stringify(wildcardDay.ideal_ejercicios_json || []),
          wildcardDay.minima_titulo,
          wildcardDay.minima_duracion_min,
          JSON.stringify(wildcardDay.minima_ejercicios_json || []),
          sourceDay.id
        ]
      );
    }

    await tx.query(`UPDATE planes_semanales SET actualizado_en = NOW() WHERE id = $1`, [plan.id]);
    return {
      fromDia: sourceDay.dia_semana,
      toDia: wildcardDay.dia_semana
    };
  });

  const summary = await getStudentSummary(db, user.id);
  return {
    moved: true,
    ...moveResult,
    summary
  };
}
