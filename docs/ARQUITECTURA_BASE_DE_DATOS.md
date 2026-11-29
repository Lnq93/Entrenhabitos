# Arquitectura Completa de Base de Datos — Entrenhábitos (PostgreSQL 17 / Supabase)

**Proyecto:** Entrenhábitos — Plataforma de Adherencia y Formación de Hábitos en el Gimnasio  
**Última Actualización:** Domingo 29/11/2026 — 18:20 (`GMT-3`) · Versión `v2.6.0`  
**Motor Productivo:** PostgreSQL 17 en Supabase Cloud (`sa-east-1`)  
**Motor de Pruebas Locales:** PGlite en memoria (`@electric-sql/pglite`)  
**Política de Seguridad:** Row Level Security (**RLS Fail-Closed**) habilitada en el **100% de las tablas (19/19)**  
**Fuente de Verdad SQL:** [`backend/sql/`](../backend/sql/) (`001`, `003`, `004`, `005`, `006`, `007` + semilla idempotente `002`)

> [!IMPORTANT]
> Este documento consolida y actualiza el diseño relacional productivo vigente de **19 tablas**, ampliando el esquema previo de 15 tablas y el borrador inicial de 9 tablas en [`docs/R6_ARQUITECTURA_TECNICA_REACT_SQL.md`](./R6_ARQUITECTURA_TECNICA_REACT_SQL.md).

---

## 1. Visión General de la Arquitectura de Datos

Entrenhábitos utiliza un modelo relacional estricto orientado a telemetría conductual causa-efecto, autenticación moderna (tokens SHA-256 y Passkeys FIDO2), cumplimiento normativo argentino (Ley `25.326` / `24.240`) y auditoría de ciberseguridad:

1. **Aislamiento de Red (Zero Direct Client Access):** Ni el frontend React ni ningún cliente anónimo con `publishable_key` / `anon` consulta PostgREST directamente. Todas las **19 tablas** tienen `ENABLE ROW LEVEL SECURITY` sin políticas públicas permisivas (*Fail-Closed* por defecto en PostgreSQL). Únicamente la API Node.js/Express (local o Netlify Functions serverless) se conecta por PostgreSQL TLS (`pg`) usando credenciales privilegiadas en variables de entorno protegidas.
2. **Paridad Local vs. Cloud:** Las mismas migraciones SQL (`001`, `003`, `004`, `005`, `006`) y semilla idempotente (`002`) corren tanto sobre PostgreSQL 17 en Supabase como sobre PGlite en memoria durante la suite automatizada.
3. **5 Dominios Funcionales en 19 Tablas:**
   - **Identidad y Cohorte (1):** `usuarios`
   - **Catálogos Maestros y Metadatos (3):** `catalogo_barreras`, `catalogo_intervenciones`, `app_metadata`
   - **Núcleo Conductual, Planes Duales y Seguimiento 1-a-1 (8):** `perfiles_adherencia`, `planes_semanales`, `sesiones_plan_dual`, `checkins_adherencia`, `intervenciones_aplicadas`, `pesos_intervenciones_usuario`, `entrevistas_1a1`, `prescripciones_coach`
   - **Cumplimiento Legal AR y Auditoría de Seguridad (3):** `consentimientos_legales`, `solicitudes_arco_arrepentimiento`, `logs_seguridad_auditoria`
   - **Autenticación Moderna, Biometría WebAuthn y Web Push (4 — Migración `006`):** `tokens_autenticacion`, `webauthn_credenciales`, `webauthn_desafios`, `push_suscripciones`

### 1.1. Guía Rápida en Lenguaje Simple: Qué es RLS y Qué Guarda Cada Una de las 19 Tablas

> **¿Qué significa RLS (*Row Level Security* / Seguridad a Nivel de Fila)?**  
> Imaginá que la base de datos tiene **19 carpetas cerradas con llave**. Con **RLS activado en las 19/19 tablas**, aunque alguien intentara entrar desde afuera por su cuenta sin pasar por las reglas del servidor, la base de datos **bloquea por defecto toda lectura y escritura**. Cada persona solo puede acceder a **sus propias filas** (por ejemplo, un alumno ve únicamente su plan y sus registros; un entrenador ve solo a los alumnos asignados a su cohorte; y nadie ve contraseñas ni trámites ajenos).

