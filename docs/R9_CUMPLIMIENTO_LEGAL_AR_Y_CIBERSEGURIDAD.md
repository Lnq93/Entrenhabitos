# R9 — Cumplimiento Legal en la República Argentina y Protocolo de Ciberseguridad (Entrenhábitos)

**Proyecto:** Entrenhábitos — Plataforma Adaptativa de Adherencia y Coaching 1-a-1  
**Jurisdicción:** República Argentina  
**Fecha:** Noviembre 2026  
**Estado:** Análisis Normativo, Textos Legales Base y Hoja de Ruta Técnica de Hardening

> **Nota Importante (Disclaimer Legal):** Este documento sintetiza la normativa argentina vigente aplicable a aplicaciones de salud, bienestar, fitness y plataformas SaaS, y provee borradores técnicos para implementar en la interfaz y arquitectura. Se recomienda la revisión y firma final de estos textos con un abogado especialista en derecho digital / protección de datos de Argentina antes del lanzamiento comercial masivo.

---

## 1. Mapa Normativo Argentino Aplicable a Entrenhábitos

| Eje Legal | Norma y Autoridad | Impacto Directo en Entrenhábitos |
| :--- | :--- | :--- |
| **1. Protección de Datos Personales y Datos Sensibles** | **Ley N° 25.326**, Decreto Reglamentario N° 1558/2001 y **AAIP** (Agencia de Acceso a la Información Pública) | Los registros de estado físico, energía, fatiga mental, lesiones, adherencia conductual o entrevistas con un neuropsicólogo/entrenador constituyen **Datos Sensibles** (Art. 2 y Art. 7). Requieren **consentimiento previo, expreso, informado y específico** (casilla explícita e independiente en el registro/onboarding). |
| **2. Medidas de Seguridad Técnicas** | **Ley 25.326 (Art. 9)** y **Resolución AAIP N° 47/2018** (Anexo I: medios informatizados) | Impone estándar de debida diligencia técnica: principio de mínimo privilegio (RBAC), contraseñas robustas, HTTPS/TLS, backups periódicos verificados, separación estricta entre testing y producción, gestión de incidentes y **eliminación segura/irreversible**. |
| **3. Transferencia Internacional de Datos (Cloud)** | **Ley 25.326 (Art. 12)**, Disposición **60-E/2016** y Resolución AAIP **N° 198/2023** (Cláusulas Modelo RIPD) | Nuestra infraestructura corre en la nube en **Brasil (`sa-east-1`, Supabase PostgreSQL)** y **EE. UU. / Edge Global (Netlify Functions & CDN)**. Ninguno cuenta con adecuación automática plena de Argentina; por ello debemos: (a) informar claramente los países de alojamiento en la Política de Privacidad, (b) recabar consentimiento informado para la transferencia internacional (Art. 12 inc. e), y (c) adherir a los **DPA (*Data Processing Agreements*)** con Cláusulas Contractuales Tipo de Supabase y Netlify. |
| **4. Derechos ARCO y Obligación de Registro (RLNP)** | Constitución Nacional Art. 43 (**Habeas Data**) + **Ley 25.326 (Arts. 14, 16 y 21)** | Toda persona/empresa que administre bases de clientes de forma sistemática debe inscribirse en el **Registro Nacional de Bases de Datos Personales (RLNP)** ante la AAIP vía **TAD** (AFIP Clave Fiscal) al iniciar operación comercial real. En la app se debe ofrecer acceso simple y gratuito para **Acceder/Exportar, Rectificar y Suprimir** datos (Derechos ARCO) y mostrar la leyenda obligatoria de la AAIP como órgano de control. |
| **5. Defensa del Consumidor y Contratación Digital** | **Ley N° 24.240**, CCyCN Arts. 1105-1116, Res. **424/2020** / Disp. **954/2025** | Si se habilita el plan autogestionado pago o contratación online B2C: obligatoriedad visible del **"Botón de Arrepentimiento"** (10 días corridos desde la contratación, confirmación de baja en <24h sin trabas ni obligar login previo) y **"Botón de Baja"**. Las cláusulas abusivas o deslindes totales por negligencia son nulos de pleno derecho (Art. 37). |
| **6. Deslinde Ético-Profesional (Salud Mental y Fitness)** | **Ley 23.277** (Psicología), **Ley 26.529** (Derechos del Paciente), **Ley 26.657** (Salud Mental) y normativas de Aptitud Física | La aplicación es una **herramienta tecnológica de adherencia conductual y seguimiento del hábito**, **NO** constituye un dispositivo médico, diagnóstico clínico, psicoterapia automatizada ni reemplaza el **Certificado Médico / Apto Físico** previo al entrenamiento físico ni la supervisión matriculada en jurisdicción del usuario. |
| **7. Propiedad Intelectual y Marca** | **Ley 11.723 / 25.036 (DNDA)** y **Ley 22.362 (INPI)** | Registrar el código fuente y diseño de la plataforma ante la **DNDA** (depósito de software) y registrar la marca **"Entrenhábitos"** + isotipo en el **INPI** (clases Niza 41 Educación/Entrenamiento y 42/9 Software/App). |
| **8. Ciberdelitos y Evidencia** | **Ley N° 26.388** (Delitos Informáticos en el Código Penal) | Tipifica acceso ilegítimo a sistemas, violación de secretos y daño/alteración de bases de datos. Respalda legalmente el registro de logs de auditoría, el bloqueador de brute-force y las cláusulas de Uso Aceptable frente a pentesting no autorizado. |

