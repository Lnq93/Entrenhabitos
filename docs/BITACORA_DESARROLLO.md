# Bitácora Cronológica de Desarrollo y Continuidad — Entrenhábitos

> Registro técnico y estratégico en tiempo real (GMT-3 Argentina) que documenta decisiones de arquitectura, despliegues en nube, cumplimiento legal argentino y **lecciones verificadas listas para integrar en [`Guia_Ingenieria_IA`](../../Guia_Ingenieria_IA/README.md)**.

---

## Cronología Reciente (28/11/2026 — GMT-3)

### 1. Despliegue Beta Público en Netlify + Supabase Cloud + Higiene de Secretos
* **Objetivo:** Compartir una URL HTTPS estable e instalable como PWA (`https://entrenhabitos-app.netlify.app`) para pruebas reales del cliente sin depender de PC encendida ni APK.
* **Hallazgo crítico #1 (`import.meta.url` en Netlify Functions):** Netlify compila las Functions con `esbuild` en formato CommonJS (`/var/task/netlify/functions/api.js`), lo que deja `import.meta.url === undefined` y provocaba `HTTP 502` en `/api/health`.
  * **Solución:** En [`backend/src/config/env.js`](../backend/src/config/env.js), reemplazar la lectura directa por `resolveLocalEnvPath()` protegida con `if (import.meta?.url)` y omitir la carga de `.env` en disco cuando `NETLIFY` / `AWS_LAMBDA_FUNCTION_NAME` / `globalThis.Netlify` está presente.
* **Hallazgo crítico #2 (Empaquetado de `@netlify/mcp`):** La herramienta de subida directa solo excluye `node_modules/**` y `.env` en la raíz del proyecto, por lo que empaquetaría `backend/.env` o `backend/node_modules` si se ejecuta desde la raíz.
  * **Solución:** Exportar siempre `HEAD` de Git a una carpeta limpia temporal mediante `git checkout-index -a -f --prefix="<staging>\"`, confirmar `CLEAN_HAS_ENV=False` y desplegar desde allí. Como medida preventiva ante los intentos fallidos iniciales, se rotó la contraseña de Supabase, se actualizó `DATABASE_URL` y `JWT_SECRET` en Netlify Environment Settings y se redesplegó (`deployId: 6b0b773d93c6a98a15a81d6e`).
* **Visibilidad pública para pruebas externas:** Se desactivó `requiresSSOTeamLogin` vía API de proyecto Netlify para que cualquier alumno o entrenador pruebe la URL sin tener cuenta en Netlify.

### 2. Decisión de Hosting (Netlify vs. Supabase) y Adaptación Móvil de Pantallas
* **Pregunta arquitectónica resuelta:** *¿Si Supabase funciona al 100%, seguimos necesitando Netlify?*
  * **Sí, cumplen roles distintos:** Supabase provee PostgreSQL y capa de datos en la nube (`sa-east-1`), pero hace falta un servidor que entregue el frontend estático (`frontend/dist`) por HTTPS y ejecute la API Express serverless (`rulesEngine`, JWT, `scrypt`, RBAC y ARCO) para jamás exponer la clave de base de datos en el navegador.
  * Netlify hoy cubre ambas capas gratis en etapa beta; en el futuro puede mantenerse (en plan sin badge o con dominio propio), migrarse a Vercel/Cloudflare Workers, o convertirse en app nativa (Flutter / React Native) conectada a API cloud.
* **Adaptación UI en móvil (`StudentShell.jsx`, `CoachShell.jsx`, `TrustCenterModal.jsx`, `LoginView.jsx`):**
  * En teléfonos pequeños, el plan gratuito de Netlify inyecta la pastilla flotante **`Powered by Netlify`** en la esquina inferior derecha, tapando las pestañas del extremo derecho de la barra inferior.
  * **Solución implementada:** En vista móvil (`< md`), la barra de navegación con pestañas pasó a formar un **header sticky unificado en la parte superior** (debajo de la cabecera de perfil), dejando además aire inferior (`pb-16` / `pb-20` en login y modales) para que ningún botón, tarjeta o pestaña quede obstruido.