| # | Tabla en Base de Datos | Nombre Simple | Qué guarda (en palabras cotidianas) | Filas / Datos principales | Regla RLS (Quién accede) |
| :-: | :--- | :--- | :--- | :--- | :--- |
| **1** | `usuarios` | Cuentas y Perfiles | Usuarios registrados (alumnos, coach, admin) | Nombre, correo, clave encriptada (`scrypt`), rol, edad, ocupación, avatar/foto, tema visual, coach asignado, `token_version` | Cero acceso anónimo directo; cada usuario edita solo su perfil y jamás se exponen hashes ni admins. |
| **2** | `catalogo_barreras` | 5 Obstáculos Base | Las 5 familias de frenos al entrenar | Tiempo, energía, cambio de rutina, imprevisto del gym y culpa/todo-o-nada | Solo lectura controlada desde la API; ningún alumno puede alterarla. |
| **3** | `catalogo_intervenciones` | 7 Consejos Base | Las 7 estrategias prácticas de rescate | Título, duración estimada, explicación empática y pasos concretos (`INT-01` a `INT-07`) | Solo lectura controlada desde la API; protege la integridad del método. |
| **4** | `app_metadata` | Control de Versión | Bandera interna para no duplicar demos | Clave de versión y marca de tiempo de inicialización | Uso interno de servidor/migraciones; oculta a usuarios comunes. |
| **5** | `perfiles_adherencia` | Perfil Conductual | Resultado del diagnóstico inicial y métricas | Arquetipo, hipótesis, días meta/semana, semáforo (`verde`/`amarillo`/`rojo`), % constancia, salvataje, retorno promedio | Solo el alumno dueño y su coach asignado (`coach_asignado_id`). |
| **6** | `planes_semanales` | Plan Semanal | Configuración general de la semana | Días por semana acordados, modo Semana de Descarga (`descarga_hasta`), vigencia | Solo el alumno dueño y su coach asignado. |
| **7** | `sesiones_plan_dual` | Días del Plan | Detalle diario completo vs. rápido | Día, horario fijo, gatillo cotidiano, marca de Día Comodín, rutina ideal y rutina mínima | Aislado por pertenencia al plan del alumno y su coach. |
| **8** | `checkins_adherencia` | Registros Diarios | Cada día que el alumno marca cómo le fue | Fecha, estado (`ideal`, `minima`, `missed`, `descanso_protegido`), barrera, energía `1-5`, dificultad `1-5`, tiempo | Cada alumno crea/lee sus registros; el coach solo ve los de sus alumnos asignados. |
| **9** | `intervenciones_aplicadas` | Consejos Entregados | Qué recomendación salió y si sirvió | Registro origen, estrategia aplicada, explicación y feedback (`si`, `parcial`, `no`) | El alumno solo evalúa sus propias recomendaciones. |
| **10** | `pesos_intervenciones_usuario` | Aprendizaje Personal | Qué estrategia prefiere cada persona | Peso calibrado `0.10..1.00` por usuario, barrera y estrategia | Aislado estrictamente por usuario para adaptar sus recomendaciones. |
| **11** | `entrevistas_1a1` | Turnos y Acuerdos | Reuniones 1-a-1 pedidas y cerradas | Fecha, hora, estado, notas del alumno, guion de charla generado, acuerdo y cierre | Solo visibles entre el alumno solicitante y su coach asignado. |
| **12** | `prescripciones_coach` | Mensajes del Coach | Intervenciones enviadas en vivo al alumno | Mensaje de rescate, semana descarga, calibración o acuerdo fijado, y acuse de lectura | Solo accesibles para el coach emisor y el alumno destinatario. |
| **13** | `consentimientos_legales` | Permisos Legales AR | Trazabilidad legal exigida por Ley 25.326 | Versión de términos/privacidad, datos sensibles, apto físico, IP y fecha exacta | Auditado por usuario propio o administrador legal. |
| **14** | `solicitudes_arco_arrepentimiento` | Trámites ARCO / Baja | Pedidos de exportar, corregir, borrar o arrepentirse | Código de trámite, tipo, detalle, estado, plazos y anonimización automática al borrar cuenta | Alta segura sin revelar datos; seguimiento exclusivo de `ADMIN`. |
| **15** | `logs_seguridad_auditoria` | Registro de Seguridad | Intentos fallidos, bloqueos y alertas técnicas | Nivel, código de evento (sin contraseñas), ruta, status HTTP (`401`/`403`/`429`/`5xx`), IP, fecha | Exclusivo del panel privado `ADMIN`; invisible para alumnos y coaches. |
| **16** | `tokens_autenticacion` | Tokens Temporales | Recupero de clave y confirmación de correo | Solo hash SHA-256 irreversible, tipo, expiración y marca de uso único | Nunca sale en claro ni es accesible desde el cliente; verificación interna segura. |
| **17** | `webauthn_credenciales` | Llaves Huella / Face ID | Dispositivos vinculados por biometría | Nombre del dispositivo, llave pública criptográfica (`FIDO2`), contador anti-clonación y último uso | Cada usuario solo lista o revoca sus propios dispositivos. |
| **18** | `webauthn_desafios` | Desafíos Biométricos | Códigos efímeros de 5 min al usar huella/rostro | Challenge único, tipo (`REGISTER`/`LOGIN`), vencimiento y uso único | Acceso exclusivo del servidor para validar firma anti-replay. |
| **19** | `push_suscripciones` | Alertas Web Push | Permisos del navegador para recordatorios | Endpoint de envío, llaves `p256dh`/`auth`, navegador y estado activo | Cada usuario administra únicamente sus propias suscripciones. |

---

## 2. Diagrama Entidad-Relación Completo (19 Tablas)