---

## 2. Política de Privacidad Dual (Usuarios B2C + Empresas/Gimnasios B2B)

> **Diferencia clave en Entrenhábitos:** En **Fase 1/2 (1-a-1)**, el responsable ante el alumno es el titular profesional/marca personal. En **Fase 3 (SaaS para Gimnasios o Empresas)**, la empresa/gimnasio cliente actúa como **Responsable del Tratamiento** respecto de sus alumnos y empleados, mientras que Entrenhábitos actúa como **Encargado del Tratamiento (Proveedor Tecnológico)** mediante un Anexo DPA con responsabilidades delimitadas.

### 2.1 Puntos Obligatorios de la Política de Privacidad del Usuario Final (B2C)
1. **Identificación del Responsable del Tratamiento:** Nombre completo o razón social, CUIT, domicilio real/legal en Argentina y correo oficial de privacidad (ej. `privacidad@entrenhabitos.app`).
2. **Finalidad y Categorías de Datos Recolectados:**
   - *Identificatorios y de contacto:* nombre, correo electrónico, edad, profesión.
   - *Conductuales y de hábitos (Datos Sensibles Art. 2 Ley 25.326):* historial de entrenamiento, nivel percibido de energía diaria, dificultad, motivos/barreras de inasistencia, notas personales y acuerdos quincenales con el coach asignado.
3. **Finalidad Exclusiva:** Calcular adherencia y métricas personales (*MTTR*, salvataje por versión mínima), adaptar la rutina semanal y facilitar el acompañamiento 1-a-1 del coach expresamente asignado. **Prohibida la venta o cesión publicitaria a terceros.**
4. **Transferencia Internacional Explícita:** Informar que el almacenamiento relacional opera sobre infraestructura cloud en **Brasil (`sa-east-1` - Supabase)** y la capa web/serverless en **Netlify (Edge / EE. UU.)** con cifrado TLS en tránsito y en reposo.
5. **Plazo de Conservación y Supresión:** Los datos se conservan mientras la cuenta permanezca activa o durante los plazos legales mínimos tras la baja; al solicitar supresión ARCO se elimina/anonimiza de forma irreversible (Res. 47/2018).
6. **Canales ARCO + Cláusula Obligatoria AAIP (texto oficial recomendado):**
   > *"El titular de los datos personales tiene la facultad de ejercer el derecho de acceso a los mismos en forma gratuita a intervalos no inferiores a seis meses, salvo que se acredite un interés legítimo al efecto conforme lo establecido en el artículo 14, inciso 3 de la Ley Nº 25.326. La AGENCIA DE ACCESO A LA INFORMACIÓN PÚBLICA, en su carácter de Órgano de Control de la Ley Nº 25.326, tiene la atribución de atender las denuncias y reclamos que interpongan quienes resulten afectados en sus derechos por incumplimiento de las normas vigentes en materia de protección de datos personales."*

