-- ============================================================================
-- ENTRENHABITOS — OLEADA 1 (v2.5.0): AUTH ESTANDAR, PERFIL/AVATAR, WEBAUTHN Y PUSH
-- Migracion 006: extension usuarios + 4 tablas (19 tablas con 19/19 RLS)
-- ============================================================================

ALTER TABLE usuarios
  ADD COLUMN IF NOT EXISTS avatar_url TEXT,
  ADD COLUMN IF NOT EXISTS email_verificado BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS email_verificado_en TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS tema_ui VARCHAR(15) NOT NULL DEFAULT 'dark';

-- Asegurar CHECK de tema_ui de manera idempotente
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_usuarios_tema_ui'
  ) THEN
    ALTER TABLE usuarios
      ADD CONSTRAINT chk_usuarios_tema_ui CHECK (tema_ui IN ('dark', 'light'));
  END IF;
END $$;

-- 16. TOKENS DE AUTENTICACION (RESET_PASSWORD / VERIFY_EMAIL, solo hash SHA-256)
CREATE TABLE IF NOT EXISTS tokens_autenticacion (
    id SERIAL PRIMARY KEY,
    usuario_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    tipo VARCHAR(25) NOT NULL CHECK (tipo IN ('RESET_PASSWORD', 'VERIFY_EMAIL')),
    token_hash VARCHAR(128) UNIQUE NOT NULL,
    expira_en TIMESTAMPTZ NOT NULL,
    usado_en TIMESTAMPTZ,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tokens_auth_usuario_tipo
    ON tokens_autenticacion(usuario_id, tipo, creado_en DESC);

ALTER TABLE tokens_autenticacion ENABLE ROW LEVEL SECURITY;

-- 17. CREDENCIALES BIOMETRICAS FIDO2 / WEBAUTHN (PASSKEYS)
CREATE TABLE IF NOT EXISTS webauthn_credenciales (
    id SERIAL PRIMARY KEY,
    usuario_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    credential_id TEXT UNIQUE NOT NULL,
    public_key_b64 TEXT NOT NULL,
    counter BIGINT NOT NULL DEFAULT 0,
    transports_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    nombre_dispositivo VARCHAR(100),
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ultimo_uso_en TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_webauthn_cred_usuario
    ON webauthn_credenciales(usuario_id);

ALTER TABLE webauthn_credenciales ENABLE ROW LEVEL SECURITY;

-- 18. DESAFIOS EFIMEROS WEBAUTHN (ANTI-REPLAY 5 MIN)
CREATE TABLE IF NOT EXISTS webauthn_desafios (
    id SERIAL PRIMARY KEY,
    usuario_id INT REFERENCES usuarios(id) ON DELETE CASCADE,
    email_hint VARCHAR(150),
    tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('REGISTER', 'LOGIN')),
    challenge VARCHAR(255) UNIQUE NOT NULL,
    expira_en TIMESTAMPTZ NOT NULL,
    usado_en TIMESTAMPTZ,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_webauthn_desafios_expira
    ON webauthn_desafios(expira_en);

ALTER TABLE webauthn_desafios ENABLE ROW LEVEL SECURITY;

-- 19. SUSCRIPCIONES WEB PUSH VAPID
CREATE TABLE IF NOT EXISTS push_suscripciones (
    id SERIAL PRIMARY KEY,
    usuario_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    endpoint TEXT UNIQUE NOT NULL,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL,
    user_agent VARCHAR(255),
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_push_suscripciones_usuario
    ON push_suscripciones(usuario_id, activo);

ALTER TABLE push_suscripciones ENABLE ROW LEVEL SECURITY;