```mermaid
erDiagram
    usuarios ||--o{ usuarios : "coach_asignado_id (SET NULL)"
    usuarios ||--o| perfiles_adherencia : "1:1 perfil conductual (CASCADE)"
    usuarios ||--o{ planes_semanales : "tiene planes (CASCADE)"
    usuarios ||--o{ checkins_adherencia : "registra checkins (CASCADE)"
    usuarios ||--o{ intervenciones_aplicadas : "recibe intervenciones (CASCADE)"
    usuarios ||--o{ pesos_intervenciones_usuario : "calibra pesos (CASCADE)"
    usuarios ||--o{ entrevistas_1a1 : "alumno_id (CASCADE) / coach_id (SET NULL)"
    usuarios ||--o{ prescripciones_coach : "alumno_id / coach_id (CASCADE)"
    usuarios ||--o{ consentimientos_legales : "otorga consentimientos (CASCADE)"
    usuarios ||--o{ solicitudes_arco_arrepentimiento : "solicita ARCO (SET NULL)"
    usuarios ||--o{ logs_seguridad_auditoria : "actor auditado (SET NULL)"
    usuarios ||--o{ tokens_autenticacion : "tokens SHA-256 (CASCADE)"
    usuarios ||--o{ webauthn_credenciales : "passkeys FIDO2 (CASCADE)"
    usuarios ||--o{ webauthn_desafios : "desafios efimeros (CASCADE)"
    usuarios ||--o{ push_suscripciones : "suscripciones VAPID (CASCADE)"

    catalogo_barreras ||--o{ perfiles_adherencia : "barrera_predominante_id"
    catalogo_barreras ||--o{ checkins_adherencia : "barrera_id"

    catalogo_intervenciones ||--o{ intervenciones_aplicadas : "intervencion_id"
    catalogo_intervenciones ||--o{ pesos_intervenciones_usuario : "intervencion_id"

    planes_semanales ||--o{ sesiones_plan_dual : "contiene 1..7 dias (CASCADE)"
    sesiones_plan_dual ||--o{ checkins_adherencia : "sesion_dual_id (SET NULL)"
    checkins_adherencia ||--o| intervenciones_aplicadas : "1:1 checkin_id (CASCADE)"

    usuarios {
        serial id PK
        varchar codigo_externo UK
        varchar nombre
        varchar email UK
        varchar password_hash
        varchar rol "ALUMNO | COACH | ADMIN"
        int edad "14..110 o NULL"
        varchar profesion
        varchar avatar
        text avatar_url "Preset o WebP <70KB (Mig. 006)"
        boolean email_verificado "Mig. 006"
        timestamptz email_verificado_en "Mig. 006"
        varchar tema_ui "dark | light (Mig. 006)"
        int coach_asignado_id FK
        boolean es_demo
        boolean activo
        int token_version "Revocacion JWT (Mig. 005)"
        timestamptz creado_en
        timestamptz actualizado_en
    }

    tokens_autenticacion {
        serial id PK
        int usuario_id FK
        varchar tipo "RESET_PASSWORD | VERIFY_EMAIL"
        varchar token_hash UK "SHA-256"
        timestamptz expira_en
        timestamptz usado_en
        timestamptz creado_en
    }

    webauthn_credenciales {
        serial id PK
        int usuario_id FK
        text credential_id UK
        text public_key_b64
        bigint counter
        jsonb transports_json
        varchar nombre_dispositivo
        timestamptz creado_en
        timestamptz ultimo_uso_en
    }

    webauthn_desafios {
        serial id PK
        int usuario_id FK
        varchar email_hint
        varchar tipo "REGISTER | LOGIN"
        varchar challenge UK
        timestamptz expira_en
        timestamptz usado_en
        timestamptz creado_en
    }

    push_suscripciones {
        serial id PK
        int usuario_id FK
        text endpoint UK
        text p256dh
        text auth
        varchar user_agent
        boolean activo
        timestamptz creado_en
        timestamptz actualizado_en
    }

    catalogo_barreras {
        varchar id PK "B1_TIME..B5_GUILT"
        varchar codigo_corto
        varchar nombre
        varchar categoria
        text descripcion
        text impacto_tipico
        varchar icono
    }

    catalogo_intervenciones {
        varchar id PK "INT_01..INT_07"
        varchar codigo UK
        varchar titulo
        varchar tipo
        varchar badge
        int duracion_estimada_min
        text descripcion
        text fundamento_conductual
        jsonb pasos_accion_json
    }

    perfiles_adherencia {
        serial id PK
        int usuario_id UK,FK
        varchar arquetipo_key
        varchar arquetipo_nombre
        text hipotesis_activa
        text objetivos
        text estrategia_innegociable
        varchar barrera_predominante_id FK
        int frecuencia_objetivo_sem "1..7"
        varchar alerta_riesgo "verde | amarillo | rojo"
        numeric score_adherencia
        numeric tasa_salvataje_minima
        numeric mttr_dias
        int racha_actual_semanas
        boolean onboarding_completado
        jsonb respuestas_onboarding_json
        timestamptz actualizado_en
    }

    planes_semanales {
        serial id PK
        int usuario_id FK
        int frecuencia_objetivo "1..7"
        boolean preferir_minima
        timestamptz descarga_hasta
        boolean vigente
        timestamptz creado_en
        timestamptz actualizado_en
    }

    sesiones_plan_dual {
        serial id PK
        int plan_id FK
        int orden_dia "1..7"
        varchar dia_semana
        varchar nombre_sesion
        varchar bloque_horario
        varchar gatillo_cotidiano
        boolean es_dia_comodin
        varchar ideal_titulo
        int ideal_duracion_min "20..120"
        jsonb ideal_ejercicios_json
        varchar minima_titulo
        int minima_duracion_min "5..35"
        jsonb minima_ejercicios_json
        boolean preferir_minima
    }

    checkins_adherencia {
        serial id PK
        varchar codigo_externo UK
        int usuario_id FK
        int sesion_dual_id FK
        date fecha
        varchar estado "ideal | minima | missed | descanso_protegido"
        varchar barrera_id FK
        int dificultad "1..5"
        int energia "1..5"
        int tiempo_real_min
        int tiempo_registro_seg
        varchar modo_adaptado
        varchar notas
        timestamptz creado_en
    }

    intervenciones_aplicadas {
        serial id PK
        int checkin_id UK,FK
        int usuario_id FK
        varchar intervencion_id FK
        varchar regla_disparada
        varchar prioridad "low | medium | high | critical"
        text rationale
        varchar feedback_alumno "si | parcial | no"
        timestamptz evaluada_en
        timestamptz creado_en
    }

    pesos_intervenciones_usuario {
        int usuario_id PK,FK
        varchar barrera_id PK
        varchar intervencion_id PK,FK
        numeric peso_efectividad "0.10..1.00"
        timestamptz actualizado_en
    }

    entrevistas_1a1 {
        serial id PK
        varchar codigo_externo UK
        int alumno_id FK
        int coach_id FK
        date fecha
        varchar hora
        varchar estado "pendiente | confirmada | completada | cancelada"
        text notas_alumno
        text acuerdo_sesion
        int puntos_abordados_count
        jsonb resumen_telemetrico_json
        jsonb talking_points_sugeridos_json
        timestamptz completada_en
        timestamptz creado_en
        timestamptz actualizado_en
    }

    prescripciones_coach {
        serial id PK
        varchar codigo_externo UK
        int alumno_id FK
        int coach_id FK
        varchar tipo
        varchar titulo
        text mensaje
        jsonb payload_json
        boolean activa
        boolean fijada
        boolean leida_por_alumno
        timestamptz leida_en
        timestamptz vigente_hasta
        timestamptz creado_en
    }

    app_metadata {
        varchar clave PK
        jsonb valor_json
        timestamptz actualizado_en
    }

    consentimientos_legales {
        serial id PK
        int usuario_id FK
        varchar version_terminos
        varchar version_privacidad
        boolean acepto_terminos_apto_fisico
        boolean acepto_datos_sensibles
        boolean acepto_transferencia_intl
        boolean acepto_comunicaciones
        varchar ip_origen
        varchar user_agent
        timestamptz aceptado_en
    }

    solicitudes_arco_arrepentimiento {
        serial id PK
        varchar codigo_tramite UK
        int usuario_id FK
        varchar tipo
        varchar email_contacto
        varchar nombre_solicitante
        text detalle
        varchar estado "recibida | en_revision | completada"
        timestamptz creado_en
        timestamptz resuelto_en
    }

    logs_seguridad_auditoria {
        serial id PK
        varchar nivel "INFO | WARN | ERROR | CRITICAL"
        varchar codigo_evento
        varchar metodo
        varchar ruta
        int status_http
        int usuario_id FK
        varchar rol_actor
        varchar ip_origen
        varchar user_agent
        varchar detalle_sanitizado
        timestamptz creado_en
    }
```

---

## 3. Diccionario Detallado Tabla por Tabla (1 a 19)

### 3.1. `usuarios` (Migraciones `001`, `005` y `006`)
Fuente única de identidades (`ALUMNO`, `COACH`, `ADMIN`) y relación de cohorte (`coach_asignado_id`).

