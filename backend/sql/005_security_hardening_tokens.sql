-- ============================================================================
-- ENTRENHABITOS — HARDENING DE SEGURIDAD Y REVOCACION DE TOKENS JWT
-- Migracion 005: token_version en usuarios para invalidacion inmediata de sesiones
-- ============================================================================

ALTER TABLE usuarios
  ADD COLUMN IF NOT EXISTS token_version INT NOT NULL DEFAULT 1;
