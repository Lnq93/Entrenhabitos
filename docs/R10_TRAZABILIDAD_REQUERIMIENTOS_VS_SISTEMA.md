# R10 — Trazabilidad Completa: Requerimientos del Cliente vs. Sistema Real + Guía Visual

**Proyecto:** Entrenhábitos — Ecosistema de Adherencia y Seguimiento 1-a-1  
**Versión de Sistema Documentada:** `v2.5.0` (Web App React PWA + API Express Serverless + PostgreSQL Supabase Cloud `19` tablas RLS)  
**Última Actualización:** Domingo 29/11/2026 — 17:10 (`GMT-3`)  
**Guía Simple para el Cliente:** [`docs/PRESENTACION_Y_PREGUNTAS_CLIENTE.md`](PRESENTACION_Y_PREGUNTAS_CLIENTE.md)  
**Complemento Interactivo (abrir en navegador):** [`docs/visualizador_trazabilidad_entrenhabitos.html`](visualizador_trazabilidad_entrenhabitos.html)

---

## 1. Mapa Visual Global del Ecosistema (Cómo se Conecta Todo)

```mermaid
flowchart LR
    subgraph CLIENTE["📱 App Web PWA (frontend/src)"]
        L["LoginView + Footer Legal<br/>(Demo 1-Clic / Registro AR)"]
        U["UpdatePromptBanner<br/>(Instalar ahora / Luego)"]
        TC["TrustCenterModal<br/>(Privacidad B2C-B2B / FAQ / ARCO / Arrep.)"]

        subgraph ALUMNO["🏋️ StudentShell (5 Tabs Arriba en Móvil)"]
            S1["HoyView<br/>(Sesión, Escapes, Prescripciones)"]
            S2["PlanDualView<br/>(Ideal vs Mínima, Anclajes, WakeLock)"]
            S3["CheckInView<br/>(&lt;45s, Batería, Reglas INT-01..07)"]
            S4["ProgressView<br/>(TSVM, MTTR, Turnos 1-a-1)"]
            S5["OnboardingView<br/>(5 Preguntas + Arquetipo)"]
        end

        subgraph COACH["🧠 CoachShell (4 Tabs Arriba en Móvil)"]
            C1["CoachDashboardView<br/>(KPIs, Semáforo, Búsqueda Fail-Closed)"]
            C2["CoachDossierView<br/>(Ficha 360° + 4 Prescripciones en Vivo)"]
            C3["CoachScriptView<br/>(Guion Talking Points + Acuerdo)"]
            C4["CoachInterviewsView<br/>(Agenda + Completar/Reabrir)"]
        end

        subgraph ADMIN["🛡️ AdminShell (Exclusivo rol ADMIN)"]
            A1["Telemetría + RLS + Versión PWA"]
            A2["Logs de Seguridad 401/403/5xx"]
            A3["Auditoría Consentimientos y ARCO"]
            A4["Rotación Clave Admin"]
        end
    end

    subgraph API["⚙️ Express REST API + Netlify Function (netlify/functions/api.mjs)"]
        R_AUTH["/api/auth/*<br/>JWT + scrypt + Consentimiento AR"]
        R_CAT["/api/catalogs<br/>Barreras B1..B5 + INT-01..07"]
        R_STU["/api/students/*<br/>Motor Reglas + Bayesiano + Plan"]
        R_COA["/api/coach/*<br/>Semáforo + Prescripciones + Turnos"]
        R_LEG["/api/legal/*<br/>Docs AR + Arrepentimiento + ARCO"]
        R_ADM["/api/admin/*<br/>Telemetría + Logs + Auditoría"]
        EH["createErrorHandler(db)<br/>Auditoría determinista 401/403/5xx"]
    end

    subgraph DB["🗄️ Supabase PostgreSQL (19 Tablas con RLS Fail-Closed)"]
        DB1["usuarios · perfiles_adherencia<br/>planes_semanales · sesiones_plan_dual"]
        DB2["checkins_adherencia · intervenciones_aplicadas<br/>pesos_intervenciones_usuario · catalogos"]
        DB3["entrevistas_1a1 · prescripciones_coach<br/>app_metadata"]
        DB4["consentimientos_legales<br/>solicitudes_arco_arrepentimiento"]
        DB5["logs_seguridad_auditoria"]
    end

    L & TC --> R_AUTH & R_LEG
    ALUMNO --> R_STU & R_CAT
    COACH --> R_COA
    ADMIN --> R_ADM
    R_AUTH & R_STU & R_COA & R_LEG & R_ADM --> EH --> DB5
    R_AUTH & R_CAT & R_STU & R_COA --> DB1 & DB2 & DB3
    R_LEG --> DB4
    R_ADM --> DB1 & DB4 & DB5
```