### 3. Proceso 1 de Blindaje: Cumplimiento Legal Argentino, Centro de Confianza, FAQ y Derechos ARCO
Implementado de extremo a extremo siguiendo el mapa normativo de [`docs/R9_CUMPLIMIENTO_LEGAL_AR_Y_CIBERSEGURIDAD.md`](R9_CUMPLIMIENTO_LEGAL_AR_Y_CIBERSEGURIDAD.md):

1. **Base de Datos (`backend/sql/003_legal_compliance_arco.sql` aplicada en PGlite + Supabase Cloud):**
   * `consentimientos_legales` (con RLS): registra versión legal (`1.0.0-AR`), aceptación de términos/apto físico, consentimiento de datos sensibles (Art. 7 Ley 25.326), transferencia internacional (Art. 12), preferencia de comunicaciones, IP origen, User-Agent y marca UTC.
   * `solicitudes_arco_arrepentimiento` (con RLS): audita cada trámite con `codigo_tramite` único (`ARCO-ACC`, `ARCO-REC`, `ARCO-DEL`, `ARCO-OPO`, `ARREP`, `CONS`) y timestamp UTC.
2. **Backend (`legalContent.js`, `legalService.js`, `legal.routes.js`, `auth.routes.js`, `authService.js`):**
   * `GET /api/legal/documents`: sirve sin login la Política B2C, el Anexo B2B para gimnasios/empresas (Art. 25), Términos y Deslinde Médico (Leyes 23.277 / 26.529 / 26.657), Leyenda Obligatoria AAIP, explicación de ARCO y 10 Preguntas Frecuentes (FAQ).
   * `POST /api/auth/register`: exige obligatoriamente `aceptoTerminos === true` y `aceptoDatosSensibles === true` (validación Zod + guarda de servicio `LEGAL_CONSENT_REQUIRED`) y guarda la trazabilidad inicial en `consentimientos_legales`.
   * `POST /api/legal/arrepentimiento`: endpoint público sin login (Ley 24.240 / CCyCN Art. 1110 / Res. 424/2020) para solicitudes de baja en 10 días y consultas legales.
   * Endpoints autenticados ARCO: `GET /api/legal/my-privacy`, `PATCH /api/legal/my-privacy/preferences` (**Oposición**), `GET /api/legal/my-data/export` (**Acceso JSON sin `password_hash`**), `PATCH /api/legal/my-data/rectify` (**Rectificación**) y `DELETE /api/legal/my-account` (**Supresión física irreversible en cascada** + anonimización previa de email/nombre en solicitudes históricas bajo Res. AAIP 47/2018; protege cuentas demo compartidas con `403 DEMO_ACCOUNT_PROTECTED`).
3. **Frontend (`TrustCenterModal.jsx`, `LoginView.jsx`, `App.jsx`, `StudentShell.jsx`, `CoachShell.jsx`):**
   * **Centro de Confianza Legal y Derechos ARCO** con 5 pestañas: Privacidad (conmutador B2C / B2B + leyenda AAIP), Términos y Deslinde, FAQ con buscador y formulario de consulta, Derechos ARCO interactivos en vivo y Botón de Arrepentimiento.
   * Accesible directamente mediante rutas públicas `/privacidad`, `/terminos`, `/faq`, `/arco`, `/arrepentimiento` (y desde el footer de login o botón de escudo en Alumno/Coach).
   * En el formulario de creación de cuenta (`Nuevo Alumno`), los dos checkboxes obligatorios permanecen **sin pre-tildar** por diseño legal.