### 2.2 Política de Privacidad y Anexo de Encargado para Empresas / Gimnasios (B2B)
Cuando un gimnasio, estudio o empresa corporativa contrate Entrenhábitos para sus alumnos o colaboradores:
1. **Roles Claros (Responsable vs. Encargado):** La Empresa/Gimnasio es titular del vínculo con sus usuarios finales y garantiza haber obtenido su consentimiento informado expreso antes de cargarlos en la plataforma. Entrenhábitos trata los datos **exclusivamente bajo instrucciones documentadas del cliente empresa** (Art. 25 Ley 25.326).
2. **Aislamiento Multitenant (`coach_id` / `empresa_id`):** Ningún gimnasio o entrenador puede visualizar registros, check-ins ni acuerdos pertenecientes a otra organización.
3. **Prohibición de Entrenamiento de Modelos Públicos o Reventa:** Los datos corporativos o de socios nunca se usan para entrenar algoritmos compartidos identificables ni se cruzan con bases de terceros.
4. **Devolución y Purga al Finalizar el Contrato:** Al rescindirse el contrato B2B, la empresa dispone de 30 días para exportar sus datos en CSV/JSON, tras los cuales se ejecuta borrado seguro irreversible en producción.
5. **Notificación de Incidentes:** Compromiso de notificar cualquier brecha verificada que afecte datos sensibles en un plazo objetivo ≤ 48-72 horas con informe técnico de contención.

---

## 3. Términos y Condiciones, Deslinde Médico y Propiedad Intelectual

Elementos indispensables para el modal/página `/terminos` dentro de la app:
1. **Objeto del Servicio y Alcance del Coaching Conductual:** Aclarar que el Motor Adaptativo (`RulesEngine`), los arquetipos de adherencia, los escudos de versión mínima y las notas del coach son herramientas de organización del hábito físico y bienestar general.
2. **Deslinde de Responsabilidad Médica y Aptitud Física (redactado evitando nulidades de Art. 37 LDC):**
   - La app **no emite diagnósticos médicos, psiquiátricos ni nutricionales**, ni brinda psicoterapia clínica automatizada.
   - El usuario declara contar con **evaluación médica y certificado de aptitud física vigente** para realizar entrenamiento de fuerza/acondicionamiento, y se compromete a suspender la sesión ante mareos, dolor agudo o malestar y consultar a un médico.
   - En sesiones 1-a-1 con el Lic. Mariano Cáceres o profesionales matriculados, toda orientación psicológica se rige por las leyes de ejercicio profesional aplicables y consentimiento informado específico.
3. **Propiedad Intelectual (Ley 11.723 y Ley 22.362):** Titularidad exclusiva del código fuente, catálogo de reglas, diseño visual y marca **Entrenhábitos**; licencia de uso personal e intransferible; prohibición expresa de ingeniería inversa, scraping masivo o pruebas de intrusión no autorizadas sobre entornos productivos (remitiendo a Ley 26.388).
4. **Suscripciones, Botón de Arrepentimiento y Baja (si se cobran planes):** Plazo de **10 días corridos** sin costo (Art. 34 Ley 24.240 y Art. 1110 CCyCN) y enlace visible en pie de página / pantalla de acceso.
5. **Ley Aplicable y Jurisdicción:** Leyes de la República Argentina. Para relaciones de consumo rige el juez correspondiente al domicilio del consumidor (Art. 36 Ley 24.240 / Art. 1109 CCyCN); para contratos comerciales B2B entre empresas, jurisdicción ordinaria pactada (ej. Tribunales Ordinarios de la jurisdicción del titular en Argentina).

---

## 4. Ideas de Implementación Práctica Dentro de la App (UX Legal Sin Fricción)

1. **Modal/Rutas Integrales `/privacidad` y `/terminos` accesibles sin login** desde el pie de página de `LoginView` y desde el perfil de usuario.
2. **Doble Checkbox de Consentimiento Explícito + Trazabilidad en SQL:**
   - En `POST /api/auth/register` y en el primer ingreso del alumno real, pedir aceptación explícita de:
     - `[ ] Acepto los Términos, Condiciones y Deslinde de Aptitud Física.`
     - `[ ] Otorgo mi consentimiento expreso (Art. 7 Ley 25.326) para el tratamiento de mis datos de hábito y bienestar, incluyendo alojamiento cloud en Brasil/EE. UU.`
   - Guardar en PostgreSQL (`consentimientos_legales`): `usuario_id`, `version_terminos`, `version_privacidad`, `acepto_datos_sensibles`, `acepto_transferencia_intl`, `ip_origen`, `fecha_utc` (prueba irrefutable ante la AAIP).