---

## 2. Trazabilidad del Origen: Los 5 Pilares del Cliente (`Borrador` + `@entrenhabitos`)

Esta tabla cruza lo que pidió el **Lic. Mariano David Cáceres (`@entrenhabitos`)** en el *Borrador Marca Personal* y sus 5 entregables actuales de Instagram con lo que hoy existe funcionando en el software:

| # | Requerimiento / Entregable Original del Cliente | Qué Responde Hoy en la App (Pantalla + API + DB) | Estado |
| :-: | :--- | :--- | :--- |
| **1** | **Proponer rutina en base a objetivos físicos** (*Entregable IG: Plan de entrenamiento*) | **`OnboardingView`** (calcula arquetipo y piso realista) + **`PlanDualView`** (Plan Semanal Dual con **Versión Ideal** 45–60m y **Versión Mínima** 15–20m con ejercicios, series y duración). Backend: `POST /api/students/:id/onboarding` y `PUT /api/students/:id/plan` → `perfiles_adherencia`, `planes_semanales`, `sesiones_plan_dual`. | **Cumplido (con enfoque adherencia)** *(ver Nota 1)* |
| **2** | **Detectar barreras que hacen no entrenar** (*Problema real de deserción*) | **`CheckInView`** (captura rápida en `<45s` con estado *Ideal / Versión Mínima / No Pude / Descanso Protegido*, selector visual de las 5 barreras MECE `B1..B5` y dificultad `1..5`). Backend: `POST /api/students/:id/checkins` → `checkins_adherencia` + `catalogo_barreras`. | **Cumplido 100%** |
| **3** | **Proponer intervención según barrera probable** (*Entregable IG: Estrategias para obstáculos mentales*) | **Motor `RulesEngine`** invocado en vivo al enviar un check-in (`INT-01` a `INT-07`: Escudo 18 min, Micro-meta 2 min, Reprogramación, Casa sin equipo, *Never Miss Twice*, Rampa de retorno, Cambio horario). Se muestra al instante en **`CheckInView`**, además de botones preventivos en **`HoyView`** y acciones en vivo del coach en **`CoachDossierView`**. | **Cumplido 100%** |
| **4** | **Comprobar si la intervención ayudó** (*Bucle de aprendizaje*) | Tarjeta de feedback directo en **`CheckInView`** (`👍 Sí ayudó`, `🤔 A medias`, `👎 No ayudó`) → `POST /api/students/:id/interventions/:appliedId/feedback` → ajusta pesos bayesianos $W_{u,b,i}$ en `pesos_intervenciones_usuario` e `intervenciones_aplicadas`. | **Cumplido 100%** |
| **5** | **Entrevista personalizada 1-a-1 con diagnóstico y datos** (*Entregables IG: Organización del tiempo + Soporte*) | **`ProgressView`** (alumno solicita turno 1-a-1) + **`CoachDashboardView`** (semáforo Verde/Amarillo/Rojo) + **`CoachDossierView`** (Ficha 360°) + **`CoachScriptView`** (Guion automático de *Talking Points* + Acuerdo quincenal fijado) + **`CoachInterviewsView`** (confirmar, completar y reabrir turnos) → `entrevistas_1a1` y `prescripciones_coach`. | **Cumplido 100% + Anclajes** |