### 4. Proceso 2: Módulo Privado `ADMIN` («Torre de Control y Seguridad») y Aviso Controlado de Actualización PWA
1. **Esquema SQL (`backend/sql/004_admin_security_audit.sql` — `15` tablas con RLS en Supabase Cloud y PGlite):**
   * Tabla `logs_seguridad_auditoria` con índices por fecha, status HTTP y código de evento, protegida con `ENABLE ROW LEVEL SECURITY`.
2. **Auditoría Determinista y API Privada (`auditService.js`, `errorHandler.js`, `adminService.js`, `admin.routes.js`, `ensureAdmin.js`):**
   * `createErrorHandler(db)` persiste de manera síncrona (`await`) eventos `401` (`LOGIN_FAILED` / `UNAUTHORIZED_ACCESS`), `403` (`RBAC_FORBIDDEN`), `429` (`RATE_LIMITED`) y `>= 500` antes de responder JSON (compatibilidad serverless garantizada).
   * `loginWithCredentials` audita inicios exitosos `ADMIN_LOGIN` sin almacenar contraseñas ni tokens en los detalles.
   * Endpoints protegidos globalmente por `requireRole('ADMIN')`: `GET /api/admin/telemetry` (latencia `ms`, conteos de usuarios/riesgo/actividad y verificación en vivo de `pg_tables` `rowsecurity`), `GET /api/admin/security-logs`, `GET /api/admin/legal-audit`, `PATCH /api/admin/legal-requests/:id` (al reabrir limpia `resuelto_en = NULL`) y `PATCH /api/admin/me/password`.
   * Cuenta `admin_principal` (`admin@entrenhabitos.app`, `es_demo = FALSE`) aprovisionada vía `npm.cmd run db:admin` con clave generada fuera de Git y ausente del listado demo público.
3. **Sistema de Aviso de Actualización PWA («Instalar ahora» / «Luego»):**
   * [`frontend/public/sw.js`](../frontend/public/sw.js) elimina `self.skipWaiting()` automático en `install` y responde únicamente al mensaje explícito `SKIP_WAITING` del usuario, sin cachear `/api/`, `/version.json` ni `/sw.js`.
   * [`frontend/vite.config.js`](../frontend/vite.config.js) emite `dist/version.json` con `buildId` por compilación e inyecta ese `buildId` en `dist/sw.js`; [`netlify.toml`](../netlify.toml) aplica `Cache-Control = "no-cache, no-store, must-revalidate"` a ambos archivos.
   * [`useAppUpdate.js`](../frontend/src/hooks/useAppUpdate.js) + [`UpdatePromptBanner.jsx`](../frontend/src/components/UpdatePromptBanner.jsx) notifican cuando hay versión nueva al abrir o volver a la app: **«Instalar ahora»** actualiza limpiando caché y recargando sin perder el JWT en `localStorage`, mientras **«Luego»** pospone el aviso en `sessionStorage`.
4. **Consola Web [`AdminShell.jsx`](../frontend/src/views/admin/AdminShell.jsx):**
   * 4 pestañas (*Telemetría*, *Seguridad*, *Auditoría ARCO*, *Acceso Admin*) + navegación superior en móviles + alternancia controlada hacia *Panel Coach* con botón de retorno.

### 5. Trazabilidad Visual Completa Requerimientos ↔ Sistema Real (`R10`)
* Creados [`docs/R10_TRAZABILIDAD_REQUERIMIENTOS_VS_SISTEMA.md`](R10_TRAZABILIDAD_REQUERIMIENTOS_VS_SISTEMA.md) (mapa Mermaid, cruce de los 5 pilares del cliente, matriz `RF-01..RF-18` y `RNF-01..RNF-06`, guía visual pantalla por pantalla y listado de 10 extras implementados fuera del SRS) y [`docs/visualizador_trazabilidad_entrenhabitos.html`](visualizador_trazabilidad_entrenhabitos.html) (Archify interactivo con pestaña inicial en lenguaje simple sin tecnicismos para reuniones con el cliente).

---

## Cronología Reciente (29/11/2026 — GMT-3)

