# Historial Detallado de Cambios y Trazabilidad Cronológica — Entrenhábitos

> **Huso Horario:** Argentina (`GMT-3`)  
> **Última Actualización:** Domingo 29/11/2026 — 02:05 (`GMT-3`) · Versión `v2.5.0`  
> **Alcance:** Auditoría histórica completa y retroactiva desde el commit fundacional (`53ce874`, 22/10/2026) hasta la Oleada 1 (`v2.5.0`, 29/11/2026), documentando en cada hito **día, fecha, hora, lo agregado, lo modificado y lo eliminado/depurado**.

---

## 1. Línea de Tiempo Histórica Retroactiva (22/10/2026 → 29/11/2026)

### Jueves 22/10/2026 (`GMT-3`)
* **`00:53` — Commit `53ce874` (Fundación del Ecosistema `R1`–`R4` y `M1`–`M6`)**
  * **Agregado:** Documentación base (`PROJECT.md`, `README.md`, `TEST_INFRA.md`, `TEST_READY.md`, `R1` Diseño Conductual, `R2` SRS IEEE 830 con `RF-01..RF-18` y `RNF-01..RNF-06`, `R3` Roadmap), prototipo Zero-Build ES6+ (`index.html`, `css/styles.css`, `js/app.js`, `js/bundle.js`, `js/demo_data.js`, `js/rules_engine.js`, `js/store.js`), suite E2E (`tests/e2e_verification.mjs`, 43 pruebas) y bitácoras `.agents/teamwork/`.
  * **Trazabilidad:** `M1`–`M6`, `RF-01..RF-18`, `RNF-01..RNF-06`.
* **`01:05` — Commit `67f3d03` (`R5` Elicitación y Producto)**
  * **Agregado:** [`docs/R5_ELICITACION_Y_DESCUBRIMIENTO_PRODUCTO.md`](R5_ELICITACION_Y_DESCUBRIMIENTO_PRODUCTO.md) (18 preguntas de descubrimiento + Matriz de Decisiones + 6 ideas diferenciadoras).
  * **Modificado:** [`README.md`](../README.md) incorporando el enlace a `R5`.

### Jueves 05/11/2026 (`GMT-3`)
* **`21:24` — Commit `bb530fc` (Prototipo UX `v2.0` y Arquitectura `R6`)**
  * **Agregado:** [`docs/R6_ARQUITECTURA_TECNICA_REACT_SQL.md`](R6_ARQUITECTURA_TECNICA_REACT_SQL.md) (primer diseño técnico full-stack React + SQL).
  * **Modificado:** Animaciones UX, wizard de onboarding, batería de energía y anillos SVG en `index.html`, `css/styles.css`, `js/app.js`, `js/bundle.js`, `js/store.js` y `README.md`.
* **`21:37` — Commit `77d56b6` (Empaquetado Android APK + Manifest raíz)**
  * **Agregado:** `Entrenhabitos-Prototipo.apk`, `android-app/` (`AndroidManifest.xml`, `MainActivity.java`, `build_apk.ps1`) y `manifest.webmanifest` en raíz.
  * **Modificado:** Modo pantalla completa móvil en `index.html`, `css/styles.css`, `js/app.js`, `js/bundle.js`.
* **`21:58` — Commit `747d044` (Fix APK `v2.1.0` rutas Windows `aapt2`)**
  * **Agregado:** `android-app/prepare_assets.mjs` y bundle embebido `android-app/assets/index.html`.
  * **Modificado:** `Entrenhabitos-Prototipo.apk`, `MainActivity.java`, `build_apk.ps1`.
* **`21:58` — Commit `f1493ae` (Limpieza de artefactos intermedios Android)**
  * **Eliminado (del tracking Git):** `Entrenhabitos-Prototipo.apk.idsig` y artefactos compilados en `android-app/build/` (`.class`, `.dex`, `.apk` intermedios) movidos a `.gitignore`.
* **`23:20` — Commit `4168608` (Vista Dual Móvil Cliente + Coach `v2.2.0`)**
  * **Agregado / Modificado:** Vistas móviles nativas duales (Ideas A, B, C, D) y keystore persistente para `Entrenhabitos-Prototipo.apk`.