> **Nota 1 (Estado actualizado en `v2.5.0` — 29/11/2026 02:05 `GMT-3`):** Para preservar check-ins debajo de **45 segundos (`RNF-01`)**, la app omite deliberadamente carga pesada serie-por-serie de kilos/RIR o videos embebidos. Sin embargo, la sincronización de sesiones 1-a-1 con calendario (descarga universal **`.ics` RFC 5545 + Google Calendar** en `calendarExport.js`), el temporizador de Versión Mínima y la cola offline `IndexedDB` ya quedaron integrados en `v2.5.0`.

---

## 3. Matriz Completa de Trazabilidad Técnica (`RF-01` a `RF-18` y `RNF-01` a `RNF-06`)

### 3.1 Requerimientos Funcionales (`docs/R2_SRS_REQUERIMIENTOS_Y_MODELADO.md`)

| Código | Requerimiento (SRS R2) | Pantalla / Componente UI Exacto | Endpoint & Lógica Backend | Tabla PostgreSQL | Cumplimiento y Matices |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`RF-01`** | Onboarding y Evaluación Inicial | `OnboardingView.jsx` (5 preguntas paso a paso) + alerta en `HoyView.jsx` | `GET /api/catalogs` + `POST /api/students/:id/onboarding` (`studentService.js`) | `perfiles_adherencia` | **100%** — Calcula arquetipo, barrera probable y frecuencia conservadora. |
| **`RF-02`** | Hipótesis de Adherencia Automatizada | Tarjeta resultado en `OnboardingView.jsx`, `HoyView.jsx` y cabecera `CoachDossierView.jsx` | `RulesEngine.evaluateOnboarding` (`js/rules_engine.js`) + `completeOnboarding` | `perfiles_adherencia.hipotesis_activa` | **100%** — Se contrasta automáticamente en `CoachScriptView.jsx`. |
| **`RF-03`** | Co-diseño del Plan Semanal Dual | `PlanDualView.jsx` (días activos, títulos, horarios, comutador Ideal/Mínima) | `PUT /api/students/:id/plan` (`updateWeeklyPlan`) | `planes_semanales`, `sesiones_plan_dual` | **100%** — Valida frecuencia `1..7` y consistencia mínima vs ideal. |
| **`RF-04`** | Editor de Rutina de Emergencia («Día Difícil») | `PlanDualView.jsx` + preset rápido «Hoy tengo un día difícil» en `HoyView.jsx` | `sesiones_plan_dual.minima_*` (`PUT /api/students/:id/plan` y `CALIBRAR_FRECUENCIA`) | `sesiones_plan_dual` | **90%** — Permite conmutar/prescribir versión mínima (`5..35 min`); la edición granular ejercicio-por-ejercicio desde UI web de Coach es fase futura. |
| **`RF-05`** | Visualizador y Conmutador Ideal vs. Mínimo | Conmutador por día en `PlanDualView.jsx` y vista rápida en `HoyView.jsx` | `studentService.js` retorna ambos modos (`ideal` y `minima`) | `sesiones_plan_dual`, `planes_semanales.preferir_minima` | **100%** — Cambio instantáneo en pantalla sin recargar. |
| **`RF-06`** | Registro Breve Diario (`<45s`) | `CheckInView.jsx` (botón de estado + medición real `elapsedSec` guardada en BD) | `POST /api/students/:id/checkins` (`submitCheckIn`) | `checkins_adherencia.tiempo_registro_seg` | **100%** — 1 a 3 toques; accesos directos de 1 toque desde `HoyView.jsx`. |
| **`RF-07`** | Captura Guiada de 5 Familias de Barreras | Selector visual de barreras `B1..B5` en `CheckInView.jsx` | Regla SQL `chk_barrera_obligatoria` + Zod en `students.routes.js` | `catalogo_barreras`, `checkins_adherencia.barrera_id` | **100%** — Impide guardar `minima` o `missed` sin especificar barrera. |
| **`RF-08`** | Medición de Dificultad y Resistencia | Escala `1..5` de dificultad + `🔋 Batería de Energía (1..5)` en `CheckInView.jsx` | Validado Zod (`1..5`) en `checkInSchema` | `checkins_adherencia.dificultad`, `energia` | **100%** — Alimenta métricas y alertas del panel coach. |
| **`RF-09`** | Motor de Recomendaciones Adaptativas en Vivo | Tarjeta inmediata post check-in en `CheckInView.jsx` | `RulesEngine.evaluateCheckIn` en `submitCheckIn` | `catalogo_intervenciones`, `intervenciones_aplicadas` | **100%** — Dispara `INT-01` a `INT-07` con fundamento y pasos. |
| **`RF-10`** | Protocolo *Never Miss Twice* y Desculpabilización | Tarjeta empática al marcar `No Pude Hoy` (`INT-05`) + racha resiliente en `HoyView.jsx` / `ProgressView.jsx` | `recalculateStudentMetrics` + regla `INT-05` (`rules_engine.js`) | `perfiles_adherencia`, `intervenciones_aplicadas` | **100%** — Cero mensajes punitivos; contabiliza versiones mínimas como racha viva. |
| **`RF-11`** | Módulo de Contingencia y Reorganización | Prescripción `SEMANA_DESCARGA` / `CALIBRAR_FRECUENCIA` en `CoachDossierView.jsx` + toggle `preferirMinima` | `POST /api/coach/students/:id/prescriptions` (`coachService.js`) | `planes_semanales.descarga_hasta`, `sesiones_plan_dual.es_dia_comodin` | **95%** — Incluye Semana Descarga, calibración y Día Comodín; falta asistente automático multi-paso exclusivo del alumno para reorganizar viajes por su cuenta. |
| **`RF-12`** | Bucle de Retroalimentación y Pesos ($W_{u,b,i}$) | Botones `👍 Sí` / `🤔 A medias` / `👎 No` en `CheckInView.jsx` | `POST /api/students/:id/interventions/:appliedId/feedback` | `pesos_intervenciones_usuario` | **100%** — Actualiza pesos entre `0.10` y `1.00` en base de datos. |
| **`RF-13`** | Panel Profesional Coach (Semáforo Cohorte) | `CoachDashboardView.jsx` (KPIs + lista con filtro por riesgo + búsqueda) | `GET /api/coach/dashboard` + `GET /api/coach/students?q=...&risk=...` | `usuarios`, `perfiles_adherencia` | **100%** — Badge contador rojo en header/sidebar de `CoachShell.jsx`. |
| **`RF-14`** | Ficha Detallada de Asesorado (360°) | `CoachDossierView.jsx` (`AdherenceRing`, TSVM, MTTR, historial y Plan Dual) | `GET /api/coach/students/:id/dossier` (`getStudentDossier`) | Todas las tablas del alumno | **100%** — Unifica adherencia, ideal vs. mínima, barreras e historial. |
| **`RF-15`** | Generador de *Talking Points* para Entrevista | `CoachScriptView.jsx` (checklist interactivo de puntos sugeridos por telemetría) | `RulesEngine.buildTalkingPoints` en `getStudentDossier` / `scheduleInterview` | `entrevistas_1a1.talking_points_sugeridos_json` | **100%** — Se compila dinámicamente según barreras crónicas, hipótesis y MTTR. |
| **`RF-16`** | Informe Visual de Progreso del Alumno | `ProgressView.jsx` (`AdherenceRing`, % Salvataje TSVM, Retorno MTTR, check-ins) | `GET /api/students/:id/summary` | `perfiles_adherencia`, `checkins_adherencia` | **100%** — Gráficas y resumen de evolución histórica. |
| **`RF-17`** | Agendamiento 1-a-1 con Telemetría Precargada | Formulario de turno en `ProgressView.jsx` + bandeja de turnos en `CoachInterviewsView.jsx` | `POST /api/students/:id/interviews` + `GET/PATCH /api/coach/interviews*` | `entrevistas_1a1` | **100%** — Guarda snapshot telemétrico + `talkingPoints` al pedir turno. |
| **`RF-18`** | Notas de Seguimiento y Acuerdos 1-a-1 | Campo `Acuerdo al completar` en `CoachInterviewsView.jsx` + `CoachScriptView.jsx` | `PATCH /api/coach/interviews/:id` + `ACUERDO_1A1` | `entrevistas_1a1.acuerdo_sesion`, `prescripciones_coach` | **Parcial (85%)** — Acuerdos y notas del alumno funcionan 100%; una libreta clínica privada cifrada *solo para el coach* (que el alumno nunca vea) queda para siguiente iteración si Mariano la requiere. |