| Columna | Tipo | Restricciones / FK / Default | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | Identificador numérico autoincremental |
| `codigo_externo` | `VARCHAR(60)` | `UNIQUE NOT NULL` | Código legible estable (ej. `alumno_martin`, `coach_mariano`, `admin_principal`) |
| `nombre` | `VARCHAR(120)` | `NOT NULL` | Nombre completo mostrado en UI y entrevistas |
| `email` | `VARCHAR(150)` | `UNIQUE NOT NULL` | Correo de autenticación (normalizado a minúsculas) |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | Hash `scrypt$<saltHex>$<hashHex>` (nunca expuesto por API) |
| `rol` | `VARCHAR(20)` | `NOT NULL CHECK (rol IN ('ALUMNO', 'COACH', 'ADMIN'))` | Rol RBAC estricto |
| `edad` | `INT` | `CHECK (edad IS NULL OR (edad BETWEEN 14 AND 110))` | Edad del usuario (opcional) |
| `profesion` | `VARCHAR(120)` | Nullable | Contexto ocupacional para perfil conductual |
| `avatar` | `VARCHAR(30)` | `DEFAULT '👤'` | Emoji/avatar identificador de respaldo |
| `avatar_url` | `TEXT` | Nullable | Avatar `preset:<slug>` o foto comprimida `data:image/(webp\|jpeg\|png);base64,...` (<70 KB — Mig. `006`) |
| `email_verificado` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Estado de confirmación del correo electrónico (Mig. `006`) |
| `email_verificado_en` | `TIMESTAMPTZ` | Nullable | Timestamp UTC de verificación de correo (Mig. `006`) |
| `tema_ui` | `VARCHAR(15)` | `NOT NULL DEFAULT 'dark' CHECK (tema_ui IN ('dark','light','cobalt','botanical','obsidian'))` | Preferencia de apariencia sincronizada (Mig. `006` + `007`) |
| `coach_asignado_id` | `INT` | `REFERENCES usuarios(id) ON DELETE SET NULL` | Coach responsable del alumno en la cohorte |
| `es_demo` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Marca perfiles de prueba pública (nunca `ADMIN`) |
| `activo` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Bandera de cuenta activa |
| `token_version` | `INT` | `NOT NULL DEFAULT 1` | Versión de sesión JWT (incrementa al rotar clave o cerrar otros dispositivos — Mig. `005`) |
| `creado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Marca temporal UTC de alta |
| `actualizado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Última modificación |

### 3.2. `catalogo_barreras` (Migración `001`)
Taxonomía MECE oficial de 5 familias de barreras (`B1_TIME`, `B2_ENERGY`, `B3_ROUTINE_DISRUPTION`, `B4_LOGISTICS`, `B5_GUILT_ALL_OR_NOTHING`).

| Columna | Tipo | Restricciones / Default | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(40)` | `PRIMARY KEY` | Clave canónica MECE |
| `codigo_corto` | `VARCHAR(15)` | `NOT NULL` | Código resumido (`B1`..`B5`) |
| `nombre` | `VARCHAR(120)` | `NOT NULL` | Denominación descriptiva |
| `categoria` | `VARCHAR(60)` | `NOT NULL` | Eje (`Temporal`, `Biologica / Energetica`, etc.) |
| `descripcion` | `TEXT` | `NOT NULL` | Explicación conductual |
| `impacto_tipico` | `TEXT` | Nullable | Efecto esperado en la continuidad |
| `icono` | `VARCHAR(15)` | Nullable | Icono visual |

### 3.3. `catalogo_intervenciones` (Migración `001`)
Catálogo oficial de las 7 estrategias adaptativas (`INT_01` a `INT_07`).

| Columna | Tipo | Restricciones / Default | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(30)` | `PRIMARY KEY` | Clave (`INT_01`..`INT_07`) |
| `codigo` | `VARCHAR(20)` | `UNIQUE NOT NULL` | Etiqueta (`INT-01`..`INT-07`) |
| `titulo` | `VARCHAR(160)` | `NOT NULL` | Título accionable |
| `tipo` | `VARCHAR(60)` | `NOT NULL` | Tipo operativo (`activate_minimal_version`, etc.) |
| `badge` | `VARCHAR(60)` | Nullable | Distintivo visual |
| `duracion_estimada_min` | `INT` | `NOT NULL DEFAULT 0` | Tiempo estimado de aplicación |
| `descripcion` | `TEXT` | `NOT NULL` | Guía empática para el alumno |
| `fundamento_conductual` | `TEXT` | `NOT NULL` | Base científica (Fogg / Clear / TCC / Fisiología) |
| `pasos_accion_json` | `JSONB` | `NOT NULL DEFAULT '[]'::jsonb` | Lista ordenada de pasos ejecutables |

### 3.4. `perfiles_adherencia` (Migración `001`)
Estado diagnóstico 1-a-1 del alumno, hipótesis del coach y KPIs calculados de adherencia.