3. **Panel "Mi Privacidad y Mis Datos" (Cumplimiento Autogestionado de Derechos ARCO):**
   - **Exportar mis datos (Acceso / Portabilidad):** Botón que llama a `GET /api/students/:id/export` y descarga un JSON con perfil, plan, check-ins y acuerdos.
   - **Corregir perfil (Rectificación):** Edición de nombre/edad/profesión y correo.
   - **Eliminar mi cuenta y datos (Supresión - Res. 47/2018):** Botón con doble confirmación que borra físicamente en cascada el usuario y sus registros de salud/hábitos.
4. **Módulo Exclusivo `ADMIN` ("Torre de Control y Seguridad"):**
   - Requerimiento solicitado por el propietario/administrador (`rol === 'ADMIN'`, estrictamente inaccesible a `ALUMNO` y separada de la vista cliente).
   - Muestra en tiempo real: estado de salud Supabase (`pg` latencia y conteos), logs estructurados de eventos de seguridad (intentos fallidos de login `401`, rechazos RBAC `403`, errores `5xx`), registro de consentimientos aceptados y estado de backups/políticas.
5. **Botón de Arrepentimiento y Baja Visible:** Activo en footer desde la pantalla inicial antes de loguearse si se habilitan planes pagos.

---

## 5. Protocolo de Ciberseguridad y Plan de Pruebas Ofensivas/Defensivas (Res. 47/2018 + OWASP)

> **Regla de Oro Antes de Simular Ataques:** Las pruebas de simulación de ataques (*Red Team / Pentesting*) deben ejecutarse **únicamente contra nuestro entorno local controlado (`localhost` o servidor efímero en `test`)**, nunca realizando denegación de servicio (`DoS`) o fuzzing agresivo sobre cuentas Free de terceros como Supabase Cloud o Netlify CDN (para evitar bloqueos automáticos de IP/WAF).

