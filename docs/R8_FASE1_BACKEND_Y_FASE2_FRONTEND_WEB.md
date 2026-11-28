# R8 — Arquitectura de Producción MVP: Fase 1 (Backend Supabase/Node.js) y Fase 2 (Frontend Web Adaptativo PWA)

**Proyecto:** Entrenhábitos — Ecosistema de Adherencia y Coaching 1-a-1  
**Estado:** Fase 1 y Fase 2 completadas y verificadas  
**Repositorio:** `https://github.com/Lnq93/Entrenhabitos`

---

## 1. Modelo de Seguridad en 4 Capas

El sistema fue diseñado para operar con exposición mínima de credenciales y aislamiento estricto por rol:

1. **Capa 1 — Protección de Secretos Locales y Repositorio:**
   - Todo archivo de credenciales (`.env`, `backend/.env`, `frontend/.env`), dependencias (`node_modules/`), compilaciones (`frontend/dist/`) y descargas accidentales (`*Supabase.html`, `*Supabase_files/`, `~$*`) está bloqueado en `.gitignore`.
   - `backend/.env` jamás se versiona; solo se versiona la plantilla vacía `backend/.env.example`.
2. **Capa 2 — Frontend Web Zero-Secrets:**
   - La aplicación React (`frontend/`) nunca importa ni contiene `DATABASE_URL`, `JWT_SECRET` ni claves privadas de administrador (`service_role`).
   - Toda comunicación viaja exclusivamente contra nuestra API REST en Node.js bajo `/api/*` (`frontend/src/api/client.js`).
3. **Capa 3 — Aislamiento en Base de Datos (Supabase PostgreSQL + RLS Fail-Closed):**
   - El proyecto dedicado `Entrenhabitos` (`ymmlvcnylsnfahnbkmbi`, región `sa-east-1`) tiene **Row Level Security (`ENABLE ROW LEVEL SECURITY`) activado en las 12 tablas** sin políticas públicas permisivas para el rol `anon`.
   - Cualquier consulta directa con la clave pública al endpoint Data API de Supabase queda denegada por defecto; solo la API Node.js conectada mediante el pool PostgreSQL autenticado accede a las tablas.
4. **Capa 4 — Seguridad de API, Contraseñas y RBAC (`backend/`):**
   - **Contraseñas:** Hash criptográfico `scrypt` con *salt* aleatorio de 16 bytes y verificación en tiempo constante (`crypto.timingSafeEqual` en `backend/src/utils/password.js`).
   - **Sesiones JWT:** Tokens firmados con `HS256` (`7d`) y validación en cada petición protegida (`requireAuth`).
   - **RBAC Estricto (`requireRole` y `requireStudentAccess`):** Un alumno únicamente puede consultar o mutar su propio expediente; un `ALUMNO` que intenta acceder a `/api/coach/*` o al expediente de otro alumno recibe `HTTP 403 FORBIDDEN`.
   - **Búsqueda Fail-Closed & Invariantes:** Los filtros sanitizados vacíos retornan `[]` sin abrir consultas globales, y reabrir entrevistas completadas limpia obligatoriamente `completada_en = NULL`.

---

## 2. Fase 1 — Backend & Base de Datos PostgreSQL (`backend/`)

### 2.1 Esquema Relacional Extendido (12 Tablas)
Definido en `backend/sql/001_initial_extended_schema.sql`:
1. `usuarios` (`ALUMNO`, `COACH`, `ADMIN` con `es_demo` y `coach_asignado_id`)
2. `catalogo_barreras` (`B1_TIME` .. `B5_GUILT_ALL_OR_NOTHING`)
3. `catalogo_intervenciones` (`INT_01` .. `INT_07`)
4. `perfiles_adherencia` (arquetipo, hipótesis, frecuencia objetivo, riesgo, MTTR, TSVM)
5. `planes_semanales` (soporte `preferir_minima` y `descarga_hasta` UTC)
6. `sesiones_plan_dual` (**extendida con `bloque_horario`, `gatillo_cotidiano` y `es_dia_comodin`**)
7. `checkins_adherencia` (estados `ideal`, `minima`, `missed` y `descanso_protegido` sin culpa ni pérdida de racha)
8. `intervenciones_aplicadas` (regla disparada + feedback `si | parcial | no`)
9. `pesos_intervenciones_usuario` (aprendizaje bayesiano acotado `[0.10, 1.00]`)
10. `entrevistas_1a1` (solicitud con telemetría, talking points y `acuerdo_sesion`)
11. `prescripciones_coach` (**nueva tabla para intervenciones en vivo Coach → Alumno** con bandera `fijada` y confirmación `leida_por_alumno` + `leida_en` UTC)
12. `app_metadata` (control idempotente del seeder)

La semilla inicial (`backend/sql/002_seed_demo_data.sql`) carga al Coach **Lic. Mariano Cáceres** y los 4 alumnos demo (**Martín, Lucía, Carlos y Sofía**, clave común `entrenhabitos123`) de forma 100% idempotente.