| Columna | Tipo | Restricciones / FK / Default | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | ID del perfil |
| `usuario_id` | `INT` | `UNIQUE NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE` | Relación 1:1 con `usuarios` |
| `arquetipo_key` | `VARCHAR(40)` | `NOT NULL DEFAULT 'PENDIENTE'` | Arquetipo conductual (`PERFECCIONISTA`, etc.) |
| `arquetipo_nombre` | `VARCHAR(120)` | `NOT NULL DEFAULT 'Evaluacion Pendiente'` | Nombre legible del arquetipo |
| `hipotesis_activa` | `TEXT` | `NOT NULL DEFAULT ''` | Hipótesis conductual vigente |
| `objetivos` | `TEXT` | Nullable | Metas declaradas |
| `estrategia_innegociable` | `TEXT` | Nullable | Estrategia central de rescate |
| `barrera_predominante_id` | `VARCHAR(40)` | `REFERENCES catalogo_barreras(id)` | Barrera dominante inferida/observada |
| `frecuencia_objetivo_sem` | `INT` | `NOT NULL DEFAULT 3 CHECK (BETWEEN 1 AND 7)` | Frecuencia semanal realista |
| `alerta_riesgo` | `VARCHAR(15)` | `NOT NULL DEFAULT 'verde' CHECK (IN ('verde','amarillo','rojo'))` | Semáforo de abandono |
| `score_adherencia` | `NUMERIC(5,2)` | `NOT NULL DEFAULT 0.00` | Porcentaje ponderado de adherencia |
| `tasa_salvataje_minima` | `NUMERIC(5,2)` | `NOT NULL DEFAULT 0.00` | % de sesiones salvadas vía Versión Mínima ($TSVM$) |
| `mttr_dias` | `NUMERIC(4,2)` | `NOT NULL DEFAULT 0.00` | Tiempo medio de retorno ($MTTR$) |
| `racha_actual_semanas` | `INT` | `NOT NULL DEFAULT 0` | Semanas activas consecutivas |
| `onboarding_completado` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Indica si completó diagnóstico inicial |
| `respuestas_onboarding_json` | `JSONB` | `NOT NULL DEFAULT '{}'::jsonb` | Respuestas del cuestionario inicial |
| `actualizado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Último recálculo de métricas |

### 3.5. `planes_semanales` (Migración `001`)
Cabecera de planificación semanal con soporte de Semana de Descarga y versionado de vigencia.

| Columna | Tipo | Restricciones / FK / Default | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | ID del plan semanal |
| `usuario_id` | `INT` | `NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE` | Alumno dueño del plan |
| `frecuencia_objetivo` | `INT` | `NOT NULL DEFAULT 3 CHECK (BETWEEN 1 AND 7)` | Cantidad de sesiones semanales |
| `preferir_minima` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Fuerza vista de Escudo Día Difícil |
| `descarga_hasta` | `TIMESTAMPTZ` | Nullable | Vencimiento de Semana de Descarga prescrita |
| `vigente` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Plan activo actual (indexado parcialmente) |
| `creado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Fecha de creación UTC |
| `actualizado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Fecha de última edición UTC |

### 3.6. `sesiones_plan_dual` (Migración `001`)
Días concretos del plan con **Versión Ideal**, **Versión Mínima**, **Anclaje Horario**, **Gatillo Cotidiano** y **Día Comodín**.

| Columna | Tipo | Restricciones / FK / Default | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | ID de sesión |
| `plan_id` | `INT` | `NOT NULL REFERENCES planes_semanales(id) ON DELETE CASCADE` | Plan padre (`UNIQUE (plan_id, orden_dia)`) |
| `orden_dia` | `INT` | `NOT NULL CHECK (BETWEEN 1 AND 7)` | Orden semanal (`1..7`) |
| `dia_semana` | `VARCHAR(20)` | `NOT NULL` | Día (`Lunes`..`Domingo`) |
| `nombre_sesion` | `VARCHAR(120)` | `NOT NULL` | Foco de la sesión |
| `bloque_horario` | `VARCHAR(20)` | Nullable | Hora ancla (ej. `19:30 hs`) |
| `gatillo_cotidiano` | `VARCHAR(180)` | Nullable | *Implementation Intention* ("Apenas cierro...") |
| `es_dia_comodin` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Marca día flexible anti-culpa |
| `ideal_titulo` | `VARCHAR(140)` | `NOT NULL` | Título Versión Ideal |
| `ideal_duracion_min` | `INT` | `NOT NULL CHECK (BETWEEN 20 AND 120)` | Duración Ideal en minutos |
| `ideal_ejercicios_json` | `JSONB` | `NOT NULL DEFAULT '[]'::jsonb` | Ejercicios Versión Ideal |
| `minima_titulo` | `VARCHAR(140)` | `NOT NULL` | Título Versión Mínima |
| `minima_duracion_min` | `INT` | `NOT NULL CHECK (BETWEEN 5 AND 35)` | Duración Mínima en minutos |
| `minima_ejercicios_json` | `JSONB` | `NOT NULL DEFAULT '[]'::jsonb` | Ejercicios Versión Mínima |
| `preferir_minima` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Modo mínimo activado para este día |

### 3.7. `checkins_adherencia` (Migración `001`)
Registro diario (<45s) de cumplimiento, barrera declarada, esfuerzo percibido y descanso protegido.

| Columna | Tipo | Restricciones / FK / Default | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | ID del check-in |
| `codigo_externo` | `VARCHAR(60)` | `UNIQUE` | Identificador externo de semilla/idempotencia |
| `usuario_id` | `INT` | `NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE` | Alumno autor |
| `sesion_dual_id` | `INT` | `REFERENCES sesiones_plan_dual(id) ON DELETE SET NULL` | Sesión planificada asociada |
| `fecha` | `DATE` | `NOT NULL DEFAULT CURRENT_DATE` | Fecha del evento |
| `estado` | `VARCHAR(25)` | `NOT NULL CHECK (IN ('ideal','minima','missed','descanso_protegido'))` | Modalidad reportada |
| `barrera_id` | `VARCHAR(40)` | `REFERENCES catalogo_barreras(id)` | Requerida por `chk_barrera_obligatoria` en `minima`/`missed` |
| `dificultad` | `INT` | `CHECK (IS NULL OR BETWEEN 1 AND 5)` | RPE percibido |
| `energia` | `INT` | `CHECK (IS NULL OR BETWEEN 1 AND 5)` | Batería previa percibida |
| `tiempo_real_min` | `INT` | `NOT NULL DEFAULT 0 CHECK (>= 0)` | Minutos entrenados |
| `tiempo_registro_seg` | `INT` | `NOT NULL DEFAULT 20 CHECK (>= 0)` | Telemetría UX (`<45s`) |
| `modo_adaptado` | `VARCHAR(40)` | Nullable | Variante/adaptación aplicada |
| `notas` | `VARCHAR(500)` | Nullable | Nota breve del alumno |
| `creado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Marca temporal UTC |

> [!NOTE]
> **Invariante de Dominio `chk_barrera_obligatoria`:** `CHECK (estado IN ('ideal', 'descanso_protegido') OR barrera_id IS NOT NULL)` impide registrar sesiones en versión mínima o fallos sin identificar la causa (`barrera_id`).

### 3.8. `intervenciones_aplicadas` (Migración `001`)
Registra qué intervención recomendó `RulesEngine` para cada check-in y el bucle de validación empírica (`¿Te ayudó?`).

| Columna | Tipo | Restricciones / FK / Default | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | ID de intervención aplicada |
| `checkin_id` | `INT` | `UNIQUE NOT NULL REFERENCES checkins_adherencia(id) ON DELETE CASCADE` | Relación 1:1 con el check-in |
| `usuario_id` | `INT` | `NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE` | Alumno receptor |
| `intervencion_id` | `VARCHAR(30)` | `NOT NULL REFERENCES catalogo_intervenciones(id)` | Estrategia sugerida |
| `regla_disparada` | `VARCHAR(50)` | `NOT NULL` | Código de regla (`RULE_TIME_01`, etc.) |
| `prioridad` | `VARCHAR(20)` | `NOT NULL DEFAULT 'high' CHECK (IN ('low','medium','high','critical'))` | Prioridad clínica |
| `rationale` | `TEXT` | Nullable | Explicación contextual mostrada al alumno |
| `feedback_alumno` | `VARCHAR(15)` | `CHECK (IS NULL OR IN ('si','parcial','no'))` | Bucle de validación del alumno |
| `evaluada_en` | `TIMESTAMPTZ` | Nullable | Cuándo evaluó la utilidad |
| `creado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Timestamp UTC |

### 3.9. `pesos_intervenciones_usuario` (Migración `001`)
Memoria bayesiana personalizada de efectividad por par `(usuario_id, barrera_id, intervencion_id)`.

| Columna | Tipo | Restricciones / FK / Default | Descripción |
| :--- | :--- | :--- | :--- |
| `usuario_id` | `INT` | `PK (compuesta) NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE` | Alumno |
| `barrera_id` | `VARCHAR(40)` | `PK (compuesta) NOT NULL DEFAULT 'GENERAL'` | Barrera asociada |
| `intervencion_id` | `VARCHAR(30)` | `PK (compuesta) NOT NULL REFERENCES catalogo_intervenciones(id)` | Intervención evaluada |
| `peso_efectividad` | `NUMERIC(4,2)` | `NOT NULL DEFAULT 0.50 CHECK (BETWEEN 0.10 AND 1.00)` | Peso ponderado actualizado tras feedback |
| `actualizado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Último ajuste bayesiano |

### 3.10. `entrevistas_1a1` (Migración `001`)
Agenda quincenal/preventiva entre alumno y coach con snapshot telemétrico y talking points automáticos.