### Viernes 06/11/2026 (`GMT-3`)
* **`00:02` — Commit `d4e3fd1` (`R7` Guion de Entrevista al Cliente)**
  * **Agregado:** [`docs/R7_GUION_ENTREVISTA_CLIENTE_PROTOTIPO.md`](R7_GUION_ENTREVISTA_CLIENTE_PROTOTIPO.md) (validación con Lic. Mariano Cáceres `@entrenhabitos`).
  * **Modificado:** [`README.md`](../README.md).
* **`00:15` — Commit `e913685` (Entregables Imprimibles/Editables Entrevista)**
  * **Agregado:** `docs/Guion_Entrevista_Cliente_Entrenhabitos.pdf` y `.docx`.

### Sábado 28/11/2026 (`GMT-3`)
* **`16:39` — Commit `49f8d7b` (MVP Full-Stack Fase 1 Backend + Fase 2 Frontend Web PWA — `R8`)**
  * **Agregado:** Carpeta `backend/` completa (migración SQL `001` con 12 tablas RLS, semilla idempotente `002`, API Express + JWT + `scrypt`, servicios `authService`, `studentService`, `coachService`, `tests/api.e2e.test.mjs`), carpeta `frontend/` completa (React + Vite + Tailwind CSS + PWA `sw.js` + vistas Alumno/Coach) y [`docs/R8_FASE1_BACKEND_Y_FASE2_FRONTEND_WEB.md`](R8_FASE1_BACKEND_Y_FASE2_FRONTEND_WEB.md).
* **`17:12` — Commit `69c88b1` (Fase 3 Integración en Vivo Supabase Cloud + LAN Móvil)**
  * **Agregado:** `backend/tests/supabase.integration.test.mjs` (`4/4` PASS), script `iniciar_app.ps1`.
  * **Modificado:** CORS LAN dev y actualización de `R8` / `README.md`.
* **`20:44` — Commit `0ce959f` (Adaptador Serverless Netlify Functions)**
  * **Agregado:** [`netlify/functions/api.mjs`](../netlify/functions/api.mjs), [`backend/src/serverless.js`](../backend/src/serverless.js), [`netlify.toml`](../netlify.toml), iconos PNG PWA `frontend/public/icons/icon-192.png` y `icon-512.png`, y [`backend/tests/serverless.test.mjs`](../backend/tests/serverless.test.mjs).
* **`20:53` — Commit `a3a4921` (`R9` Cumplimiento Legal AR + Node 22 en Netlify)**
  * **Agregado:** [`docs/R9_CUMPLIMIENTO_LEGAL_AR_Y_CIBERSEGURIDAD.md`](R9_CUMPLIMIENTO_LEGAL_AR_Y_CIBERSEGURIDAD.md) y [`docs/R9_TEXTOS_LEGALES_LISTOS.md`](R9_TEXTOS_LEGALES_LISTOS.md).
  * **Modificado:** `netlify.toml` (`NODE_VERSION = "22"`).
* **`21:02` — Commit `8eb6195` (Fix Build Linux Netlify)**
  * **Modificado:** `netlify.toml` limpiando `package-lock.json` antes de instalar devDeps del frontend en Linux.
* **`21:10` — Commit `d5f90e1` (Fix `import.meta.url` en esbuild Netlify Functions)**
  * **Modificado:** [`backend/src/config/env.js`](../backend/src/config/env.js) con guarda `if (import.meta?.url)` y prioridad a `Netlify.env` (resolviendo `HTTP 502`).
* **`21:15` — Commit `eba6a3e` (Registro Beta Pública Netlify)**
  * **Modificado:** `README.md`, `R8` y `R9` documentando la URL pública `https://entrenhabitos-app.netlify.app`.
