-- ============================================================================
-- ENTRENHABITOS — EXPANSION DE TEMAS DE INTERFAZ NO GENERICOS (5 PALETAS)
-- Migracion 007: amplia chk_usuarios_tema_ui para soportar temas de marca
-- ============================================================================

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_usuarios_tema_ui'
  ) THEN
    ALTER TABLE usuarios DROP CONSTRAINT chk_usuarios_tema_ui;
  END IF;
  ALTER TABLE usuarios
    ADD CONSTRAINT chk_usuarios_tema_ui
    CHECK (tema_ui IN ('dark', 'light', 'cobalt', 'botanical', 'obsidian'));
END $$;