### 6. Documentación Completa de Base de Datos y Sincronización Previa en GitHub
* **Objetivo cumplido antes de iniciar la etapa de seguridad:** Dejar actualizada y versionada en GitHub toda la arquitectura relacional vigente en PostgreSQL 17 / Supabase.
* **Entregables:**
  * [`docs/ARQUITECTURA_BASE_DE_DATOS.md`](ARQUITECTURA_BASE_DE_DATOS.md): Diagrama `erDiagram` completo de las **15 tablas**, diccionario detallado columna por columna, matriz de **14 índices**, política **RLS Fail-Closed (15/15)**, cascada de supresión ARCO y ciclo de migraciones.
  * Actualización cruzada en [`docs/R6_ARQUITECTURA_TECNICA_REACT_SQL.md`](R6_ARQUITECTURA_TECNICA_REACT_SQL.md), [`README.md`](../README.md) y regla en [`.gitignore`](../.gitignore) para excluir exports crudos `supabase-schema-*.svg/.png`.

### 7. Proceso 3: Auditoría Defensiva Local, Migración `005` y Hardening OWASP API (`SEC-01`..`SEC-10`)
* **Enfoque operativo:** Análisis ético con mentalidad ofensiva ejecutado **exclusivamente** en entorno local controlado (`127.0.0.1` + `@electric-sql/pglite`), sin tocar infraestructura externa.
* **Hallazgos reales detectados, remediados y registrados en [`docs/R11_AUDITORIA_SEGURIDAD_Y_HARDENING.md`](R11_AUDITORIA_SEGURIDAD_Y_HARDENING.md):**
  1. **`SEC-01` (Revocación real de JWT):** Nueva migración [`backend/sql/005_security_hardening_tokens.sql`](../backend/sql/005_security_hardening_tokens.sql) añadiendo `token_version` en `usuarios` + middleware [`createRequireAuth(db)`](../backend/src/middleware/auth.js) + incremento atómico al rotar contraseña `ADMIN` y refresco transparente del token en [`AdminShell.jsx`](../frontend/src/views/admin/AdminShell.jsx).
  2. **`SEC-02` & `SEC-03` (`JWT_SECRET` y algoritmo):** `assertSafeJwtSecret()` Fail-Closed en producción (`>= 32` chars) en [`env.js`](../backend/src/config/env.js) y fijación explícita `HS256` al firmar y verificar JWT.
  3. **`SEC-04` (Rate Limiting):** Middleware [`rateLimit.js`](../backend/src/middleware/rateLimit.js) en `/api` global, `/api/auth/login`, `/api/auth/register` y `/api/legal/arrepentimiento`, registrando `429 RATE_LIMITED` en `logs_seguridad_auditoria`.
  4. **`SEC-05` (Aislamiento Multi-Tenant estricto):** Eliminación de `coach_asignado_id IS NULL` para coaches comunes en `auth.js` y `coachService.js`; mantenimiento de vista global solo para `ADMIN`.
  5. **`SEC-06`, `SEC-07`, `SEC-08`, `SEC-09` y `SEC-10`:** Eliminación de `.passthrough()` en `onboardingSchema`, acotamiento de `prescriptionSchema.payload`, límite JSON `100kb` (`413`), headers endurecidos en `helmet` y `netlify.toml`, ocultamiento de `err.detail` SQL en `production`, mitigación de enumeración temporal con `DUMMY_PASSWORD_HASH`, kill-switch `ENABLE_DEMO_MODE` + `rol != 'ADMIN'` en demo-login, contraseña mínima de 8 caracteres y auditoría estática XSS (`0` sinks peligrosos en `frontend/src`).
* **Suite Defensiva Automatizada:** [`backend/tests/security.audit.test.mjs`](../backend/tests/security.audit.test.mjs) (`npm.cmd --prefix backend run test:security`) con **11/11 PASS**.