| Columna | Tipo | Restricciones / FK / Default | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | ID de entrevista |
| `codigo_externo` | `VARCHAR(60)` | `UNIQUE` | Código legible |
| `alumno_id` | `INT` | `NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE` | Alumno |
| `coach_id` | `INT` | `REFERENCES usuarios(id) ON DELETE SET NULL` | Coach asignado |
| `fecha` | `DATE` | `NOT NULL` | Fecha de la cita |
| `hora` | `VARCHAR(10)` | `NOT NULL` | Horario acordado |
| `estado` | `VARCHAR(20)` | `NOT NULL DEFAULT 'pendiente' CHECK (IN ('pendiente','confirmada','completada','cancelada'))` | Estado del turno |
| `notas_alumno` | `TEXT` | Nullable | Contexto previo ingresado por el alumno |
| `acuerdo_sesion` | `TEXT` | Nullable | Compromiso quincenal consensuado |
| `puntos_abordados_count` | `INT` | `NOT NULL DEFAULT 0` | Cantidad de talking points tratados |
| `resumen_telemetrico_json` | `JSONB` | `NOT NULL DEFAULT '{}'::jsonb` | Foto de KPIs al agendar |
| `talking_points_sugeridos_json` | `JSONB` | `NOT NULL DEFAULT '[]'::jsonb` | Guion generado por `RulesEngine` |
| `completada_en` | `TIMESTAMPTZ` | Nullable | Se limpia a `NULL` si la cita se reabre |
| `creado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Timestamp UTC |
| `actualizado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Timestamp UTC |

### 3.11. `prescripciones_coach` (Migración `001`)
Canal bidireccional de intervenciones en vivo del Coach hacia la pantalla Hoy del Alumno.

| Columna | Tipo | Restricciones / FK / Default | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | ID de prescripción |
| `codigo_externo` | `VARCHAR(60)` | `UNIQUE` | Código legible |
| `alumno_id` | `INT` | `NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE` | Alumno destinatario |
| `coach_id` | `INT` | `NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE` | Coach emisor |
| `tipo` | `VARCHAR(30)` | `NOT NULL CHECK (IN ('MENSAJE_RESCATE','SEMANA_DESCARGA','CALIBRAR_FRECUENCIA','ACUERDO_1A1','TURNO_CONFIRMADO'))` | Tipo de acción prescripta |
| `titulo` | `VARCHAR(160)` | `NOT NULL` | Encabezado |
| `mensaje` | `TEXT` | `NOT NULL` | Contenido del mensaje/acuerdo |
| `payload_json` | `JSONB` | `NOT NULL DEFAULT '{}'::jsonb` | Parámetros auxiliares (ej. `descargaHasta`) |
| `activa` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Prescripción vigente |
| `fijada` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Fijada como acuerdo principal |
| `leida_por_alumno` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Acuse de lectura |
| `leida_en` | `TIMESTAMPTZ` | Nullable | Cuándo la marcó como leída |
| `vigente_hasta` | `TIMESTAMPTZ` | Nullable | Expiración |
| `creado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Timestamp UTC |

### 3.12. `app_metadata` (Migración `001`)
Control de versionado interno e idempotencia de seeds (evita re-sembrar si los usuarios fueron modificados o eliminados).

| Columna | Tipo | Restricciones / Default | Descripción |
| :--- | :--- | :--- | :--- |
| `clave` | `VARCHAR(60)` | `PRIMARY KEY` | Nombre de parámetro (ej. `demo_seed_v1`) |
| `valor_json` | `JSONB` | `NOT NULL DEFAULT '{}'::jsonb` | Metadata JSON |
| `actualizado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Última actualización UTC |

### 3.13. `consentimientos_legales` (Migración `003`)
Trazabilidad probatoria del consentimiento expreso según Ley `25.326` (Arts. 5, 7 y 12) y Disp. `60-E/2016`.

| Columna | Tipo | Restricciones / FK / Default | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | ID del consentimiento |
| `usuario_id` | `INT` | `NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE` | Usuario otorgante |
| `version_terminos` | `VARCHAR(30)` | `NOT NULL` | Versión aceptada de T&C / Deslinde Médico |
| `version_privacidad` | `VARCHAR(30)` | `NOT NULL` | Versión aceptada de Política de Privacidad |
| `acepto_terminos_apto_fisico` | `BOOLEAN` | `NOT NULL` | Aceptación expresa de T&C y apto físico |
| `acepto_datos_sensibles` | `BOOLEAN` | `NOT NULL` | Consentimiento expreso Art. 7 datos bienestar |
| `acepto_transferencia_intl` | `BOOLEAN` | `NOT NULL` | Consentimiento hosting cloud Brasil / EE. UU. |
| `acepto_comunicaciones` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Preferencia de recordatorios (revocable) |
| `ip_origen` | `VARCHAR(80)` | Nullable | IP de auditoría al consentir |
| `user_agent` | `VARCHAR(255)` | Nullable | Agente de navegador truncado |
| `aceptado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Fecha UTC exacta |

### 3.14. `solicitudes_arco_arrepentimiento` (Migración `003`)
Registro auditado de derechos ARCO (Acceso, Rectificación, Supresión, Oposición), Botón de Arrepentimiento (Ley `24.240`) y Consultas Legales.

| Columna | Tipo | Restricciones / FK / Default | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | ID de solicitud |
| `codigo_tramite` | `VARCHAR(40)` | `UNIQUE NOT NULL` | Comprobante público (ej. `SUP-...`, `ARRE-...`) |
| `usuario_id` | `INT` | `REFERENCES usuarios(id) ON DELETE SET NULL` | Usuario (se anonimiza a `NULL` tras supresión) |
| `tipo` | `VARCHAR(30)` | `NOT NULL CHECK (IN ('ACCESO_EXPORTACION','RECTIFICACION','CANCELACION_SUPRESION','OPOSICION','ARREPENTIMIENTO','CONSULTA_LEGAL'))` | Tipo de trámite legal |
| `email_contacto` | `VARCHAR(150)` | Nullable | Anonimizado (`NULL`) al completar `CANCELACION_SUPRESION` |
| `nombre_solicitante` | `VARCHAR(120)` | Nullable | Anonimizado (`NULL`) al completar `CANCELACION_SUPRESION` |
| `detalle` | `TEXT` | Nullable | Descripción o notas de seguimiento ADMIN |
| `estado` | `VARCHAR(25)` | `NOT NULL DEFAULT 'recibida' CHECK (IN ('recibida','completada','en_revision'))` | Ciclo de atención |
| `creado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Inicio del trámite (inicio plazo legal 10 días / 5 días hábiles) |
| `resuelto_en` | `TIMESTAMPTZ` | Nullable | Cierre UTC (se limpia a `NULL` si se reabre) |