* **`22:22` — Commit `8051978` (Proceso 1: Centro de Confianza Legal AR, FAQ, Derechos ARCO y Navegación Móvil)**
  * **Agregado:** [`backend/sql/003_legal_compliance_arco.sql`](../backend/sql/003_legal_compliance_arco.sql) (tablas 13–14 con RLS), `legalService.js`, `legal.routes.js`, `legalContent.js`, [`TrustCenterModal.jsx`](../frontend/src/components/TrustCenterModal.jsx), [`docs/BITACORA_DESARROLLO.md`](BITACORA_DESARROLLO.md).
  * **Modificado:** Checkboxes legales sin pre-tildar en `LoginView.jsx`, tabs móviles superiores anti-badge Netlify en `StudentShell.jsx` y `CoachShell.jsx`.
* **`23:12` — Commit `12007d8` (Proceso 2: Torre Privada `ADMIN`, Aviso PWA Controlado y Trazabilidad Visual `R10`)**
  * **Agregado:** [`backend/sql/004_admin_security_audit.sql`](../backend/sql/004_admin_security_audit.sql) (tabla 15 `logs_seguridad_auditoria` con RLS), `auditService.js`, `adminService.js`, `admin.routes.js`, `ensureAdmin.js`, [`AdminShell.jsx`](../frontend/src/views/admin/AdminShell.jsx), [`useAppUpdate.js`](../frontend/src/hooks/useAppUpdate.js), [`UpdatePromptBanner.jsx`](../frontend/src/components/UpdatePromptBanner.jsx), [`docs/R10_TRAZABILIDAD_REQUERIMIENTOS_VS_SISTEMA.md`](R10_TRAZABILIDAD_REQUERIMIENTOS_VS_SISTEMA.md) y [`docs/visualizador_trazabilidad_entrenhabitos.html`](visualizador_trazabilidad_entrenhabitos.html).
  * **Modificado:** Eliminado `self.skipWaiting()` automático de [`frontend/public/sw.js`](../frontend/public/sw.js); emisión de `version.json` con `buildId` en [`frontend/vite.config.js`](../frontend/vite.config.js) y headers `no-cache` en `netlify.toml`.

### Domingo 29/11/2026 (`GMT-3`)
* **`00:24` — Commit `f7af596` (Documentación Completa de Base de Datos)**
  * **Agregado:** [`docs/ARQUITECTURA_BASE_DE_DATOS.md`](ARQUITECTURA_BASE_DE_DATOS.md) (`15/15` tablas RLS, `erDiagram`, diccionario, `14` índices).
  * **Modificado:** `.gitignore` (excluye dumps locales `supabase-schema-*.svg/.png`), `README.md`, `R6`.
* **`00:37` — Commit `2b3ede1` (Proceso 3: Auditoría Defensiva Local + Migración `005` + Hardening `SEC-01`..`SEC-10`)**
  * **Agregado:** [`backend/sql/005_security_hardening_tokens.sql`](../backend/sql/005_security_hardening_tokens.sql) (`token_version`), [`backend/src/middleware/rateLimit.js`](../backend/src/middleware/rateLimit.js), [`backend/tests/security.audit.test.mjs`](../backend/tests/security.audit.test.mjs) (`11/11` PASS), [`docs/R11_AUDITORIA_SEGURIDAD_Y_HARDENING.md`](R11_AUDITORIA_SEGURIDAD_Y_HARDENING.md).
  * **Modificado / Eliminado (Hardening):** Eliminado `.passthrough()` en `onboardingSchema` (pasado a `.strict()`); eliminada cláusula `OR u.coach_asignado_id IS NULL` para `COACH`; deshabilitado `x-powered-by`; ocultado `err.detail` SQL en producción; bajado límite JSON a `100kb`; fijado `HS256` en JWT; elevado mínimo de clave de 6 a `8` caracteres; endurecidos headers globales `/*` en `netlify.toml`.
* **`00:53` — Commit `a61453f` (Auditoría de Exposición de Credenciales `ADMIN`)**
  * **Modificado:** [`docs/BITACORA_DESARROLLO.md`](BITACORA_DESARROLLO.md) y [`docs/R11_AUDITORIA_SEGURIDAD_Y_HARDENING.md`](R11_AUDITORIA_SEGURIDAD_Y_HARDENING.md) verificando 0 fugas de `ADMIN_PASSWORD` y sugiriendo migración de `ADMIN_EMAIL` a correo privado.
