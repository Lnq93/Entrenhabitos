import crypto from 'node:crypto';
import { AppError } from '../utils/errors.js';
import { LEGAL_DOCUMENTS, LEGAL_VERSIONS } from '../data/legalContent.js';

const REQUEST_PREFIXES = {
  ACCESO_EXPORTACION: 'ARCO-ACC',
  RECTIFICACION: 'ARCO-REC',
  CANCELACION_SUPRESION: 'ARCO-DEL',
  OPOSICION: 'ARCO-OPO',
  ARREPENTIMIENTO: 'ARREP',
  CONSULTA_LEGAL: 'CONS'
};

function generateTramiteCode(tipo) {
  const prefix = REQUEST_PREFIXES[tipo] || 'LEG';
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${datePart}-${randomPart}`;
}

export function extractClientMetadata(req) {
  const xff = req.headers?.['x-forwarded-for'];
  const rawIp = Array.isArray(xff) ? xff[0] : (xff || req.ip || req.socket?.remoteAddress || '');
  const ipOrigen = String(rawIp).split(',')[0].trim().slice(0, 80) || null;
  const userAgent = String(req.headers?.['user-agent'] || '').trim().slice(0, 255) || null;
  return { ipOrigen, userAgent };
}

export function getLegalDocuments() {
  return {
    versions: LEGAL_VERSIONS,
    documents: LEGAL_DOCUMENTS
  };
}

export async function recordRegistrationConsent(
  tx,
  usuarioId,
  {
    aceptoTerminos = true,
    aceptoDatosSensibles = true,
    aceptoTransferenciaIntl = true,
    aceptoComunicaciones = true,
    ipOrigen = null,
    userAgent = null
  } = {}
) {
  const res = await tx.query(
    `INSERT INTO consentimientos_legales (
       usuario_id, version_terminos, version_privacidad,
       acepto_terminos_apto_fisico, acepto_datos_sensibles, acepto_transferencia_intl,
       acepto_comunicaciones, ip_origen, user_agent
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING id, version_terminos, version_privacidad, acepto_terminos_apto_fisico,
               acepto_datos_sensibles, acepto_transferencia_intl, acepto_comunicaciones, aceptado_en`,
    [
      usuarioId,
      LEGAL_VERSIONS.terminos,
      LEGAL_VERSIONS.privacidad,
      Boolean(aceptoTerminos),
      Boolean(aceptoDatosSensibles),
      Boolean(aceptoTransferenciaIntl),
      Boolean(aceptoComunicaciones),
      ipOrigen,
      userAgent
    ]
  );
  return res.rows[0];
}

export async function createPublicRequest(db, { nombre, email, motivo, tipo = 'ARREPENTIMIENTO' }) {
  const safeTipo = tipo === 'CONSULTA_LEGAL' ? 'CONSULTA_LEGAL' : 'ARREPENTIMIENTO';
  const normalizedEmail = String(email).trim().toLowerCase();
  const cleanName = String(nombre).trim();
  const cleanMotivo = String(motivo).trim();
  const codigoTramite = generateTramiteCode(safeTipo);

  const userLookup = await db.query(
    `SELECT id FROM usuarios WHERE LOWER(email) = $1 LIMIT 1`,
    [normalizedEmail]
  );
  const matchedUserId = userLookup.rows[0]?.id || null;

  const { rows } = await db.query(
    `INSERT INTO solicitudes_arco_arrepentimiento (
       codigo_tramite, usuario_id, tipo, email_contacto, nombre_solicitante, detalle, estado
     ) VALUES ($1, $2, $3, $4, $5, $6, 'recibida')
     RETURNING id, codigo_tramite, tipo, estado, creado_en`,
    [codigoTramite, matchedUserId, safeTipo, normalizedEmail, cleanName, cleanMotivo]
  );

  const created = rows[0];
  return {
    codigoTramite: created.codigo_tramite,
    tipo: created.tipo,
    estado: created.estado,
    plazoLegalHoras: 24,
    creadoEnUtc: created.creado_en,
    mensaje:
      safeTipo === 'ARREPENTIMIENTO'
        ? 'Solicitud de arrepentimiento registrada conforme a Ley 24.240 y Res. 424/2020. Recibirás confirmación dentro de las 24 horas.'
        : 'Consulta legal o sobre privacidad registrada correctamente. Te responderemos a la brevedad al correo indicado.'
  };
}

export async function getMyPrivacyStatus(db, userId) {
  const userRes = await db.query(
    `SELECT id, codigo_externo, nombre, email, rol, edad, profesion, avatar, es_demo, creado_en, actualizado_en
     FROM usuarios
     WHERE id = $1 AND activo = TRUE`,
    [userId]
  );
  const user = userRes.rows[0];
  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'Usuario no encontrado');
  }

  const [consentsRes, requestsRes] = await Promise.all([
    db.query(
      `SELECT id, version_terminos, version_privacidad, acepto_terminos_apto_fisico,
              acepto_datos_sensibles, acepto_transferencia_intl, acepto_comunicaciones, aceptado_en
       FROM consentimientos_legales
       WHERE usuario_id = $1
       ORDER BY aceptado_en DESC, id DESC
       LIMIT 20`,
      [userId]
    ),
    db.query(
      `SELECT id, codigo_tramite, tipo, detalle, estado, creado_en, resuelto_en
       FROM solicitudes_arco_arrepentimiento
       WHERE usuario_id = $1
       ORDER BY creado_en DESC, id DESC
       LIMIT 20`,
      [userId]
    )
  ]);

  const latestConsent = consentsRes.rows[0] || null;
  return {
    versions: LEGAL_VERSIONS,
    user: {
      id: user.id,
      codigoExterno: user.codigo_externo,
      nombre: user.nombre,
      email: user.email,
      rol: user.rol,
      edad: user.edad,
      profesion: user.profesion,
      esDemo: Boolean(user.es_demo),
      creadoEnUtc: user.creado_en,
      actualizadoEnUtc: user.actualizado_en
    },
    aceptoComunicaciones: latestConsent ? Boolean(latestConsent.acepto_comunicaciones) : true,
    consentimientos: consentsRes.rows,
    solicitudes: requestsRes.rows
  };
}

export async function updatePrivacyPreferences(
  db,
  userId,
  { aceptoComunicaciones, renovarConsentimiento = false },
  clientMeta = {}
) {
  const userRes = await db.query(
    `SELECT id, nombre, email, es_demo FROM usuarios WHERE id = $1 AND activo = TRUE`,
    [userId]
  );
  const user = userRes.rows[0];
  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'Usuario no encontrado');
  }

  const nextComms = Boolean(aceptoComunicaciones);
  const result = await db.transaction(async (tx) => {
    const consentimento = await recordRegistrationConsent(tx, userId, {
      aceptoTerminos: true,
      aceptoDatosSensibles: true,
      aceptoTransferenciaIntl: true,
      aceptoComunicaciones: nextComms,
      ipOrigen: clientMeta.ipOrigen || null,
      userAgent: clientMeta.userAgent || null
    });

    let codigoTramite = null;
    if (!nextComms || renovarConsentimiento) {
      const tipo = nextComms ? 'CONSULTA_LEGAL' : 'OPOSICION';
      codigoTramite = generateTramiteCode(tipo);
      const detalle = nextComms
        ? 'Renovación voluntaria de consentimiento legal y habilitación de recordatorios.'
        : 'Ejercicio de derecho de Oposición (Art. 16 y 27 Ley 25.326): baja de comunicaciones no esenciales.';
      await tx.query(
        `INSERT INTO solicitudes_arco_arrepentimiento (
           codigo_tramite, usuario_id, tipo, email_contacto, nombre_solicitante, detalle, estado, resuelto_en
         ) VALUES ($1, $2, $3, $4, $5, $6, 'completada', NOW())`,
        [codigoTramite, userId, tipo, user.email, user.nombre, detalle]
      );
    }

    return { consentimiento: consentimento, codigoTramite, aceptoComunicaciones: nextComms };
  });

  return result;
}

export async function exportMyPersonalData(db, userId) {
  const userRes = await db.query(
    `SELECT id, codigo_externo, nombre, email, rol, edad, profesion, avatar, avatar_url, tema_ui,
            email_verificado, coach_asignado_id, es_demo, activo, creado_en, actualizado_en
     FROM usuarios
     WHERE id = $1 AND activo = TRUE`,
    [userId]
  );
  const user = userRes.rows[0];
  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'Usuario no encontrado');
  }

  const codigoTramite = generateTramiteCode('ACCESO_EXPORTACION');
  await db.query(
    `INSERT INTO solicitudes_arco_arrepentimiento (
       codigo_tramite, usuario_id, tipo, email_contacto, nombre_solicitante, detalle, estado, resuelto_en
     ) VALUES ($1, $2, 'ACCESO_EXPORTACION', $3, $4, $5, 'completada', NOW())`,
    [
      codigoTramite,
      userId,
      user.email,
      user.nombre,
      'Descarga autogestionada de expediente personal completo en formato JSON (Art. 14 Ley 25.326).'
    ]
  );

  const [
    perfilRes,
    planesRes,
    sesionesRes,
    checkinsRes,
    intervencionesRes,
    pesosRes,
    entrevistasRes,
    prescripcionesRes,
    consentimientosRes,
    solicitudesRes
  ] = await Promise.all([
    db.query(`SELECT * FROM perfiles_adherencia WHERE usuario_id = $1`, [userId]),
    db.query(`SELECT * FROM planes_semanales WHERE usuario_id = $1 ORDER BY id DESC`, [userId]),
    db.query(
      `SELECT s.* FROM sesiones_plan_dual s
       INNER JOIN planes_semanales p ON p.id = s.plan_id
       WHERE p.usuario_id = $1
       ORDER BY s.plan_id DESC, s.orden_dia ASC`,
      [userId]
    ),
    db.query(`SELECT * FROM checkins_adherencia WHERE usuario_id = $1 ORDER BY fecha DESC, id DESC`, [userId]),
    db.query(`SELECT * FROM intervenciones_aplicadas WHERE usuario_id = $1 ORDER BY creado_en DESC`, [userId]),
    db.query(`SELECT * FROM pesos_intervenciones_usuario WHERE usuario_id = $1`, [userId]),
    db.query(
      `SELECT * FROM entrevistas_1a1 WHERE alumno_id = $1 OR coach_id = $1 ORDER BY fecha DESC, id DESC`,
      [userId]
    ),
    db.query(
      `SELECT * FROM prescripciones_coach WHERE alumno_id = $1 OR coach_id = $1 ORDER BY creado_en DESC`,
      [userId]
    ),
    db.query(
      `SELECT id, version_terminos, version_privacidad, acepto_terminos_apto_fisico,
              acepto_datos_sensibles, acepto_transferencia_intl, acepto_comunicaciones,
              ip_origen, user_agent, aceptado_en
       FROM consentimientos_legales
       WHERE usuario_id = $1
       ORDER BY aceptado_en DESC`,
      [userId]
    ),
    db.query(
      `SELECT id, codigo_tramite, tipo, detalle, estado, creado_en, resuelto_en
       FROM solicitudes_arco_arrepentimiento
       WHERE usuario_id = $1
       ORDER BY creado_en DESC`,
      [userId]
    )
  ]);

  return {
    codigoTramite,
    exportadoEnUtc: new Date().toISOString(),
    marcoLegal: 'Ley 25.326 Art. 14 - Republica Argentina',
    datos: {
      usuario: user,
      perfilAdherencia: perfilRes.rows[0] || null,
      planesSemanales: planesRes.rows,
      sesionesPlanDual: sesionesRes.rows,
      checkinsAdherencia: checkinsRes.rows,
      intervencionesAplicadas: intervencionesRes.rows,
      pesosAprendizaje: pesosRes.rows,
      entrevistas1a1: entrevistasRes.rows,
      prescripcionesCoach: prescripcionesRes.rows,
      consentimientosLegales: consentimientosRes.rows,
      solicitudesArco: solicitudesRes.rows
    }
  };
}

export async function rectifyMyProfile(db, userId, { nombre, edad, profesion }) {
  const existingRes = await db.query(
    `SELECT id, nombre, email, edad, profesion, es_demo, rol FROM usuarios WHERE id = $1 AND activo = TRUE`,
    [userId]
  );
  const current = existingRes.rows[0];
  if (!current) {
    throw new AppError(404, 'USER_NOT_FOUND', 'Usuario no encontrado');
  }
  if (current.es_demo) {
    throw new AppError(
      403,
      'DEMO_ACCOUNT_PROTECTED',
      'Las cuentas demo compartidas no pueden modificarse; registrá una cuenta personal para probar la rectificación ARCO.'
    );
  }

  const nextNombre = nombre !== undefined ? String(nombre).trim() : current.nombre;
  const nextEdad = edad !== undefined ? edad : current.edad;
  const nextProfesion = profesion !== undefined ? (profesion ? String(profesion).trim() : null) : current.profesion;
  const codigoTramite = generateTramiteCode('RECTIFICACION');

  const updatedUser = await db.transaction(async (tx) => {
    const updRes = await tx.query(
      `UPDATE usuarios
       SET nombre = $1, edad = $2, profesion = $3, actualizado_en = NOW()
       WHERE id = $4
       RETURNING id, codigo_externo, nombre, email, rol, edad, profesion, avatar, coach_asignado_id, es_demo`,
      [nextNombre, nextEdad, nextProfesion, userId]
    );

    await tx.query(
      `INSERT INTO solicitudes_arco_arrepentimiento (
         codigo_tramite, usuario_id, tipo, email_contacto, nombre_solicitante, detalle, estado, resuelto_en
       ) VALUES ($1, $2, 'RECTIFICACION', $3, $4, $5, 'completada', NOW())`,
      [
        codigoTramite,
        userId,
        current.email,
        nextNombre,
        'Rectificación directa de datos identificatorios del titular (Art. 16 Ley 25.326).'
      ]
    );

    return updRes.rows[0];
  });

  return {
    codigoTramite,
    user: {
      id: updatedUser.id,
      codigoExterno: updatedUser.codigo_externo,
      nombre: updatedUser.nombre,
      email: updatedUser.email,
      rol: updatedUser.rol,
      edad: updatedUser.edad,
      profesion: updatedUser.profesion,
      avatar: updatedUser.avatar,
      coachAsignadoId: updatedUser.coach_asignado_id,
      esDemo: Boolean(updatedUser.es_demo)
    }
  };
}

export async function deleteMyAccountPermanently(db, userId) {
  const existingRes = await db.query(
    `SELECT id, es_demo FROM usuarios WHERE id = $1 AND activo = TRUE`,
    [userId]
  );
  const current = existingRes.rows[0];
  if (!current) {
    throw new AppError(404, 'USER_NOT_FOUND', 'Usuario no encontrado');
  }
  if (current.es_demo) {
    throw new AppError(
      403,
      'DEMO_ACCOUNT_PROTECTED',
      'Las cuentas demo compartidas no pueden eliminarse; registrá una cuenta personal para probar la supresión irreversible ARCO.'
    );
  }

  const codigoTramite = generateTramiteCode('CANCELACION_SUPRESION');
  const eliminadoEnUtc = new Date().toISOString();

  await db.transaction(async (tx) => {
    await tx.query(
      `UPDATE solicitudes_arco_arrepentimiento
       SET email_contacto = NULL, nombre_solicitante = NULL
       WHERE usuario_id = $1`,
      [userId]
    );

    await tx.query(
      `INSERT INTO solicitudes_arco_arrepentimiento (
         codigo_tramite, usuario_id, tipo, email_contacto, nombre_solicitante, detalle, estado, resuelto_en
       ) VALUES ($1, NULL, 'CANCELACION_SUPRESION', NULL, NULL, $2, 'completada', NOW())`,
      [
        codigoTramite,
        'Supresión definitiva e irreversible de cuenta y datos sensibles en cascada (Art. 16 Ley 25.326 y Res. AAIP 47/2018).'
      ]
    );

    await tx.query(`DELETE FROM usuarios WHERE id = $1`, [userId]);
  });

  return {
    codigoTramite,
    eliminado: true,
    eliminadoEnUtc
  };
}