### 3.15. `logs_seguridad_auditoria` (Migración `004`)
Bitácora persistente de incidentes y acciones críticas consultada por la Torre de Control `ADMIN`.

| Columna | Tipo | Restricciones / FK / Default | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | ID de log |
| `nivel` | `VARCHAR(15)` | `NOT NULL CHECK (IN ('INFO','WARN','ERROR','CRITICAL'))` | Severidad |
| `codigo_evento` | `VARCHAR(60)` | `NOT NULL` | `LOGIN_FAILED`, `UNAUTHORIZED_ACCESS`, `RBAC_FORBIDDEN`, `RATE_LIMITED`, `ADMIN_LOGIN`, `ADMIN_ACTION`, `ADMIN_PASSWORD_CHANGED`, `INTERNAL_ERROR` |
| `metodo` | `VARCHAR(10)` | `NOT NULL` | Método HTTP |
| `ruta` | `VARCHAR(200)` | `NOT NULL` | Endpoint invocado |
| `status_http` | `INT` | `NOT NULL` | Código HTTP devuelto |
| `usuario_id` | `INT` | `REFERENCES usuarios(id) ON DELETE SET NULL` | Actor autenticado si existe |
| `rol_actor` | `VARCHAR(20)` | Nullable | Rol del actor (`ALUMNO`/`COACH`/`ADMIN`) |
| `ip_origen` | `VARCHAR(80)` | Nullable | IP registrada |
| `user_agent` | `VARCHAR(255)` | Nullable | User-Agent truncado |
| `detalle_sanitizado` | `VARCHAR(500)` | Nullable | Resumen sanitizado (jamás guarda contraseñas ni tokens) |
| `creado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Timestamp UTC |

### 3.16. `tokens_autenticacion` (Migración `006`)
Tokens de un solo uso para recuperación de contraseña y confirmación de correo electrónico. Nunca se almacena el token plano en BD, solo su hash `SHA-256`.

| Columna | Tipo | Restricciones / FK / Default | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | Identificador interno |
| `usuario_id` | `INT` | `NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE` | Usuario titular del token |
| `tipo` | `VARCHAR(25)` | `NOT NULL CHECK (tipo IN ('RESET_PASSWORD', 'VERIFY_EMAIL'))` | Flujo de autenticación |
| `token_hash` | `VARCHAR(128)` | `UNIQUE NOT NULL` | Hash `SHA-256` hexadecimal del token enviado |
| `expira_en` | `TIMESTAMPTZ` | `NOT NULL` | Fecha/hora UTC límite de validez |
| `usado_en` | `TIMESTAMPTZ` | Nullable | Fecha/hora UTC de consumo único (impide reutilización) |
| `creado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Timestamp UTC de emisión |

### 3.17. `webauthn_credenciales` (Migración `006`)
Llaves públicas FIDO2 / Passkeys registradas para acceso biométrico sin contraseña (huella / Face ID).

| Columna | Tipo | Restricciones / FK / Default | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | Identificador interno |
| `usuario_id` | `INT` | `NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE` | Propietario de la credencial |
| `credential_id` | `TEXT` | `UNIQUE NOT NULL` | Identificador único WebAuthn emitido por el autenticador |
| `public_key_b64` | `TEXT` | `NOT NULL` | Clave pública en Base64 estándar (`@simplewebauthn/server`) |
| `counter` | `BIGINT` | `NOT NULL DEFAULT 0` | Contador de firmas anti-clonación |
| `transports_json` | `JSONB` | `NOT NULL DEFAULT '[]'::jsonb` | Transportes declarados (`internal`, `hybrid`, etc.) |
| `nombre_dispositivo` | `VARCHAR(100)` | Nullable | Etiqueta legible del dispositivo vinculado |
| `creado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Alta UTC |
| `ultimo_uso_en` | `TIMESTAMPTZ` | Nullable | Último inicio biométrico exitoso |

### 3.18. `webauthn_desafios` (Migración `006`)
Desafíos criptográficos efímeros (TTL 5 minutos) utilizados para registrar o autenticar Passkeys evitando ataques de repetición (*anti-replay*).

| Columna | Tipo | Restricciones / FK / Default | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | Identificador interno |
| `usuario_id` | `INT` | `REFERENCES usuarios(id) ON DELETE CASCADE` | Usuario asociado si corresponde |
| `email_hint` | `VARCHAR(150)` | Nullable | Correo sugerido durante el flujo de login |
| `tipo` | `VARCHAR(20)` | `NOT NULL CHECK (tipo IN ('REGISTER', 'LOGIN'))` | Operación FIDO2 |
| `challenge` | `VARCHAR(255)` | `UNIQUE NOT NULL` | Nonce criptográfico generado por `@simplewebauthn/server` |
| `expira_en` | `TIMESTAMPTZ` | `NOT NULL` | Expiración UTC (5 minutos) |
| `usado_en` | `TIMESTAMPTZ` | Nullable | Marca de consumo único |
| `creado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Timestamp UTC |

### 3.19. `push_suscripciones` (Migración `006`)
Suscripciones Web Push VAPID del navegador/PWA de cada usuario para futuros recordatorios no invasivos.

| Columna | Tipo | Restricciones / FK / Default | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | Identificador interno |
| `usuario_id` | `INT` | `NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE` | Usuario suscripto |
| `endpoint` | `TEXT` | `UNIQUE NOT NULL` | URL del servicio Push del navegador |
| `p256dh` | `TEXT` | `NOT NULL` | Clave pública del cliente para cifrado payload Web Push |
| `auth` | `TEXT` | `NOT NULL` | Secreto de autenticación Push |
| `user_agent` | `VARCHAR(255)` | Nullable | Navegador/dispositivo de la suscripción |
| `activo` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Permite pausar entregas inválidas (`404`/`410`) o revocarlas |
| `creado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Alta UTC |
| `actualizado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Última actualización UTC |

---

## 4. Matriz de Índices Explícitos (18 Índices)