* **`00:56` — Commit `5d46f6a` (Consolidación del Plan Operativo `ADMIN`)**
  * **Modificado:** Sección 8 de [`docs/BITACORA_DESARROLLO.md`](BITACORA_DESARROLLO.md) con la hoja de ruta de monitoreo, correo privado y reportes ejecutivos.
* **`02:05` — Release `v2.5.0` (Oleada 1 Completa + Simplificación UX + Trazabilidad Retroactiva)**
  * **Agregado (Backend y SQL):**
    * [`backend/sql/006_wave1_auth_profile_push_admin.sql`](../backend/sql/006_wave1_auth_profile_push_admin.sql): columnas `avatar_url`, `email_verificado`, `email_verificado_en`, `tema_ui` en `usuarios` + **4 nuevas tablas con RLS** (`tokens_autenticacion`, `webauthn_credenciales`, `webauthn_desafios`, `push_suscripciones`) → **19 tablas con 19/19 RLS**.
    * Dependencias backend: `@simplewebauthn/server` y `web-push`.
    * [`backend/src/services/emailService.js`](../backend/src/services/emailService.js): adaptador transaccional Resend con modo diferido seguro sin exponer tokens.
    * [`backend/src/services/webauthnService.js`](../backend/src/services/webauthnService.js) + [`backend/src/routes/webauthn.routes.js`](../backend/src/routes/webauthn.routes.js): registro y login biométrico FIDO2/Passkeys.
    * [`backend/src/services/pushService.js`](../backend/src/services/pushService.js) + [`backend/src/routes/push.routes.js`](../backend/src/routes/push.routes.js): Web Push VAPID (`/api/push/*`).
    * [`backend/src/services/dailyAuditService.js`](../backend/src/services/dailyAuditService.js) + [`netlify/functions/daily-audit.mjs`](../netlify/functions/daily-audit.mjs): Netlify Scheduled Function (`0 11 * * *` UTC / `08:00 ART`) de auditoría diaria.
    * Nuevos endpoints en `auth.routes.js`, `students.routes.js` (`move-to-wildcard`) y `admin.routes.js` (`executive-report`, `users`, `revoke-sessions`, `coach`, `status`, `export-report`).
  * **Agregado (Frontend `v2.5.0`, 0 librerías extra):**
    * [`frontend/src/data/avatars.js`](../frontend/src/data/avatars.js) y [`frontend/src/components/AvatarDisplay.jsx`](../frontend/src/components/AvatarDisplay.jsx): **20 avatares inclusivos y divertidos** en SVG JSX puro + soporte de foto de perfil recortada y comprimida en navegador a **WebP (`< 70 KB`)** vía [`frontend/src/utils/imageCompress.js`](../frontend/src/utils/imageCompress.js).
    * [`frontend/src/components/ProfileModal.jsx`](../frontend/src/components/ProfileModal.jsx): modal unificado con 3 pestañas (*Perfil*, *Cuenta*, *App*) para avatares/foto, cambio de clave, biometría WebAuthn, cierre remoto de otras sesiones, Modo Claro/Oscuro, Web Push e instalación PWA.
    * [`frontend/src/utils/calendarExport.js`](../frontend/src/utils/calendarExport.js): descarga universal `.ics` (RFC 5545) + botón directo Google Calendar en sesiones 1-a-1 (`ProgressView.jsx` y `CoachInterviewsView.jsx`).
    * [`frontend/src/components/MinimaTimerModal.jsx`](../frontend/src/components/MinimaTimerModal.jsx): temporizador con anillo SVG, audio suave opcional, WakeLock y registro en 1 toque.
    * [`frontend/src/utils/offlineQueue.js`](../frontend/src/utils/offlineQueue.js): cola offline `IndexedDB` (con fallback `localStorage`) + sincronización automática en [`StudentShell.jsx`](../frontend/src/views/student/StudentShell.jsx).
    * [`frontend/src/hooks/useTheme.js`](../frontend/src/hooks/useTheme.js), [`frontend/src/hooks/usePwaInstall.js`](../frontend/src/hooks/usePwaInstall.js), [`frontend/src/components/Skeleton.jsx`](../frontend/src/components/Skeleton.jsx), [`frontend/src/utils/webauthnClient.js`](../frontend/src/utils/webauthnClient.js) y [`frontend/src/utils/pushClient.js`](../frontend/src/utils/pushClient.js).
  * **Modificado:**
    * [`frontend/public/manifest.webmanifest`](../frontend/public/manifest.webmanifest): agregado `"id": "/"` y separación de `"purpose": "any"` y `"maskable"`.
    * [`frontend/public/sw.js`](../frontend/public/sw.js): soporte `push` y `notificationclick`.
    * [`frontend/src/index.css`](../frontend/src/index.css): `[data-theme="light"]`, micro-animaciones GPU ligeras (`.animate-fade-up`, `.animate-pop`, `.skeleton-shimmer`) y respeto a `prefers-reduced-motion`.
    * [`frontend/src/views/admin/AdminShell.jsx`](../frontend/src/views/admin/AdminShell.jsx): nueva pestaña **Reportes** con anomalías en vivo, distribución de barreras, semáforo SLA legal (`24h` / `10d`), exportación CSV/JSON anonimizada, gestión multi-coach y revocación de sesiones por usuario.
    * [`frontend/vite.config.js`](../frontend/vite.config.js), [`useAppUpdate.js`](../frontend/src/hooks/useAppUpdate.js), [`UpdatePromptBanner.jsx`](../frontend/src/components/UpdatePromptBanner.jsx): versión `2.5.0`, chequeo cada 5 min en pestaña visible y banner ultra conciso (*"Actualizar"* / *"Después"*).
  * **Eliminado / Simplificado en UI de Alumno y Acceso:**
    * Eliminada jerga técnica y académica innecesaria de [`LoginView.jsx`](../frontend/src/components/LoginView.jsx), [`HoyView.jsx`](../frontend/src/views/student/HoyView.jsx), [`PlanDualView.jsx`](../frontend/src/views/student/PlanDualView.jsx), [`CheckInView.jsx`](../frontend/src/views/student/CheckInView.jsx), [`ProgressView.jsx`](../frontend/src/views/student/ProgressView.jsx) y [`OnboardingView.jsx`](../frontend/src/views/student/OnboardingView.jsx) (*"PostgreSQL"*, *"Base de Datos"*, *"API Node.js"*, *"Sin APK"*, *"Regla R1"*, *"Motor Adaptativo"*, *"MTTR"*, *"Consistencia Resiliente"*, *"Gatillo"*, tarjeta de hipótesis académica en inicio), sustituyendo cargas por `<DashboardSkeleton />` y textos breves centrados en el usuario.
  * **Trazabilidad:** `SEC-11..SEC-14`, `E-11..E-19`, actualización de `RNF-03` y cierre de `M12`.
