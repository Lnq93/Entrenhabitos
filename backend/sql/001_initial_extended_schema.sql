-- ============================================================================
-- ENTRENHABITOS — ESQUEMA RELACIONAL EXTENDIDO (PostgreSQL 17 / Supabase)
-- Migracion 001: 12 tablas + anclaje horario + prescripciones en vivo + RLS
-- ============================================================================

-- 1. TABLA DE USUARIOS (Alumnos, Coach y Admin)
CREATE TABLE IF NOT EXISTS usuarios (
    id SERIAL PRIMARY KEY,
    codigo_externo VARCHAR(60) UNIQUE NOT NULL,
    nombre VARCHAR(120) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    rol VARCHAR(20) NOT NULL CHECK (rol IN ('ALUMNO', 'COACH', 'ADMIN')),
    edad INT CHECK (edad IS NULL OR (edad BETWEEN 14 AND 110)),
    profesion VARCHAR(120),
    avatar VARCHAR(30) DEFAULT '👤',
    coach_asignado_id INT REFERENCES usuarios(id) ON DELETE SET NULL,
    es_demo BOOLEAN NOT NULL DEFAULT FALSE,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. CATALOGO OFICIAL DE BARRERAS CONDUCTUALES (MECE B1 a B5)
CREATE TABLE IF NOT EXISTS catalogo_barreras (
    id VARCHAR(40) PRIMARY KEY,
    codigo_corto VARCHAR(15) NOT NULL,
    nombre VARCHAR(120) NOT NULL,
    categoria VARCHAR(60) NOT NULL,
    descripcion TEXT NOT NULL,
    impacto_tipico TEXT,
    icono VARCHAR(15)
);

-- 3. CATALOGO OFICIAL DE INTERVENCIONES ADAPTATIVAS (INT-01 a INT-07)
CREATE TABLE IF NOT EXISTS catalogo_intervenciones (
    id VARCHAR(30) PRIMARY KEY,
    codigo VARCHAR(20) UNIQUE NOT NULL,
    titulo VARCHAR(160) NOT NULL,
    tipo VARCHAR(60) NOT NULL,
    badge VARCHAR(60),
    duracion_estimada_min INT NOT NULL DEFAULT 0,
    descripcion TEXT NOT NULL,
    fundamento_conductual TEXT NOT NULL,
    pasos_accion_json JSONB NOT NULL DEFAULT '[]'::jsonb
);

-- 4. PERFILES CONDUCTUALES Y DIAGNOSTICO DE ADHERENCIA
CREATE TABLE IF NOT EXISTS perfiles_adherencia (
    id SERIAL PRIMARY KEY,
    usuario_id INT UNIQUE NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    arquetipo_key VARCHAR(40) NOT NULL DEFAULT 'PENDIENTE',
    arquetipo_nombre VARCHAR(120) NOT NULL DEFAULT 'Evaluacion Pendiente',
    hipotesis_activa TEXT NOT NULL DEFAULT '',
    objetivos TEXT,
    estrategia_innegociable TEXT,
    barrera_predominante_id VARCHAR(40) REFERENCES catalogo_barreras(id),
    frecuencia_objetivo_sem INT NOT NULL DEFAULT 3 CHECK (frecuencia_objetivo_sem BETWEEN 1 AND 7),
    alerta_riesgo VARCHAR(15) NOT NULL DEFAULT 'verde' CHECK (alerta_riesgo IN ('verde', 'amarillo', 'rojo')),
    score_adherencia NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    tasa_salvataje_minima NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    mttr_dias NUMERIC(4,2) NOT NULL DEFAULT 0.00,
    racha_actual_semanas INT NOT NULL DEFAULT 0,
    onboarding_completado BOOLEAN NOT NULL DEFAULT FALSE,
    respuestas_onboarding_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. PLANES SEMANALES (con modo descarga y preferencia de version minima)
CREATE TABLE IF NOT EXISTS planes_semanales (
    id SERIAL PRIMARY KEY,
    usuario_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    frecuencia_objetivo INT NOT NULL DEFAULT 3 CHECK (frecuencia_objetivo BETWEEN 1 AND 7),
    preferir_minima BOOLEAN NOT NULL DEFAULT FALSE,
    descarga_hasta TIMESTAMPTZ,
    vigente BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. SESIONES DEL PLAN DUAL + ANCLAJE HORARIO Y DIA COMODIN
CREATE TABLE IF NOT EXISTS sesiones_plan_dual (
    id SERIAL PRIMARY KEY,
    plan_id INT NOT NULL REFERENCES planes_semanales(id) ON DELETE CASCADE,
    orden_dia INT NOT NULL CHECK (orden_dia BETWEEN 1 AND 7),
    dia_semana VARCHAR(20) NOT NULL,
    nombre_sesion VARCHAR(120) NOT NULL,
    bloque_horario VARCHAR(20),
    gatillo_cotidiano VARCHAR(180),
    es_dia_comodin BOOLEAN NOT NULL DEFAULT FALSE,
    ideal_titulo VARCHAR(140) NOT NULL,
    ideal_duracion_min INT NOT NULL CHECK (ideal_duracion_min BETWEEN 20 AND 120),
    ideal_ejercicios_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    minima_titulo VARCHAR(140) NOT NULL,
    minima_duracion_min INT NOT NULL CHECK (minima_duracion_min BETWEEN 5 AND 35),
    minima_ejercicios_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    preferir_minima BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE (plan_id, orden_dia)
);

-- 7. CHECK-INS DIARIOS DE ADHERENCIA (< 1 MINUTO)
CREATE TABLE IF NOT EXISTS checkins_adherencia (
    id SERIAL PRIMARY KEY,
    codigo_externo VARCHAR(60) UNIQUE,
    usuario_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    sesion_dual_id INT REFERENCES sesiones_plan_dual(id) ON DELETE SET NULL,
    fecha DATE NOT NULL DEFAULT CURRENT_DATE,
    estado VARCHAR(25) NOT NULL CHECK (estado IN ('ideal', 'minima', 'missed', 'descanso_protegido')),
    barrera_id VARCHAR(40) REFERENCES catalogo_barreras(id),
    dificultad INT CHECK (dificultad IS NULL OR (dificultad BETWEEN 1 AND 5)),
    energia INT CHECK (energia IS NULL OR (energia BETWEEN 1 AND 5)),
    tiempo_real_min INT NOT NULL DEFAULT 0 CHECK (tiempo_real_min >= 0),
    tiempo_registro_seg INT NOT NULL DEFAULT 20 CHECK (tiempo_registro_seg >= 0),
    modo_adaptado VARCHAR(40),
    notas VARCHAR(500),
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_barrera_obligatoria CHECK (
        estado IN ('ideal', 'descanso_protegido') OR barrera_id IS NOT NULL
    )
);

-- 8. HISTORIAL DE INTERVENCIONES ADAPTATIVAS Y BUCLE DE VALIDACION
CREATE TABLE IF NOT EXISTS intervenciones_aplicadas (
    id SERIAL PRIMARY KEY,
    checkin_id INT UNIQUE NOT NULL REFERENCES checkins_adherencia(id) ON DELETE CASCADE,
    usuario_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    intervencion_id VARCHAR(30) NOT NULL REFERENCES catalogo_intervenciones(id),
    regla_disparada VARCHAR(50) NOT NULL,
    prioridad VARCHAR(20) NOT NULL DEFAULT 'high' CHECK (prioridad IN ('low', 'medium', 'high', 'critical')),
    rationale TEXT,
    feedback_alumno VARCHAR(15) CHECK (feedback_alumno IS NULL OR feedback_alumno IN ('si', 'parcial', 'no')),
    evaluada_en TIMESTAMPTZ,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. PESOS DE APRENDIZAJE ADAPTATIVO POR USUARIO Y BARRERA
CREATE TABLE IF NOT EXISTS pesos_intervenciones_usuario (
    usuario_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    barrera_id VARCHAR(40) NOT NULL DEFAULT 'GENERAL',
    intervencion_id VARCHAR(30) NOT NULL REFERENCES catalogo_intervenciones(id),
    peso_efectividad NUMERIC(4,2) NOT NULL DEFAULT 0.50 CHECK (peso_efectividad BETWEEN 0.10 AND 1.00),
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (usuario_id, barrera_id, intervencion_id)
);

-- 10. AGENDAMIENTO Y SEGUIMIENTO DE ENTREVISTAS 1-A-1
CREATE TABLE IF NOT EXISTS entrevistas_1a1 (
    id SERIAL PRIMARY KEY,
    codigo_externo VARCHAR(60) UNIQUE,
    alumno_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    coach_id INT REFERENCES usuarios(id) ON DELETE SET NULL,
    fecha DATE NOT NULL,
    hora VARCHAR(10) NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'confirmada', 'completada', 'cancelada')),
    notas_alumno TEXT,
    acuerdo_sesion TEXT,
    puntos_abordados_count INT NOT NULL DEFAULT 0,
    resumen_telemetrico_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    talking_points_sugeridos_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    completada_en TIMESTAMPTZ,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. PRESCRIPCIONES E INTERVENCIONES EN VIVO COACH -> ALUMNO
CREATE TABLE IF NOT EXISTS prescripciones_coach (
    id SERIAL PRIMARY KEY,
    codigo_externo VARCHAR(60) UNIQUE,
    alumno_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    coach_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    tipo VARCHAR(30) NOT NULL CHECK (tipo IN ('MENSAJE_RESCATE', 'SEMANA_DESCARGA', 'CALIBRAR_FRECUENCIA', 'ACUERDO_1A1', 'TURNO_CONFIRMADO')),
    titulo VARCHAR(160) NOT NULL,
    mensaje TEXT NOT NULL,
    payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    activa BOOLEAN NOT NULL DEFAULT TRUE,
    fijada BOOLEAN NOT NULL DEFAULT FALSE,
    leida_por_alumno BOOLEAN NOT NULL DEFAULT FALSE,
    leida_en TIMESTAMPTZ,
    vigente_hasta TIMESTAMPTZ,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. METADATOS DE APLICACION Y CONTROL DE SEEDERS
CREATE TABLE IF NOT EXISTS app_metadata (
    clave VARCHAR(60) PRIMARY KEY,
    valor_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- INDICES ANALITICOS Y DE RENDIMIENTO
CREATE INDEX IF NOT EXISTS idx_usuarios_coach ON usuarios(coach_asignado_id);
CREATE INDEX IF NOT EXISTS idx_perfiles_riesgo ON perfiles_adherencia(alerta_riesgo);
CREATE INDEX IF NOT EXISTS idx_planes_vigente ON planes_semanales(usuario_id) WHERE vigente = TRUE;
CREATE INDEX IF NOT EXISTS idx_sesiones_plan_orden ON sesiones_plan_dual(plan_id, orden_dia);
CREATE INDEX IF NOT EXISTS idx_checkins_usuario_fecha ON checkins_adherencia(usuario_id, fecha DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_checkins_barrera ON checkins_adherencia(barrera_id);
CREATE INDEX IF NOT EXISTS idx_intervenciones_usuario_fecha ON intervenciones_aplicadas(usuario_id, creado_en DESC);
CREATE INDEX IF NOT EXISTS idx_entrevistas_alumno_fecha ON entrevistas_1a1(alumno_id, fecha DESC);
CREATE INDEX IF NOT EXISTS idx_prescripciones_alumno_activa ON prescripciones_coach(alumno_id, activa, creado_en DESC);

-- SEGURIDAD: HABILITAR ROW LEVEL SECURITY EN TODAS LAS TABLAS (Exposicion 0 en PostgREST anon)
ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE catalogo_barreras ENABLE ROW LEVEL SECURITY;
ALTER TABLE catalogo_intervenciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE perfiles_adherencia ENABLE ROW LEVEL SECURITY;
ALTER TABLE planes_semanales ENABLE ROW LEVEL SECURITY;
ALTER TABLE sesiones_plan_dual ENABLE ROW LEVEL SECURITY;
ALTER TABLE checkins_adherencia ENABLE ROW LEVEL SECURITY;
ALTER TABLE intervenciones_aplicadas ENABLE ROW LEVEL SECURITY;
ALTER TABLE pesos_intervenciones_usuario ENABLE ROW LEVEL SECURITY;
ALTER TABLE entrevistas_1a1 ENABLE ROW LEVEL SECURITY;
ALTER TABLE prescripciones_coach ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_metadata ENABLE ROW LEVEL SECURITY;