### 3.2 Requerimientos No Funcionales (`RNF-01` a `RNF-06`)

| Código | Estándar Pedidos (`R2`) | Implementación Verificada en el Sistema | Estado |
| :-: | :--- | :--- | :--- |
| **`RNF-01`** | Check-in `< 45s` y `≤ 3` clics | Botones directos en `HoyView.jsx` + formulario 1 pantalla en `CheckInView.jsx` + medición real `tiempoRegistroSeg`. | **Cumplido** |
| **`RNF-02`** | Latencia de inferencia `≤ 200ms` (local) / `≤ 400ms` (cloud) | `RulesEngine` puro JS en memoria (`43/43` tests en `~55ms` totales); latencia DB en vivo medible desde `AdminShell`. | **Cumplido** |
| **`RNF-03`** | Resiliencia Offline-First | Activo en el prototipo `js/store.js` (`LocalStorage` + `MemoryStorage`), App Shell cacheado en `sw.js` y **cola offline `IndexedDB`** (`frontend/src/utils/offlineQueue.js` + `StudentShell.jsx`) que guarda check-ins sin señal y sincroniza al reconectar (`PULL` automático). | **Cumplido (`v2.5.0`)** |
| **`RNF-04`** | Privacidad, Confidencialidad y RBAC | Contraseñas `scrypt` + JWT `HS256` con `token_version`, `createRequireAuth(db)` / `requireStudentAccess` / `requireRole`, RLS activado en las **19 tablas de Supabase (`19/19`)**, Passkeys WebAuthn, tokens SHA-256 y cumplimiento Ley `25.326` + Derechos ARCO. | **Cumplido (superado)** |
| **`RNF-05`** | Responsivo (`320px` a `4K`) y Accesible | Tailwind Mobile-First, contraste oscuro *Athletic Precision*, tabs superiores móviles en `StudentShell`/`CoachShell`/`AdminShell` libres de solapamientos. | **Cumplido** |
| **`RNF-06`** | Arquitectura Modular Multi-Tenant Lista | Desacoplamiento total entre `js/rules_engine.js`, servicios `backend/src/services/*`, rutas REST, capa DB dual (`pg` + `@electric-sql/pglite`) y campo `coach_asignado_id` listo para SaaS multi-coach. | **Cumplido** |