* **`17:15` — Paquete de Presentación al Cliente (`v2.5.0`), Trazabilidad Borrador ↔ App y Detalle Completo 19/19 Tablas RLS**
  * **Agregado:** [`docs/PRESENTACION_Y_PREGUNTAS_CLIENTE.md`](PRESENTACION_Y_PREGUNTAS_CLIENTE.md) (resumen sin tecnicismos de lo trabajado, lo vivo hoy mapeado 1 a 1 con `Borrador Marca Personal Entrenhábitos.pdf`, extras y por qué, mejoras futuras — aclarando que Huella/Face ID ya está disponible para probar — y 14 preguntas sencillas).
  * **Modificado:** [`docs/visualizador_trazabilidad_entrenhabitos.html`](visualizador_trazabilidad_entrenhabitos.html) actualizado a `v2.5.0` con 6 pestañas (Archify Vista Simple, Borrador vs. App 1 a 1, 16 Extras + Mejoras Futuras, **Las 19 Tablas Protegidas RLS** filtrables, Checklist interactivo de **14 Preguntas para el Cliente** y Auditoría `RF/RNF`).
  * **Modificado:** [`docs/ARQUITECTURA_BASE_DE_DATOS.md`](ARQUITECTURA_BASE_DE_DATOS.md) ampliado con guía en lenguaje simple de RLS y las 19 tablas, diagrama `erDiagram` 19/19 y diccionario columna por columna `3.16..3.19`; corregidas menciones de `15`→`19` tablas en [`docs/R10_TRAZABILIDAD_REQUERIMIENTOS_VS_SISTEMA.md`](R10_TRAZABILIDAD_REQUERIMIENTOS_VS_SISTEMA.md) y [`README.md`](../README.md).
  * **Decisiones Registradas en [`docs/BITACORA_DESARROLLO.md`](BITACORA_DESARROLLO.md):** Conservar perfiles demo y login actual hasta presentar al cliente (posponiendo su limpieza); posponer proveedor de correos automáticos hasta tener dominio propio; iniciar diseño visual de avatares DiceBear con saludo/flexión fitness, transiciones fluidas entre pantallas/temas y análisis de paletas no genéricas.
