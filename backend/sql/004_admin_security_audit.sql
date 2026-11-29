-- ============================================================================
-- ENTRENHABITOS — TORRE DE CONTROL ADMIN Y AUDITORIA DE SEGURIDAD
-- Migracion 004: logs_seguridad_auditoria + indices + RLS Fail-Closed
-- ============================================================================

-- 15. REGISTRO DE AUDITORIA DE SEGURIDAD Y EVENTOS DEL SISTEMA (401/403/429/5xx/ADMIN)
CREATE TABLE IF NOT EXISTS logs_seguridad_auditoria (
    id SERIAL PRIMARY KEY,
    nivel VARCHAR(15) NOT NULL CHECK (nivel IN ('INFO', 'WARN', 'ERROR', 'CRITICAL')),
    codigo_evento VARCHAR(60) NOT NULL,
    metodo VARCHAR(10) NOT NULL,
    ruta VARCHAR(200) NOT NULL,
    status_http INT NOT NULL,
    usuario_id INT REFERENCES usuarios(id) ON DELETE SET NULL,
    rol_actor VARCHAR(20),
    ip_origen VARCHAR(80),
    user_agent VARCHAR(255),
    detalle_sanitizado VARCHAR(500),
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_logs_seguridad_fecha
    ON logs_seguridad_auditoria(creado_en DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_logs_seguridad_status
    ON logs_seguridad_auditoria(status_http, creado_en DESC);

CREATE INDEX IF NOT EXISTS idx_logs_seguridad_codigo
    ON logs_seguridad_auditoria(codigo_evento, creado_en DESC);

-- SEGURIDAD: HABILITAR ROW LEVEL SECURITY (Exposicion 0 en PostgREST anon)
ALTER TABLE logs_seguridad_auditoria ENABLE ROW LEVEL SECURITY;