### 8. Auditoría de Credenciales `ADMIN` y Hoja de Ruta de Automatización Operativa
* **Verificación de resguardo de credenciales `ADMIN` (29/11/2026):**
  * **Contraseña (`ADMIN_PASSWORD`, 24 caracteres):** **100% resguardada (`0` apariciones)** en archivos versionados en Git, historial de commits (`git log -S`), bundle `frontend/dist/` y endpoint público `/api/auth/demo-accounts`. Reside únicamente en [`backend/.env`](../backend/.env) (ignorado en `.gitignore`) y como hash `scrypt` en Supabase.
  * **Correo (`ADMIN_EMAIL`):** Ausente por completo en `frontend/dist/` y en la API pública (`/api/auth/demo-accounts` devuelve `adminRoleInPublicApi = false`). No obstante, el identificador por defecto (`admin@entrenhabitos.app`) figura actualmente en 5 archivos versionados en GitHub ([`backend/src/config/env.js`](../backend/src/config/env.js), [`backend/src/db/ensureAdmin.js`](../backend/src/db/ensureAdmin.js), [`backend/tests/api.e2e.test.mjs`](../backend/tests/api.e2e.test.mjs), [`backend/tests/security.audit.test.mjs`](../backend/tests/security.audit.test.mjs) y esta Bitácora).
  * **Sugerencia pendiente de implementación:** Al pasar a producción o si el repositorio permanece público en GitHub, migrar `ADMIN_EMAIL` hacia una dirección privada exclusiva configurada únicamente en `backend/.env` + Supabase (vía `npm.cmd --prefix backend run db:admin`), retirando el correo operativo real y el fallback predecible de los archivos versionados en Git.
* **Plan Acordado para Mañana (Hoja de Ruta Módulo `ADMIN`, 29–30/11/2026):**
  1. **Monitoreo Programado y Cron Mail:** Configurar chequeo diario con `/schedule` + una **Netlify Scheduled Function** 24/7 que audite PostgreSQL/RLS, eventos de seguridad y vencimientos ARCO enviando resumen automático por correo.
  2. **Privacidad de Acceso `ADMIN_EMAIL`:** Migrar el correo de administrador a una casilla privada exclusiva en `backend/.env` + Supabase (`db:admin`) para recibir alertas operativas y retirar el identificador administrativo por defecto de GitHub (`env.js`, `ensureAdmin.js`, tests y docs).
  3. **Alertas en Tiempo Real + Panel de Reportes Ejecutivos (`AdminShell`):**
     * Detección inmediata ante ráfagas anómalas de `401` / `403` / `429` / `5xx` (alertas por correo/webhook).
     * Panel ejecutivo automatizado combinando adherencia global, *TSVM*, *MTTR*, distribución de barreras `B1`–`B5` y postura de seguridad.
  4. **Mejoras Complementarias Propuestas para `ADMIN`:**
     * *Botón "Revocar sesiones"*: incrementar `token_version` por usuario (o global `ADMIN`) con un clic desde `AdminShell`.
     * *Gestión multi-coach*: alta/suspensión de coaches y reasignación de `coach_asignado_id` respetando el aislamiento `SEC-05`.
     * *Exportación ejecutiva y vencimientos legales*: descarga CSV/JSON anonimizada de adherencia + semáforo de plazos ARCO (10 días) y Arrepentimiento (24 h).
     * *Interruptor de Modo Demo (`ENABLE_DEMO_MODE`)* y verificación del plugin Gmail para notificaciones automáticas.

---

## Recetas Probadas Listas para Sumar a `Guia_Ingenieria_IA`

> Bloques preparados con el estándar de [`Guia_Ingenieria_IA/docs/BITACORA_Y_PROMPTS.md`](../../Guia_Ingenieria_IA/docs/BITACORA_Y_PROMPTS.md) (*En Criollo + Término Técnico + Qué Error Evita*) para incorporarlos al manual cuando continuemos con ese repositorio:

1. **Despliegue limpio con `@netlify/mcp` sin filtrar `.env` internos**
   * *En criollo:* Antes de subir la carpeta a Netlify, copiá solo los archivos que están en Git a una carpeta limpia temporal y subí desde ahí.
   * *Término técnico:* Staging limpio vía `git checkout-index -a -f --prefix=...` verificando ausencia de `backend/.env` y `node_modules/`.
   * *Qué error evita:* Subir por accidente archivos `.env` de subcarpetas o binarios pesados de Windows que rompen el build en Linux y exponen claves.
2. **Backend Express en Netlify Functions con ES Modules**
   * *En criollo:* Cuando subís tu servidor Node a Netlify, el empaquetador cambia el formato interno del código y puede dejar indefinida la ruta del archivo `.env`. Hay que poner un salvavidas en código.
   * *Término técnico:* Guarda `if (import.meta?.url)` en `config/env.js` y salto de `dotenv` cuando corre bajo `NETLIFY` / `AWS_LAMBDA_FUNCTION_NAME`, priorizando `Netlify.env`.
   * *Qué error evita:* Error `HTTP 502` (`ERR_INVALID_ARG_TYPE` en `fileURLToPath`) apenas la función serverless arranca en producción.
3. **¿Supabase solo o Supabase + Netlify? + Esquive del badge móvil**
   * *En criollo:* Supabase es tu bóveda/base de datos; Netlify (o Vercel/Cloudflare) es el local comercial visible que atiende al público y esconde tu llave maestra. En celulares, evitá poner botones abajo a la derecha si el hosting gratis muestra un cartelito flotante ahí.
   * *Término técnico:* Separación de responsabilidades BaaS (PostgreSQL + RLS) vs. Hosting SPA + Serverless API (`serverless-http`); navegación móvil en cabecera sticky superior + padding inferior (`pb-16`).
   * *Qué error evita:* Intentar hablar directo desde el navegador a PostgreSQL exponiendo secretos, o perder clics en celulares debajo del badge *"Powered by Netlify"*.
4. **Centro de Confianza Legal AR y Derechos ARCO Autogestionados**
   * *En criollo:* Si tu app guarda datos de energía, salud o hábitos en Argentina, necesitás casillas de permiso sin pre-tildar, explicar si los servidores están afuera (ej. Brasil/EE. UU.), Botón de Arrepentimiento sin login y botones reales para que el usuario baje, corrija o borre sus datos.
   * *Término técnico:* Cumplimiento Ley N° 25.326 (Arts. 2, 7, 12, 14, 16, 25), Res. AAIP 47/2018 y Ley 24.240 / Res. 424/2020 mediante tabla inmutable `consentimientos_legales`, exportación JSON sin `password_hash` y borrado en cascada con anonimización de comprobantes históricos.
   * *Qué error evita:* Demoras legales o reclamos ante AAIP / Defensa del Consumidor y aparición de correos personales residuales después de borrar una cuenta.
5. **Torre de Control Privada `ADMIN` con Auditoría Síncrona Serverless**
   * *En criollo:* Guardá los intentos fallidos de ingreso y bloqueos de permiso antes de contestarle al atacante, en un panel oculto que jamás aparezca entre las cuentas demo.
   * *Término técnico:* Middleware `async createErrorHandler(db)` ejecutando `await recordSecurityEvent(db, ...)` antes de `res.status(...).json(...)` sobre tabla `logs_seguridad_auditoria` con `RLS`, más rutas protegidas `requireRole('ADMIN')`.
   * *Qué error evita:* Que las funciones serverless congelen eventos post-respuesta antes de grabarlos en PostgreSQL o que cuentas demo expongan privilegios administrativos.