---

## 4. Explicación Visual Pantalla por Pantalla (Guía de Recorrido en Vivo)

Esta guía está pensada para mostrarle al cliente **qué ve en cada pantalla** y **qué requerimiento del proyecto resuelve**:

### 4.1 Pantalla de Acceso + Centro Legal (`LoginView` + `TrustCenterModal`)
* **Qué ve el usuario:** Columna de propuesta + acceso rápido **Demo en 1 Clic** (Coach y 4 alumnos arquetípicos; **nunca** incluye la cuenta `ADMIN`), formulario **Iniciar Sesión / Nuevo Alumno** con los **2 checkboxes legales sin pre-tildar**, y pie de página público con accesos a **Privacidad B2C/B2B**, **Términos y Apto**, **FAQ**, **Derechos ARCO** y **Botón de Arrepentimiento**.
* **A qué responde:** `RNF-04` (RBAC real), cumplimiento legal argentino (`Ley 25.326` + `Ley 24.240`) y onboarding rápido de demostración (`R7`).

### 4.2 Vista Alumno (`StudentShell` — 5 pestañas en barra superior móvil / sidebar escritorio)
1. **`HoyView` («Hoy»):** Banner si falta diagnóstico; prescripciones fijadas del Coach arriba (*Pin Fijado* + botón *Marcar leído*); tarjeta *Tu Sesión de Hoy* con horario anclado, gatillo cotidiano, etiqueta `Día Comodín`, preview de Ideal/Mínima y 4 accesos rápidos (*Ideal*, *Mínima*, *No pude*, *Descanso Protegido*). → Responde a `RF-05`, `RF-06`, `RF-10` + Extras (Anclajes, Prescripciones en vivo, Descanso Protegido).
2. **`PlanDualView` («Plan Dual»):** Botón **Modo Gimnasio (Pantalla Despierta)**, selector de días con edición de **Bloque Horario** + **Gatillo Cotidiano** + **Día Comodín**, y conmutador interactivo **Versión Ideal vs. Versión Mínima** para cada día. → Responde a `RF-03`, `RF-04`, `RF-05` + Anclajes de Gollwitzer (`R7`).
3. **`CheckInView` («Check-in»):** Selección de estado en 1 toque, **Batería de Energía (1–5)**, Dificultad (1–5), selector de **5 familias de barreras MECE** (obligatorio si fue Mínima o No entrenó), cronómetro oculto real, tarjeta instantánea con la **Intervención Adaptativa** sugerida y botones **¿Ayudó? (`Sí` / `A medias` / `No`)**. → Responde a `RF-06`, `RF-07`, `RF-08`, `RF-09`, `RF-10`, `RF-12`.
4. **`ProgressView` («Progreso»):** `AdherenceRing`, tarjetas **TSVM (% Salvataje con Mínima)** y **MTTR (días hasta retomar)**, historial de check-ins recientes y formulario de **Agendamiento de Entrevista 1-a-1** con historial de turnos y acuerdos. → Responde a `RF-16`, `RF-17`, `RF-18`.
5. **`OnboardingView` («Diagnóstico»):** Cuestionario conductual guiado en 5 pasos que asigna arquetipo (*Perfeccionista*, *Fatiga Cognitiva*, *Horarios Caóticos*, *Principiante*), calcula piso sostenible e hipótesis de trabajo. → Responde a `RF-01`, `RF-02`.

