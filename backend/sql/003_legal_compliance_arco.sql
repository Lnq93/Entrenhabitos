-- ============================================================================
-- ENTRENHABITOS — CUMPLIMIENTO LEGAL ARGENTINA, CONSENTIMIENTOS Y ARCO
-- Migracion 003: consentimientos_legales + solicitudes_arco_arrepentimiento + RLS
-- ============================================================================

-- 13. TRAZABILIDAD DE CONSENTIMIENTO EXPRESO (Ley 25.326 Arts. 7 y 12, Res. 47/2018)
CREATE TABLE IF NOT EXISTS consentimientos_legales (
    id SERIAL PRIMARY KEY,
    usuario_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    version_terminos VARCHAR(30) NOT NULL,
    version_privacidad VARCHAR(30) NOT NULL,
    acepto_terminos_apto_fisico BOOLEAN NOT NULL,
    acepto_datos_sensibles BOOLEAN NOT NULL,
    acepto_transferencia_intl BOOLEAN NOT NULL,
    acepto_comunicaciones BOOLEAN NOT NULL DEFAULT TRUE,
    ip_origen VARCHAR(80),
    user_agent VARCHAR(255),
    aceptado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. SOLICITUDES DE DERECHOS ARCO, BOTON DE ARREPENTIMIENTO Y CONSULTAS LEGALES
CREATE TABLE IF NOT EXISTS solicitudes_arco_arrepentimiento (
    id SERIAL PRIMARY KEY,
    codigo_tramite VARCHAR(40) UNIQUE NOT NULL,
    usuario_id INT REFERENCES usuarios(id) ON DELETE SET NULL,
    tipo VARCHAR(30) NOT NULL CHECK (tipo IN (
        'ACCESO_EXPORTACION',
        'RECTIFICACION',
        'CANCELACION_SUPRESION',
        'OPOSICION',
        'ARREPENTIMIENTO',
        'CONSULTA_LEGAL'
    )),
    email_contacto VARCHAR(150),
    nombre_solicitante VARCHAR(120),
    detalle TEXT,
    estado VARCHAR(25) NOT NULL DEFAULT 'recibida' CHECK (estado IN (
        'recibida',
        'completada',
        'en_revision'
    )),
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resuelto_en TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_consentimientos_usuario_fecha
    ON consentimientos_legales(usuario_id, aceptado_en DESC);

CREATE INDEX IF NOT EXISTS idx_solicitudes_tipo_fecha
    ON solicitudes_arco_arrepentimiento(tipo, creado_en DESC);

-- SEGURIDAD: HABILITAR ROW LEVEL SECURITY (Exposicion 0 en PostgREST anon)
ALTER TABLE consentimientos_legales ENABLE ROW LEVEL SECURITY;
ALTER TABLE solicitudes_arco_arrepentimiento ENABLE ROW LEVEL SECURITY;