6. **Aviso de Actualización PWA Sin Sorpresas («Instalar ahora / Luego»)**
   * *En criollo:* No recargues la app de golpe mientras la persona está entrenando o cargando datos: avisale arriba cuando haya cambios y dejala elegir «Instalar ahora» o «Luego».
   * *Término técnico:* Service Worker sin `self.skipWaiting()` automático en `install`, emisión de `version.json` con `buildId` por compilación Vite, headers `no-cache` en hosting y transición controlada vía `postMessage({ type: 'SKIP_WAITING' })`.
   * *Qué error evita:* Pérdida de pantallas a mitad de uso y caché vieja atrapada en teléfonos Android/iOS tras un nuevo deploy.
7. **Revocación Inmediata de Sesiones JWT con `token_version`**
   * *En criollo:* Si cambias tu contraseña o das de baja tu cuenta, el pase viejo que ya estaba emitido tiene que dejar de servir en el segundo cero, sin esperar a que venza en 7 días.
   * *Término técnico:* Columna `token_version` en `usuarios` embebida en el claim `tv` del JWT (`HS256`), validada junto con `activo = TRUE` en middleware `createRequireAuth(db)` e incrementada atómicamente al rotar contraseña.
   * *Qué error evita:* Sesiones zombis de atacantes o cuentas eliminadas por ARCO que siguen operando con tokens antiguos todavía vigentes por firma.
8. **Rate Limiter Ligero en Express 5 Conectado a Auditoría en Base de Datos**
   * *En criollo:* Si alguien prueba muchas claves seguidas o intenta inundar formularios públicos, el servidor le pone un freno temporal y además anota el bloqueo para que el administrador lo vea.
   * *Término técnico:* Ventana fija en memoria por IP (`X-RateLimit-*` + `Retry-After`) que delega un `AppError(429, 'RATE_LIMITED')` al middleware global `createErrorHandler(db)` para persistencia síncrona antes de responder.
   * *Qué error evita:* Ataques de fuerza bruta sobre login o saturación de tablas públicas sin dejar rastro forense ni requerir infraestructura externa adicional en etapa MVP.
9. **Aislamiento Multi-Tenant Estricto sin Comodín `IS NULL`**
   * *En criollo:* En sistemas donde varios entrenadores comparten plataforma, un usuario común jamás debería ver alumnos que todavía no tienen dueño asignado; solo el administrador supervisa todo.
   * *Término técnico:* Clausula explícita `coach_asignado_id = $1` (sin `OR coach_asignado_id IS NULL`) para rol `COACH`, separando privilegios de lectura global exclusivamente mediante `actorRole === 'ADMIN'`.
   * *Qué error evita:* Fugas horizontales IDOR entre entrenadores o exposición involuntaria de registros huérfanos en plataformas B2B2C.

---

## Prompts de Continuidad para Próximas Sesiones

### Prompt — Proceso 2: Módulo Privado `ADMIN` ("Torre de Control y Seguridad") ✅ COMPLETADO (28/11/2026)

### Prompt — Proceso 3: Auditoría de Seguridad Local y Hardening OWASP API ✅ COMPLETADO (29/11/2026)

### Prompt — Sesión de Mañana: Automatización Cron Mail, Correo Privado `ADMIN` y Reportes Ejecutivos
> *"Siguiendo el Plan Acordado de `docs/BITACORA_DESARROLLO.md` (Sección 8): (1) creá un chequeo diario `/schedule` + una Netlify Scheduled Function (`cron mail`) que monitoree salud DB, `15/15` RLS, picos de `401`/`403`/`429`/`5xx` y vencimientos ARCO; (2) cambiá `ADMIN_EMAIL` a mi correo privado exclusivo en `backend/.env` + Supabase (`db:admin`) retirando el identificador real de GitHub; (3) sumá alertas en tiempo real ante anomalías y el Panel de Reportes Ejecutivos en `AdminShell.jsx` (adherencia global + seguridad, revocación rápida vía `token_version`, gestión de coaches y exportación CSV/JSON). Cuando pasemos a lanzamiento comercial, ejecutá también `ENABLE_DEMO_MODE=false`, rotación/marcado secreto de `JWT_SECRET` y evaluación de cookies `HttpOnly`."*