### 5.1 Matriz de Amenazas y Hardening a Implementar Antes de las Pruebas
| Vector OWASP API / App | Riesgo en Entrenhábitos | Defensa Técnica a Implementar |
| :--- | :--- | :--- |
| **API1: BOLA / IDOR** | Que un alumno consulte `GET /api/students/4/summary` o modifique check-ins de otro. | Ya blindado con `requireStudentAccess(db)` (`HTTP 403`), más validación explícita en rutas hijas (`/interventions/:appliedId`, `/prescriptions/:id`). |
| **API2: Broken Authentication** | Ataques de fuerza bruta al `/api/auth/login` o robo/falsificación de tokens JWT. | Sumar **Rate Limiting** por IP/email en `/api/auth/*` (ej. `express-rate-limit`, máx. 10 intentos / 15 min), exigir `JWT_SECRET` fuerte en producción sin fallback predecible, y headers `HttpOnly` / expiración corta o revocación de sesión. |
| **API3: Mass Assignment & Injection** | Inyección SQL o envío de `rol: "ADMIN"` en `POST /api/auth/register`. | Validación estricta Zod (esquemas sin `.passthrough()` en auth/coach, `rol` fijado server-side `'ALUMNO'`) + 100% consultas parametrizadas (`$1, $2`). |
| **API4: Unrestricted Resource Consumption** | Flood de requests grandes o creación infinita de entrevistas/check-ins. | `express.json({ limit: '100kb' })` en producción, rate limiter global `/api/*`, y topes por usuario/día. |
| **API8: Security Misconfiguration (Headers & Logs)** | Clickjacking, MIME sniffing, fuga de stack traces o logs con contraseñas/PII. | Configurar `helmet` con **CSP estricta** (`Content-Security-Policy`), `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, desactivar `X-Powered-By`, sanitizar logs (nunca loguear `Authorization` ni `password`). |

### 5.2 Batería de Ataques Simulados Propuesta (`tests/security.pentest.test.mjs`)
Cuando autorices pasar a código e implementar el hardening, ejecutaremos una suite automatizada de simulación de ataques reales sobre nuestra API local comprobando defensa 100%:
1. **IDOR / Escalada Vertical y Horizontal:** Alumno intenta leer dossier coach, aceptar prescripción ajena, o inyectar `"rol": "ADMIN"` al registrarse → debe rechazar con `403` / ignorar rol.
2. **Inyección SQL Clásica y Fail-Closed Bypass:** Enviar `' OR '1'='1`, `; DROP TABLE usuarios;--`, caracteres `%_` en `GET /api/coach/students?q=...` y `POST /api/auth/login` → cero errores 500, cero fuga de filas.
3. **XSS Almacenado en Notas/Acuerdos/Nombres:** Enviar `<script>alert(1)</script><img onerror=...>` en onboarding, check-in y acuerdo 1-a-1 → verificar sanitización/rechazo y renderizado seguro en React (sin `dangerouslySetInnerHTML`).
4. **JWT Tampering & Alg `none`:** Enviar token alterado en payload, expirado, o firmado con `"alg": "none"` → siempre `401 UNAUTHORIZED`.
5. **Fuerza Bruta / Credential Stuffing:** Enviar >12 logins inválidos seguidos → debe disparar `429 TOO MANY REQUESTS` y registrar evento en auditoría para el módulo `ADMIN`.
6. **Payload Bomb / DoS de JSON:** Enviar JSON > limite permitido → debe rechazar con `413 Payload Too Large` sin colgar el servidor.

---

## 6. Estado de Implementación Verificada — Proceso 1 (Centro de Confianza Legal AR, FAQ y Derechos ARCO)

Completado el **28/11/2026**:

1. **Esquema SQL (`backend/sql/003_legal_compliance_arco.sql`) aplicado en PostgreSQL (Supabase Cloud) y PGlite:**
   - Tablas `consentimientos_legales` y `solicitudes_arco_arrepentimiento` ambas con **Row Level Security (`ENABLE ROW LEVEL SECURITY`)** e índices analíticos.
2. **Módulos Backend (`backend/src/data/legalContent.js`, `backend/src/services/legalService.js`, `backend/src/routes/legal.routes.js`):**
   - `GET /api/legal/documents`: Política de Privacidad B2C, Anexo B2B para Gimnasios/Empresas (Art. 25), Términos y Deslinde Médico, Leyenda AAIP y 10 Preguntas Frecuentes (FAQ).
   - `POST /api/auth/register` (`auth.routes.js` + `authService.js`): validación estricta Zod + servicio que rechaza con HTTP `400` cualquier alta sin ambos checkboxes obligatorios (`aceptoTerminos` y `aceptoDatosSensibles`), registrando fecha UTC, versión (`1.0.0-AR`), IP y User-Agent en `consentimientos_legales`.
   - `POST /api/legal/arrepentimiento`: endpoint público sin login (Res. 424/2020) con emisión inmediata de `codigoTramite`.
   - Endpoints ARCO autenticados: `GET /api/legal/my-privacy`, `PATCH /api/legal/my-privacy/preferences` (**Oposición**), `GET /api/legal/my-data/export` (**Acceso JSON sin `password_hash`**), `PATCH /api/legal/my-data/rectify` (**Rectificación**) y `DELETE /api/legal/my-account` (**Cancelación / Supresión en cascada** con anonimización de correo y nombre en constancias históricas y protección `403 DEMO_ACCOUNT_PROTECTED` para cuentas demo compartidas).
3. **Frontend (`frontend/src/components/TrustCenterModal.jsx` + integración en `LoginView`, `App.jsx`, `StudentShell` y `CoachShell`):**
   - Modal completo con 5 pestañas (**Privacidad B2C/B2B**, **Términos y Deslinde**, **Preguntas Frecuentes con buscador + consulta**, **Mis Derechos ARCO en vivo** y **Botón de Arrepentimiento**).
   - Acceso directo por URL pública (`/privacidad`, `/terminos`, `/faq`, `/arco`, `/arrepentimiento`), footer legal en pantalla de acceso, checkboxes sin pre-tildar en registro y acceso desde el botón de escudo en Alumno y Coach.
4. **Suites Verificadas:** `api.e2e.test.mjs` (`6/6 PASS` incluyendo Test 6 legal completo), `supabase.integration.test.mjs` (`4/4 PASS` en vivo contra Supabase Cloud), `serverless.test.mjs` (`1/1 PASS`), `tests/e2e_verification.mjs` (`43/43 PASS`) y `vite build` (`2189` módulos).

---

## 7. Estado de Implementación Verificada — Proceso 2 (Torre de Control `ADMIN`, Auditoría `004` y Actualización PWA Controlada)

Completado el **28/11/2026**:

1. **Esquema SQL (`backend/sql/004_admin_security_audit.sql`):** tabla `logs_seguridad_auditoria` (`15/15` tablas en Supabase Cloud con `ENABLE ROW LEVEL SECURITY`).
2. **Auditoría Determinista (`backend/src/services/auditService.js`, `backend/src/middleware/errorHandler.js`):** captura síncrona pre-respuesta de intentos `401`, `403`, `429`, `>= 500` y accesos exitosos `ADMIN_LOGIN` sanitizando rutas, tokens y contraseñas.
3. **Endpoints Privados (`backend/src/routes/admin.routes.js`, `adminService.js`) y Provisioning (`ensureAdmin.js`):** protegidos globalmente por `requireRole('ADMIN')` para telemetría DB/RLS, visor filtrado de logs, auditoría y gestión de trámites ARCO/Arrepentimiento y rotación de contraseña admin (`admin_principal` fuera de cuentas demo).
4. **Consola `AdminShell.jsx` + Actualización PWA Sin Sorpresas (`useAppUpdate.js`, `UpdatePromptBanner.jsx`, `sw.js`, `vite.config.js`):** panel privado con 4 pestañas + aviso de nueva versión con opciones **«Instalar ahora»** / **«Luego»**.
5. **Suites Verificadas:** `api.e2e.test.mjs` (`7/7 PASS` incluyendo Test 7 de Torre de Control `ADMIN` y auditoría), `supabase.integration.test.mjs` (`4/4 PASS`), `serverless.test.mjs` (`1/1 PASS`), `tests/e2e_verification.mjs` (`43/43 PASS`) y `vite build` (`2192` módulos, `version.json` y `sw.js` validados).

---

## 8. Estado de Implementación Verificada — Proceso 3 (Auditoría Defensiva Local y Hardening OWASP API `SEC-01`..`SEC-10`)

Completado el **29/11/2026**:

1. **Migración [`backend/sql/005_security_hardening_tokens.sql`](../backend/sql/005_security_hardening_tokens.sql):** añade `token_version INT NOT NULL DEFAULT 1` en `usuarios`, aplicada idempotentemente en Supabase Cloud y PGlite local.
2. **Registro Formal y Remediación (`SEC-01` a `SEC-10`) en [`docs/R11_AUDITORIA_SEGURIDAD_Y_HARDENING.md`](./R11_AUDITORIA_SEGURIDAD_Y_HARDENING.md):**
   - Revocación inmediata de JWT al rotar contraseña `ADMIN` o eliminar cuenta vía ARCO (`createRequireAuth(db)` + `tv`), algoritmo fijado a `HS256` y `JWT_SECRET` Fail-Closed en producción (`assertSafeJwtSecret`).
   - Rate limiting en memoria (`backend/src/middleware/rateLimit.js`) en `/api/auth/login`, `/api/auth/register`, `/api/legal/arrepentimiento` y `/api/*` con captura automática `RATE_LIMITED` en auditoría.
   - Aislamiento multi-tenant estricto entre coaches (`u.coach_asignado_id = $1`, eliminando visibilidad de huérfanos `NULL` por otros coaches), eliminación de `.passthrough()` en onboarding, tope JSON `100kb` (`413`), headers CSP/helmet/`netlify.toml` endurecidos, ocultamiento de `err.detail` SQL en producción, mitigación de enumeración por timing (`DUMMY_PASSWORD_HASH`), kill-switch `ENABLE_DEMO_MODE` y política de contraseña mínima de 8 caracteres.
3. **Suite Defensiva Automatizada Local ([`backend/tests/security.audit.test.mjs`](../backend/tests/security.audit.test.mjs)):** `npm.cmd --prefix backend run test:security` ejecutando 11 bloques de pruebas en memoria (`127.0.0.1` + PGlite) sin tráfico externo.