* **`18:20` — Release `v2.6.0` (DiceBear Inclusivo + Saludo Flexión 💪, 5 Temas de Marca, Transiciones Fluidas, Bienvenida, 404 y Costos Multimedia)**
  * **Agregado (Frontend y SQL):**
    * Paquetes `@dicebear/core` y 5 estilos (`avataaars`, `micah`, `adventurer`, `lorelei`, `bottts`) en [`frontend/package.json`](../frontend/package.json).
    * [`backend/sql/007_ui_themes_expansion.sql`](../backend/sql/007_ui_themes_expansion.sql) (amplía `chk_usuarios_tema_ui` a 5 paletas en Supabase + PGlite).
    * [`frontend/src/data/themes.js`](../frontend/src/data/themes.js), [`frontend/src/hooks/useAnimatedOpen.js`](../frontend/src/hooks/useAnimatedOpen.js), [`frontend/src/hooks/useDirectionalTab.js`](../frontend/src/hooks/useDirectionalTab.js) y [`frontend/src/components/WelcomeGreetingBanner.jsx`](../frontend/src/components/WelcomeGreetingBanner.jsx).
  * **Modificado:**
    * [`avatars.js`](../frontend/src/data/avatars.js) y [`AvatarDisplay.jsx`](../frontend/src/components/AvatarDisplay.jsx): avatares DiceBear curados + generador multi-estilo + badge animado de flexión de brazo fitness; [`ProfileModal.jsx`](../frontend/src/components/ProfileModal.jsx) con Selfie (`capture="user"`), Galería y selector visual de 5 temas.
    * [`index.css`](../frontend/src/index.css) y [`useTheme.js`](../frontend/src/hooks/useTheme.js): 5 sistemas cromáticos completos (`dark`, `light`, `cobalt`, `botanical`, `obsidian`) + transición circular ViewTransition / `.theme-transitioning`.
    * [`App.jsx`](../frontend/src/App.jsx), [`Skeleton.jsx`](../frontend/src/components/Skeleton.jsx), [`StudentShell.jsx`](../frontend/src/views/student/StudentShell.jsx), [`CoachShell.jsx`](../frontend/src/views/coach/CoachShell.jsx), [`CoachDashboardView.jsx`](../frontend/src/views/coach/CoachDashboardView.jsx), [`CoachDossierView.jsx`](../frontend/src/views/coach/CoachDossierView.jsx), [`AdminShell.jsx`](../frontend/src/views/admin/AdminShell.jsx), modales (`DemoSwitcherModal`, `TrustCenterModal`, `MinimaTimerModal`) y [`vite.config.js`](../frontend/vite.config.js) (`v2.6.0`): transiciones direccionales, skeleton al cambiar de alumno, saludo animado al entrar/registrarse y página 404.
    * [`auth.routes.js`](../backend/src/routes/auth.routes.js), [`authService.js`](../backend/src/services/authService.js), [`migrate.js`](../backend/src/db/migrate.js), [`serverLocal.js`](../backend/src/serverLocal.js), tests y docs (`PRESENTACION_Y_PREGUNTAS_CLIENTE.md`, `visualizador_trazabilidad_entrenhabitos.html`, `ARQUITECTURA_BASE_DE_DATOS.md`, `BITACORA_DESARROLLO.md`, `README.md`) con tabla estimada de costos para futuras cápsulas de audio/video 45s y preguntas actualizadas sin tecnicismos.