### 4.3 Vista Coach (`CoachShell` — 4 pestañas en barra superior móvil / sidebar escritorio)
1. **`CoachDashboardView` («Semáforo»):** KPIs globales de cohorte, buscador en vivo con protección **Fail-Closed**, filtros (`Todos`, `Rojo`, `Amarillo`, `Verde`) y tarjetas de alumnos con riesgo, adherencia y MTTR. → Responde a `RF-13`.
2. **`CoachDossierView` («Ficha 360°»):** Ficha completa del asesorado con `AdherenceRing`, TSVM, MTTR, Hipótesis diagnóstica, Plan Dual con anclajes, historial y **4 botones de Intervención en Vivo (`Coach → Alumno`)**: *Mensaje de Rescate*, *Semana Descarga*, *Calibrar a 2 Días* y *Fijar Acuerdo Quincenal*. → Responde a `RF-11`, `RF-14` + Prescripciones en Vivo.
3. **`CoachScriptView` («Guion 1-a-1»):** Checklist tildable generado automáticamente (*Hipótesis de Adherencia*, *Barrera Crónica*, *Riesgo Crítico*) + caja para redactar y fijar el **Acuerdo de Cierre 1-a-1** directamente visible en el inicio del alumno. → Responde a `RF-15`, `RF-18`.
4. **`CoachInterviewsView` («Turnos»):** Lista de entrevistas solicitadas con snapshot telemétrico, botones para **Confirmar**, **Completar y Fijar Acuerdo** (registra `completada_en` UTC) y **Reabrir** (limpia `completada_en = NULL`). → Responde a `RF-17`, `RF-18`.

