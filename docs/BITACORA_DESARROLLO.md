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

---

## Prompts de Continuidad para Próximas Sesiones

### Prompt — Proceso 2: Módulo Privado `ADMIN` ("Torre de Control y Seguridad")
> *"Siguiendo `docs/R9_CUMPLIMIENTO_LEGAL_AR_Y_CIBERSEGURIDAD.md` y `docs/BITACORA_DESARROLLO.md`, implementá el Proceso 2: creá la migración SQL `logs_seguridad_auditoria`, el middleware de auditoría para intentos `401`/`403`/`429`/`5xx`, los endpoints protegidos exclusivos `requireRole('ADMIN')` (`/api/admin/telemetry`, `/api/admin/security-logs`, `/api/admin/legal-audit`) y una consola web `AdminShell` separada e inaccesible para alumnos y coaches demos. Ejecutá los tests E2E en PGlite y Supabase y documentá todo."*

### Prompt — Proceso 3: Hardening OWASP API y Batería de Ataques Simulados
> *"Siguiendo el Protocolo de Ciberseguridad de `docs/R9_CUMPLIMIENTO_LEGAL_AR_Y_CIBERSEGURIDAD.md`, aplicá el hardening completo en `backend/src/app.js` (rate limit estricto en `/api/auth/*` y `/api/legal/arrepentimiento`, CSP estricta en `helmet`, límite JSON `100kb` → `413` y sanitización de logs) y creá + ejecutá la suite `backend/tests/security.pentest.test.mjs` únicamente contra entorno local efímero (`localhost`/PGlite) simulando IDOR, SQLi, XSS almacenado, manipulación de JWT / `alg: none`, fuerza bruta (`429`) y payload bomb (`413`). Verificá todas las suites y documentá los resultados."*