| Índice | Tabla | Columnas / Predicado | Propósito de Rendimiento |
| :--- | :--- | :--- | :--- |
| `idx_usuarios_coach` | `usuarios` | `(coach_asignado_id)` | Filtrado rápido de cohorte por entrenador |
| `idx_perfiles_riesgo` | `perfiles_adherencia` | `(alerta_riesgo)` | Ordenamiento instantáneo del Semáforo Coach |
| `idx_planes_vigente` | `planes_semanales` | `(usuario_id) WHERE vigente = TRUE` | Búsqueda O(1) del plan activo por alumno |
| `idx_sesiones_plan_orden` | `sesiones_plan_dual` | `(plan_id, orden_dia)` | Lectura ordenada Lunes→Domingo del plan dual |
| `idx_checkins_usuario_fecha` | `checkins_adherencia` | `(usuario_id, fecha DESC, id DESC)` | Historial reciente y cálculo de rachas/$MTTR$ |
| `idx_checkins_barrera` | `checkins_adherencia` | `(barrera_id)` | Agregación de barreras frecuentes por alumno |
| `idx_intervenciones_usuario_fecha` | `intervenciones_aplicadas` | `(usuario_id, creado_en DESC)` | Telemetría reciente y pendientes de feedback |
| `idx_entrevistas_alumno_fecha` | `entrevistas_1a1` | `(alumno_id, fecha DESC)` | Próximos turnos e historial 1-a-1 |
| `idx_prescripciones_alumno_activa` | `prescripciones_coach` | `(alumno_id, activa, creado_en DESC)` | Prescripciones activas en pantalla Hoy |
| `idx_consentimientos_usuario_fecha` | `consentimientos_legales` | `(usuario_id, aceptado_en DESC)` | Auditoría de versión legal vigente del usuario |
| `idx_solicitudes_tipo_fecha` | `solicitudes_arco_arrepentimiento` | `(tipo, creado_en DESC)` | Panel de seguimiento ARCO / Arrepentimiento |
| `idx_logs_seguridad_fecha` | `logs_seguridad_auditoria` | `(creado_en DESC, id DESC)` | Feed cronológico en Torre de Control `ADMIN` |
| `idx_logs_seguridad_status` | `logs_seguridad_auditoria` | `(status_http, creado_en DESC)` | Ventana de métricas 24h (`401`/`403`/`429`/`5xx`) |
| `idx_logs_seguridad_codigo` | `logs_seguridad_auditoria` | `(codigo_evento, creado_en DESC)` | Filtrado forense por tipo de evento |
| `idx_tokens_auth_usuario_tipo` | `tokens_autenticacion` | `(usuario_id, tipo, creado_en DESC)` | Validación y caducidad de enlaces temporales |
| `idx_webauthn_cred_usuario` | `webauthn_credenciales` | `(usuario_id)` | Búsqueda rápida de Passkeys por usuario |
| `idx_webauthn_desafios_expira` | `webauthn_desafios` | `(expira_en)` | Control y purga de desafíos expirados |
| `idx_push_suscripciones_usuario` | `push_suscripciones` | `(usuario_id, activo)` | Envío dirigido de notificaciones Web Push |

---

## 5. Seguridad, Políticas RLS y Cascada Legal ARCO

### 5.1. Matriz de Row Level Security (`19/19` Tablas)
La Torre de Control `ADMIN` audita en vivo `pg_tables WHERE schemaname = 'public'` verificando `rowsecurity = TRUE` en las 19 tablas:
- **Migración `001` (12 tablas):** `usuarios`, `catalogo_barreras`, `catalogo_intervenciones`, `perfiles_adherencia`, `planes_semanales`, `sesiones_plan_dual`, `checkins_adherencia`, `intervenciones_aplicadas`, `pesos_intervenciones_usuario`, `entrevistas_1a1`, `prescripciones_coach`, `app_metadata`.
- **Migración `003` (2 tablas):** `consentimientos_legales`, `solicitudes_arco_arrepentimiento`.
- **Migración `004` (1 tabla):** `logs_seguridad_auditoria`.
- **Migración `006` (4 tablas):** `tokens_autenticacion`, `webauthn_credenciales`, `webauthn_desafios`, `push_suscripciones`.

### 5.2. Flujo de Supresión Definitiva ARCO (`DELETE /api/legal/my-account`)

```mermaid
flowchart LR
    REQ["DELETE /api/legal/my-account\n(Confirmacion literal obligatoria)"] --> LOG["Registra comprobante SUP-...\nen solicitudes_arco_arrepentimiento\ncon usuario_id = NULL,\nemail_contacto = NULL,\nnombre_solicitante = NULL"]
    LOG --> PURGE["DELETE FROM usuarios WHERE id = :id"]
    PURGE -->|"ON DELETE CASCADE"| CASC["Borra fisicamente:\n• perfiles_adherencia\n• planes_semanales -> sesiones_plan_dual\n• checkins_adherencia -> intervenciones_aplicadas\n• pesos_intervenciones_usuario\n• entrevistas_1a1 / prescripciones_coach\n• consentimientos_legales\n• tokens_autenticacion / webauthn_credenciales / webauthn_desafios / push_suscripciones"]
    PURGE -->|"ON DELETE SET NULL"| ANON["Conserva traza anonima sin PII:\n• solicitudes_arco_arrepentimiento (usuario_id = NULL)\n• logs_seguridad_auditoria (usuario_id = NULL)"]
```

---

## 6. Ciclo de Migraciones y Operaciones CLI

| Orden | Script SQL | Contenido | Comando CLI |
| :--- | :--- | :--- | :--- |
| 1 | [`001_initial_extended_schema.sql`](../backend/sql/001_initial_extended_schema.sql) | 12 tablas base + índices + RLS | `npm.cmd --prefix backend run db:migrate` |
| 2 | [`003_legal_compliance_arco.sql`](../backend/sql/003_legal_compliance_arco.sql) | `consentimientos_legales`, `solicitudes_arco_arrepentimiento` + RLS | Incluido en `db:migrate` |
| 3 | [`004_admin_security_audit.sql`](../backend/sql/004_admin_security_audit.sql) | `logs_seguridad_auditoria` + 3 índices + RLS | Incluido en `db:migrate` |
| 4 | [`005_security_hardening_tokens.sql`](../backend/sql/005_security_hardening_tokens.sql) | `token_version` en `usuarios` para revocación inmediata de JWT | Incluido en `db:migrate` |
| 5 | [`006_wave1_auth_profile_push_admin.sql`](../backend/sql/006_wave1_auth_profile_push_admin.sql) | Perfil/avatar/tema + 4 tablas (`tokens_autenticacion`, `webauthn_*`, `push_suscripciones`) + RLS | Incluido en `db:migrate` |
| 6 | [`007_ui_themes_expansion.sql`](../backend/sql/007_ui_themes_expansion.sql) | Amplía `chk_usuarios_tema_ui` a 5 paletas (`dark`, `light`, `cobalt`, `botanical`, `obsidian`) | Incluido en `db:migrate` |
| 7 | [`002_seed_demo_data.sql`](../backend/sql/002_seed_demo_data.sql) | Semilla idempotente (`B1..B5`, `INT-01..07`, 5 cuentas demo, 10 sesiones, 13 check-ins) | `npm.cmd --prefix backend run db:seed` |
| 8 | `ensureAdmin.js` | Provisiona/verifica cuenta privada `ADMIN` desde `.env` | `npm.cmd --prefix backend run db:admin` |