### 2.2 API REST en Node.js + Express (`backend/src/`)
Reutiliza directamente sin duplicar lógica el motor conductual `js/rules_engine.js` y catálogos `js/demo_data.js`:
- `GET /api/health` y `GET /api/catalogs`
- `GET /api/auth/demo-accounts`, `POST /api/auth/demo-login`, `POST /api/auth/login`, `POST /api/auth/register`, `GET /api/auth/me`
- `GET /api/students/:studentId/summary`, `POST /onboarding`, `PUT /plan`, `POST /checkins`, `POST /interventions/:appliedId/feedback`, `PATCH /prescriptions/:prescriptionId/read`, `POST /interviews`
- `GET /api/coach/dashboard`, `GET /api/coach/students`, `GET /api/coach/students/:studentId/dossier`, `POST /api/coach/students/:studentId/prescriptions`, `GET /api/coach/interviews`, `PATCH /api/coach/interviews/:interviewId`

---

## 3. Fase 2 — Frontend Web Adaptativo PWA (`frontend/`)

Construido con **React + Vite + Tailwind CSS + Lucide Icons + PWA (`manifest.webmanifest` + `sw.js`)** para funcionar sin APK tanto en navegadores de celular (barra de navegación inferior en la zona del pulgar) como en pantallas de escritorio (sidebar + diseño multi-columna):

- **Acceso Híbrido (`LoginView.jsx` y `DemoSwitcherModal.jsx`):** Ingreso en 1 clic con perfiles demo o login/registro con email y contraseña, más selector rápido para alternar entre Coach y Alumnos en vivo.
- **Experiencia Alumno (`frontend/src/views/student/`):**
  - `HoyView`: Prescripciones activas/fijadas del Coach, Sesión del día con **Anclaje Horario + Día Comodín**, 4 accesos *"Adaptar sesión hoy"* (Ideal, Escudo 18m, En Casa 15m, Descanso Protegido) y `AdherenceRing` SVG dual.
  - `PlanDualView`: Alternancia Ideal vs. Mínima por día, editor de horarios/gatillos/comodín persistente en SQL y botón **Wake Lock** para evitar que la pantalla se apague en el gimnasio.
  - `CheckInView`: Check-in táctil `< 45s`, batería energética, selección de barrera y respuesta del Motor Adaptativo con explicación transparente y feedback bayesiano.
  - `OnboardingView` (wizard 5 preguntas) y `ProgressView` (métricas + solicitud de turno 1-a-1).
- **Experiencia Coach (`frontend/src/views/coach/`):**
  - `CoachDashboardView`: 4 KPIs de cohorte, buscador Fail-Closed, filtros por semáforo y diseño Master-Detail en escritorio (Lista + Ficha 360° en vivo).
  - `CoachDossierView`: 4 acciones en vivo hacia el alumno (*Mensaje de Rescate*, *Semana de Descarga*, *Calibrar a 2 Días Blindados*, *Acuerdo Quincenal*).
  - `CoachScriptView` (Talking Points checkables + Acuerdo fijado) y `CoachInterviewsView` (confirmar, completar con acuerdo y reabrir limpiando cierre).

---

## 4. Cómo Ejecutar en Windows PowerShell

1. **Conectar a tu base Supabase (`backend/.env`):**
   Pegar la contraseña de base de datos de tu proyecto `Entrenhabitos` en `DATABASE_URL` dentro de `backend/.env`.
2. **Levantar el Backend (puerto 4000):**
   ```powershell
   cd backend
   npm.cmd run dev
   ```
   *(Para pruebas locales rápidas sin conexión a Supabase se dispone de `npm.cmd run dev:pglite` usando PostgreSQL real embebido en memoria).*
3. **Levantar el Frontend Web Adaptativo (puerto 5173):**
   ```powershell
   cd frontend
   npm.cmd run dev
   ```
4. **Correr Suites Automatizadas:**
   ```powershell
   cd backend; npm.cmd test
   cd backend; npm.cmd run test:supabase
   cd ..; node tests/e2e_verification.mjs
   ```

---

## 5. Fase 3 — Integración en Vivo contra Supabase Cloud y Uso Multi-Dispositivo (PC + Celular Wi-Fi)

* **Conexión Verificada (`pg` + Session Pooler IPv4):** `backend/.env` apunta al Session Pooler (`aws-0-sa-east-1.pooler.supabase.com:5432`) del proyecto `Entrenhabitos` (`ymmlvcnylsnfahnbkmbi`).
* **Suite E2E contra Supabase Cloud (`backend/tests/supabase.integration.test.mjs`):** Ejecuta un ciclo real completo (registro temporal, onboarding, anclaje horario, check-in `missed` con intervención `INT_02`, calibración bayesiana, prescripción `SEMANA_DESCARGA` + lectura UTC y entrevista 1-a-1 hasta su reapertura con `completada_en = NULL`), limpiando el usuario temporal en cascada al terminar para preservar los 5 perfiles demo intactos.
* **Soporte Móvil LAN sin APK:** CORS dinámico en desarrollo (`localhost`, `127.0.0.1` y rangos LAN `192.168.x.x` / `10.x.x.x`) + lanzador `iniciar_app.ps1` en la raíz para iniciar Backend (puerto `4000`) + Frontend Vite PWA accesible desde PC (`http://localhost:5173`) y celular en el mismo Wi-Fi (`http://<IP_LAN>:5173`).