### 4.4 Consola Privada de Administración y Avisos Transversales (`AdminShell` + `TrustCenterModal` + `UpdatePromptBanner`)
* **`TrustCenterModal`:** Accesible desde Login y botón Escudo (`ShieldCheck`) en Alumno/Coach/Admin — Privacidad B2C/B2B + AAIP, Términos + Deslinde Médico, 10 FAQs buscables + consulta, Autogestión ARCO (Exportar JSON, Rectificar, Oposición, Supresión en cascada) y Botón de Arrepentimiento sin login.
* **`AdminShell` (Torre de Control `ADMIN`):** Visible únicamente al autenticarse como `ADMIN` — Telemetría DB + estado `19/19` tablas RLS, Logs de seguridad (`401`/`403`/`429`/`5xx`/`ADMIN_LOGIN`), Auditoría legal y bandeja ARCO, rotación de clave admin y chequeo manual de actualizaciones PWA.
* **`UpdatePromptBanner`:** Al detectar nuevo `buildId` o Service Worker esperando, muestra aviso superior con botones **«Instalar ahora»** y **«Luego»** sin cortar la sesión.

---

## 5. Funcionalidades Aplicadas Fuera de los Requerimientos Iniciales (Valor Agregado)

Estas capacidades **no figuraban** en el borrador inicial ni en la tabla `RF-01..RF-18` de `R2`, pero fueron diseñadas e integradas para hacer el producto seguro, legal y usable en el mundo real:

| # | Funcionalidad Extra Implementada | Dónde Vive | Por Qué se Incorporó y Qué Valor Aporta |
| :-: | :--- | :--- | :--- |
| **E-01** | **Anclajes Horarios de Implementación + Día Comodín** | `PlanDualView.jsx`, `HoyView.jsx`, `sesiones_plan_dual` | Conecta directamente con la *«Guía de organización del tiempo»* que Mariano ofrece en `@entrenhabitos` (intención de implementación Día + Hora + Gatillo cotidiano). |
| **E-02** | **Modo Gimnasio / Pantalla Despierta (`WakeLock`)** | `hooks/useWakeLock.js`, `PlanDualView.jsx` | Evita que el celular bloquee la pantalla mientras el alumno entrena mirando su rutina ideal o mínima. |
| **E-03** | **Prescripciones en Vivo `Coach → Alumno` con Fijado y Lectura UTC** | `CoachDossierView.jsx`, `HoyView.jsx`, `prescripciones_coach` | Permite al coach aplicar descargas o mensajes de rescate inmediatos desde su celular con confirmación de lectura (`leida_en`). |
| **E-04** | **Batería de Energía Diaria + Descanso Protegido** | `CheckInView.jsx`, `HoyView.jsx` | Captura energía `1..5` y permite justificar descanso planificado sin castigar ni cortar la racha psicológica. |
| **E-05** | **Acceso Demo 1-Clic + Búsqueda Fail-Closed + Seeder Idempotente** | `LoginView.jsx`, `DemoSwitcherModal.jsx`, `coachService.js` | Permite probar el ecosistema en segundos con el cliente sin riesgo de fuga de datos ante filtros con caracteres vacíos. |
| **E-06** | **Despliegue Cloud Público 100% Serverless + PWA Instalable** | `netlify.toml`, `netlify/functions/api.mjs`, `manifest.webmanifest` | Funciona en Android, iOS y PC vía HTTPS (`https://entrenhabitos-app.netlify.app`) sin dejar la PC encendida ni compilar APKs manuales. |
| **E-07** | **Adaptación Móvil Anti-Solapamiento (Tabs Superiores)** | `StudentShell.jsx`, `CoachShell.jsx`, `AdminShell.jsx`, `LoginView.jsx` | Mueve las pestañas del móvil debajo del header superior con aire inferior para que el badge *"Powered by Netlify"* y barras gestuales nunca bloqueen botones. |
| **E-08** | **Centro de Confianza Legal AR, FAQ y Derechos ARCO en Vivo** | `003_legal_compliance_arco.sql`, `legalService.js`, `TrustCenterModal.jsx` | Cumple preventivamente Ley `25.326` (Datos Sensibles, Transferencia Intl, AAIP, ARCO) y Ley `24.240` (Botón de Arrepentimiento 10 días sin login), incluyendo Política B2B para futuros gimnasios. |
| **E-09** | **Torre de Control Privada `ADMIN` y Reportes Ejecutivos** | `004_admin_security_audit.sql`, `adminService.js`, `AdminShell.jsx`, `daily-audit.mjs` | Observabilidad DB/RLS (`19/19`), logs `401`/`403`/`429`/`5xx`, anomalías en tiempo real, semáforo SLA legal, revocación por usuario, gestión multi-coach, CSV/JSON anonimizado y auditoría diaria programada. |
| **E-10** | **Aviso Controlado de Actualización PWA (`v2.5.0`)** | `sw.js`, `vite.config.js` (`version.json`), `useAppUpdate.js`, `UpdatePromptBanner.jsx` | Detecta nuevos builds cada 5 min / foco y permite «Actualizar» o «Después» sin perder sesión. |
| **E-11** | **20 Avatares Inclusivos y Divertidos + Foto WebP** | `data/avatars.js`, `AvatarDisplay.jsx`, `imageCompress.js`, `ProfileModal.jsx` | 12 retratos diversos (pieles, peinados, hiyab, anteojos, silla de ruedas) + 8 mascotas + recorte y compresión WebP `<70 KB` con validación anti-SVG/XSS (`SEC-13`). |
| **E-12** | **Modo Claro / Oscuro + Micro-Animaciones CSS GPU** | `index.css`, `useTheme.js`, `Skeleton.jsx` | Transiciones suaves (`transform`/`opacity`), respeto a `prefers-reduced-motion` y skeletons sin librerías pesadas. |
| **E-13** | **Exportación de Citas 1-a-1 (`.ics` + Google Calendar)** | `calendarExport.js`, `ProgressView.jsx`, `CoachInterviewsView.jsx` | Descarga RFC 5545 compatible con Apple/Samsung/Outlook y botón directo a Google Calendar. |
| **E-14** | **Timer Versión Mínima + Comodín 1-Toque + Cola Offline** | `MinimaTimerModal.jsx`, `offlineQueue.js`, `HoyView.jsx`, `POST /plan/move-to-wildcard` | Cronómetro SVG con WakeLock, traslado inmediato al día comodín y check-ins `IndexedDB` cuando falta señal. |
| **E-15** | **Acceso Biométrico (Passkeys WebAuthn) + Push VAPID** | `webauthnService.js`, `pushService.js`, `ProfileModal.jsx`, `LoginView.jsx` | Ingreso por huella/Face ID (`@simplewebauthn/server`), gestión de dispositivos y alertas Push (`sw.js`). |
| **E-16** | **Autenticación de Mercado (Clave/Verificación/Cierre Remoto)** | `tokens_autenticacion`, `authService.js`, `emailService.js`, `LoginView.jsx` | Recupero con token SHA-256 anti-enumeración, verificación email, medidor de clave y «Cerrar otros dispositivos». |
