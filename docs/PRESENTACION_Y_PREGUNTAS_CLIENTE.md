# Entrenhábitos — Guía Simple para Presentar al Cliente y Preguntas Clave

> **Versión del sistema presentada:** `v2.6.0` (En vivo en [`https://entrenhabitos-app.netlify.app`](https://entrenhabitos-app.netlify.app))  
> **Pensado para:** Presentación con el **Lic. Mariano David Cáceres (`@entrenhabitos`)**  
> **Fecha de preparación:** Domingo 29/11/2026 — 18:15 (`GMT-3`)  
> **Complemento interactivo en pantalla (abrir con doble clic):** [`visualizador_trazabilidad_entrenhabitos.html`](visualizador_trazabilidad_entrenhabitos.html)

---

## 1. Resumen simple de todo lo trabajado hasta hoy

Empezamos con tu borrador de 2 páginas (*Marca Personal: Entrenhábitos*), donde definiste el corazón de tu método: **una app para dejar de abandonar y sostener el gimnasio en la vida real**, entendiendo qué frena a cada alumno y adaptando el plan antes de que tire la toalla.

Desde ese borrador recorrimos tres etapas concretas:

1. **Ordenamos el método y la experiencia de uso:** Convertimos las ideas del borrador en un recorrido simple paso a paso para el alumno (evaluación inicial corta, plan con días difíciles incluidos, registro en menos de 1 minuto, consejos según el obstáculo real y resumen de constancia sin castigos) y un tablero claro para vos como entrenador.
2. **Validamos prototipos iniciales:** Armamos una primera versión web liviana y una app de prueba en celular para validar flujos, preguntas e indicadores antes de construir la plataforma definitiva.
3. **Construimos y publicamos la aplicación web real en la nube:** Hoy Entrenhábitos vive en [`https://entrenhabitos-app.netlify.app`](https://entrenhabitos-app.netlify.app) con base de datos privada en la nube. Funciona en cualquier celular Android, iPhone o computadora, se puede instalar como aplicación directa sin pasar por tiendas, y deja los **perfiles de prueba listos en 1 clic** para que la recorras en la reunión con alumnos ficticios y tu vista de Entrenador.

---

## 2. Lo que pediste en tu Borrador ↔ Qué funciona HOY en la app

Todo lo que anotaste en el documento original está reflejado en pantallas concretas de la aplicación actual.

### A. Tus 5 Funciones Principales

| # | Lo que pediste en el Borrador | Qué pantalla de la app lo resuelve HOY | Cómo funciona |
| :-: | :--- | :--- | :--- |
| **1** | **Proponer una rutina en base a objetivos físicos** | Pestaña **`Inicio`** (5 preguntas) + **`Plan`** (tu semana) | El alumno responde 5 preguntas cortas y recibe su estilo de adherencia, meta semanal realista y su semana dividida en **Plan completo** y **Plan rápido** para días difíciles. *(Nota transparente: hoy priorizamos simplicidad y constancia; si necesitás cargar pesos/series por ejercicio, lo vemos juntos en las preguntas).* |
| **2** | **Detectar las barreras que hacen que no entrenen** | Pestaña **`Registrar`** (y accesos rápidos en **`Hoy`**) | En menos de 1 minuto elige cómo le fue (*Hice Ideal*, *Versión Mínima*, *No Pude Hoy* o *Descanso Protegido*) y marca cuál de los **5 obstáculos reales** apareció (falta de tiempo, poca energía, cambio de rutina, imprevisto del gimnasio o culpa/todo o nada). |
| **3** | **Proponer una intervención diferente según la barrera** | Respuesta inmediata dentro de **`Registrar`** | Al guardar el día, la app detecta el obstáculo elegido y muestra al instante una salida práctica: activar el **Plan rápido** (15–20 min), empezar con una **micro-meta de 2 minutos**, hacer variante en casa, mover al día comodín o volver sin culpa. |
| **4** | **Comprobar si esa intervención ayudó** | Botones de respuesta debajo del consejo en **`Registrar`** | Después de recibir la sugerencia, el alumno toca **«Sí, sirvió»**, **«A medias»** o **«No sirvió»**. Con cada respuesta, el sistema ajusta internamente qué estrategia le funciona mejor a esa persona. |
| **5** | **Con diagnóstico y datos, mantener entrevista personalizada** | Pestaña **`Progreso`** (alumno) + Vista Entrenador (**`Semáforo`**, **`Ficha 360°`**, **`Guion 1-a-1`**, **`Turnos`**) | El alumno ve su constancia y pide una sesión 1-a-1. A vos te llega todo resumido: semáforo de alerta, ficha completa, un **Guion 1-a-1** armado automáticamente con lo que pasó esa semana y un espacio para dejar fijado el acuerdo de la charla. |

---

### B. Los 5 Problemas Frecuentes que querías resolver

| Problema frecuente de tu Borrador | Cómo lo resuelve Entrenhábitos HOY |
| :--- | :--- |
| **1. Empiezan con objetivos demasiado exigentes** | Las 5 preguntas de **`Inicio`** calibran una meta semanal realista para arrancar sin quemarse desde la semana 1. |
| **2. Dependen de tener ganas o sentirse con energía** | Cada día en **`Hoy`** y **`Plan`** tiene un **Plan rápido** (15–20 min) y la regla de empezar con solo 2 minutos cuando baja la energía. |
| **3. Interpretan una sesión perdida como un fracaso** | **Cero retos ni ceros punitivos:** existe **Descanso Protegido**, los días con Plan rápido cuentan como **Días rescatados**, y si falta un día aparece un mensaje empático para retomar al siguiente. |
| **4. Les cuesta reorganizarse cuando cambia su rutina** | Tiene **horario acordado**, etiqueta de **Día Comodín** con botón **«Mover a comodín»** en 1 toque y opciones rápidas si surge un viaje o un imprevisto. |
| **5. Retoman repetidamente, pero no sostienen la práctica** | Mide cuánto tarda el alumno en volver después de una pausa (*Vuelta promedio*), muestra qué barrera se repite y te avisa en el **`Semáforo`** (Verde / Amarillo / Rojo) antes de que desaparezca. |

---

### C. Las 6 Funcionalidades Prioritarias de tu Borrador

| Funcionalidad prioritaria | Dónde se ve y se prueba hoy en vivo |
| :--- | :--- |
| **1. Evaluación inicial** | Pestaña **`Inicio`** del alumno: 5 preguntas paso a paso → arquetipo, meta semanal y clave inicial. |
| **2. Plan semanal realista** | Pestaña **`Plan`** y vista **`Hoy`**: cada día con **Plan completo** (45–60 min) y **Plan rápido** (15–20 min). |
| **3. Registro breve diario (~1 min)** | Pestaña **`Registrar`** (y atajos directos en **`Hoy`**): menos de 45 segundos, mide energía y dificultad (1 a 5). |
| **4. Recomendaciones adaptativas** | Tarjeta automática en **`Registrar`** según el obstáculo + ajuste con **«Sí, sirvió / A medias / No sirvió»**. |
| **5. Panel de seguimiento profesional** | Tu **Vista Coach** con 4 pestañas: **`Semáforo`**, **`Ficha 360°`**, **`Guion 1-a-1`** y **`Turnos`**. |
| **6. Informe de progreso + calendario** | Pestaña **`Progreso`** del alumno + **`Turnos`** del Coach, con solicitud de cita y exportación al calendario del celular/PC. |

---

## 3. Lo que agregamos ADEMÁS de tu borrador (y por qué lo sumamos)

Además de cubrir todo tu borrador, sumamos mejoras concretas pensando en la vida real dentro del gimnasio, el acompañamiento 1-a-1 y la seguridad legal en Argentina:

### A. Día a día en el gimnasio
1. **Horario acordado + Día Comodín en 1 toque (`Hoy` y `Plan`):** Podés acordar día, horario y recordatorio cotidiano (ej. *«al salir del trabajo»*), y si un día se complica, el alumno toca **«Mover a comodín»** sin perder la semana. *Por qué:* resuelve el «¿cuándo lo hago?» de la vida diaria.
2. **Temporizador del Plan rápido + Pantalla despierta:** Botón directo **«Plan rápido»** con cronómetro en pantalla y opción **«Mantener Pantalla»** en **`Plan`** para que el celular no se bloquee entre series. *Por qué:* quita excusas cuando tiene solo 15 minutos y evita que apague el teléfono entrenando.
3. **Funciona aunque se corte internet en el gimnasio:** Si registra su entrenamiento en un subsuelo sin señal, la app lo guarda en el teléfono y lo envía sola apenas recupera conexión. *Por qué:* que nunca se pierda un registro por falta de Wi-Fi.
4. **Batería de Energía (1 a 5) y Descanso Protegido:** Antes o después de entrenar marca cuánta energía tuvo, y puede marcar **Descanso Protegido** sin que su constancia baje ni dispare falsas alarmas. *Por qué:* diferencia cansancio físico real de abandono.

### B. Inclusión, personalización y comodidad visual
5. **Avatares elaborados DiceBear con saludo fitness + Selfie / Galería (`Perfil`):** Integramos **DiceBear** con 20 avatares inclusivos curados + un creador rápido en 5 estilos (*Ilustrado, Editorial, Aventura, Moderno y FitBot*), con una **animación sutil de saludo y flexión de brazo 💪**, además de botones **Selfie** (cámara directa en celular) y **Galería** (compresión liviana automática). *Por qué:* representatividad real, acabado moderno y calidez desde el primer contacto.
6. **5 Paletas de Diseño (2 Base + 3 Tendencias no genéricas) + Fluidez visual (`Perfil → App` y Acceso):** Además de **Noche Atlética** (oscuro) y **Día Minimal** (claro), sumamos **3 temas modernos** para que elijas con Mariano: **`@entrenhabitos` Cobalto & Oro** (identidad de marca), **Salvia & Terracota** (calma mineral cálida) y **Grafito & Coral Eléctrico** (estilo boutique nocturno). Cambiar de tema, moverse entre pestañas o cambiar de alumno en el panel Coach ahora tiene **transiciones fluidas**, **pantallas de carga**, **saludos de bienvenida al ingresar o registrarse** y una **página 404 amigable** si alguien abre un enlace roto.
7. **Instalable como app sin tienda + aviso amable de mejoras:** Se agrega a la pantalla de inicio del teléfono como app común, y cuando sumamos una mejora aparece un aviso discreto arriba (**«Actualizar» / «Después»**) que nunca interrumpe una rutina en curso.

### C. Acompañamiento 1-a-1 para vos como entrenador
8. **Acciones en vivo directo al celular del alumno (`Ficha 360°`):** Con un toque enviás un **Mensaje de Rescate**, activás **Semana de Descarga** (deja priorizado el Plan rápido por 7 días), **Calibrás a 2 días blindados** o **Fijás el Acuerdo Quincenal** arriba de la pantalla **`Hoy`** del alumno, con confirmación de que ya lo leyó. *Por qué:* transformás la charla en acuerdos visibles todos los días.
9. **Turnos con botón directo a tu agenda (`Progreso` y `Turnos`):** Tanto vos como el alumno pueden bajar la cita al calendario del teléfono (Apple, Samsung, Outlook) o abrir **Google Calendar** con 1 toque. *Por qué:* evita olvidos y coordinaciones eternas por chat.
10. **Perfiles de prueba en 1 clic (`Probar en 1 clic`):** Conservamos las tarjetas de prueba de Coach y 4 alumnos distintos en la pantalla de entrada para que puedas testear todo junto con nosotros antes de salir al público.

### D. Seguridad, privacidad y respaldo legal en Argentina
11. **Acceso rápido con Huella o Face ID *(ya listo para probar)*:** Desde **Perfil → Cuenta** podés vincular la huella o rostro del dispositivo y entrar la próxima vez con el botón **«Ingresar con huella / Face ID»**.
12. **Centro de Privacidad y Ayuda argentino:** Al pie del acceso y en el botón de escudo están disponibles **Privacidad**, **Términos** (incluye aviso de apto médico), **Ayuda** (10 preguntas frecuentes), **Mis Datos** (descargar, corregir o borrar la cuenta en 1 clic) y **Arrepentimiento**. *Por qué:* protege tanto a tus alumnos como a tu marca profesional frente a las leyes argentinas.
13. **Panel Privado de Control:** Un tablero oculto (que no aparece en las tarjetas demo) para revisar salud del sistema, intentos fallidos de ingreso, reportes de adherencia y trámites legales sin mezclarlos con tu trabajo de coach.

---

## 4. Qué mejoras quedan para el futuro (para decidir juntos después de probar)

Para no complicar la presentación de hoy y lanzar primero lo más valioso, dejamos separadas estas mejoras para etapas siguientes según lo que vos necesites:

1. **Correos automáticos con dominio propio (recupero de clave, confirmación de mail y resumen diario):** La estructura interna ya quedó preparada, pero la dejamos pausada hasta que definamos un dominio propio (por ejemplo, `@entrenhabitos.com`) para que los correos salgan con tu marca y lleguen a bandeja principal sin caer en spam.
2. **Encender los recordatorios automáticos al celular (Notificaciones):** Ya están preparados dentro de la app (sin costo extra de servicios pagos); solo falta activarlos cuando acordemos qué avisos conviene mandar y en qué horarios para no resultar invasivos.
3. **Botón «Entrar con Google»:** Para que alumnos nuevos entren en un toque con su cuenta de Gmail, junto con el acceso con huella o rostro ya disponible.
4. **Limpieza de pantalla de ingreso al abrir a alumnos reales:** Cuando terminemos estas pruebas con vos y salgamos a público, quitamos la caja de *«Probar en 1 clic»* y las claves precargadas para dejar una pantalla 100% limpia, sumando si hace falta un enlace manual para asistir por WhatsApp a quien olvide su contraseña mientras no haya correos automáticos.
5. **Propuesta especial — Gamificación Anti-Culpa:** En lugar de rachas rígidas que castigan con «cero» cuando alguien viaja o se enferma, armar reconocimientos positivos por **rescatar un día difícil con el Plan rápido**, **cumplir dos semanas sin faltar dos veces seguidas** y **volver rápido tras una pausa**.
6. **Evoluciones opcionales de entrenamiento y cápsulas de audio/video (45s) — Cómo funciona y costos estimados:**
   - Cargar **audios o videos cortos tuyos (45 segundos)** dentro de cada consejo, registro de **kilos/repeticiones** y una **libreta de notas privadas del Entrenador** invisible para el alumno.
   - *Cómo se implementaría el audio/video sin encarecer el arranque:* Con grabador directo desde el celular/navegador comprimido automáticamente (o link privado/no listado) guardado en almacenamiento cloud:

   | Etapa / Escala estimada | Opción recomendada | Capacidad y tráfico incluido | Costo mensual estimado |
   | :--- | :--- | :--- | :--- |
   | **Piloto inicial (hasta ~30 alumnos)** | **Supabase Storage Free** (o audios cortos locales + links YouTube no listados para video) | **1 GB** almacenado (~2.000 audios de 45s o ~70 videos cortos) + **5 GB/mes** de reproducción | **$0 USD/mes** |
   | **Crecimiento moderado con video nativo** | **Cloudflare R2** (para videos propios de la app) | **10 GB/mes** gratis + **$0 por cada descarga/reproducción** (excedente $0,015 USD/GB) | **$0 a ~$2 USD/mes** |
   | **Plataforma masiva B2B / gimnasios** | **Supabase Pro + R2** (o CDN de video) | Supabase Pro (**100 GB** + **250 GB/mes** tráfico) | **$25 USD/mes** base |

---

## 5. Preguntas sencillas para hacerle al cliente en la reunión (Sin tecnicismos)

> **Cómo usarlas:** Recorran juntos la app en vivo (10–15 min) y después usen estas 14 preguntas cortas para definir juntos qué ajustar antes de invitar a los primeros alumnos reales.

### Bloque 1 — Primera impresión, tono y marca
1. **«Al abrir la app y probar las 5 paletas de color (*Noche Atlética*, *Día Minimal*, *`@entrenhabitos` Cobalto & Oro*, *Salvia & Terracota* y *Grafito & Coral*), ¿cuál sentís que refleja mejor la identidad de tu marca y qué textos o nombres ajustarías?»**
   - *Qué nos ayuda a definir:* Elegir la paleta principal oficial y qué temas dejar disponibles para tus alumnos.
2. **«¿Los nuevos avatares inclusivos con saludo fitness (más la posibilidad de armar otros estilos o sacarse una selfie directa) representan bien a tus alumnos actuales, o sumarías algún detalle distinto?»**
   - *Qué nos ayuda a definir:* Validar si la personalización del perfil genera cercanía sin complicaciones.
3. **«Las 5 preguntas iniciales detectan el perfil del alumno automáticamente. En tus entrevistas reales, ¿hay alguna pregunta clave que sí o sí hacés y nos faltó incluir?»**
   - *Qué nos ayuda a definir:* Afinar la evaluación inicial para que no haga trabajo doble en la primera llamada.

### Bloque 2 — Plan semanal, días difíciles y registro diario
4. **«Hoy el Plan muestra cada día con ejercicios simples para no abrumar. ¿Preferís mantenerlo así de liviano y rápido, o necesitás que el alumno anote kilos, series y repeticiones o vea videos de cada ejercicio?»**
   - *Qué nos ayuda a definir:* Decidir si la app sigue enfocada en el hábito puro o si suma planilla de cargas en la siguiente etapa.
5. **«Cuando un alumno activa el Plan rápido de 15–20 minutos en un día complicado, ¿preferís una rutina corta en el gimnasio, una opción express en casa sin materiales, o tener ambas?»**
   - *Qué nos ayuda a definir:* Calibrar el diseño de las rutinas de rescate.
6. **«¿En qué momento imaginás que tus alumnos usen el registro diario: a la tarde *antes* de faltar para que la app los rescate a tiempo, o a la noche como cierre del día?»**
   - *Qué nos ayuda a definir:* Definir el mejor horario y mensaje para los futuros recordatorios al celular.

### Bloque 3 — Obstáculos, consejos y tu toque personal
7. **«Los 5 obstáculos actuales son: falta de tiempo, poca energía, cambio de rutina, imprevisto del gimnasio y culpa de todo o nada. ¿Falta algún motivo real por el que suelen abandonar tus alumnos?»**
   - *Qué nos ayuda a definir:* Asegurar que ningún freno frecuente quede afuera del selector.
8. **«Cuando elegís un obstáculo y la app da un consejo en el momento, ¿qué te parecería poder incrustar ahí un audio o video tuyo de 45 segundos hablándole directo al alumno?»**
   - *Qué nos ayuda a definir:* Medir el valor de sumar material audiovisual tuyo en las recomendaciones.
9. **«Si un alumno falla varios días seguidos y los consejos automáticos no alcanzan, ¿querés que la app le sugiera directamente pedir una reunión 1-a-1 con vos?»**
   - *Qué nos ayuda a definir:* Establecer cuándo pasa de la ayuda automática al contacto humano.

### Bloque 4 — Tu Panel de Coach y las reuniones 1-a-1
10. **«Mirando el Semáforo (Verde / Amarillo / Rojo), ¿cuál es exactamente para vos la señal de alarma para pasar a alguien a Rojo: faltar 2 veces seguidas, varios días sin responder, o mucha dificultad percibida?»**
    - *Qué nos ayuda a definir:* Ajustar el criterio real de alerta temprana según su criterio profesional.
11. **«Probando las 4 acciones en vivo desde la Ficha 360° (Mensaje de rescate, Semana de descarga, Calibrar a 2 días y Fijar acuerdo), ¿hay alguna otra indicación frecuente que te gustaría mandar en 1 clic?»**
    - *Qué nos ayuda a definir:* Completar las herramientas prácticas de intervención del entrenador.
12. **«Sobre el Guion 1-a-1 y los Turnos: ¿necesitás además un espacio de notas privadas que queden guardadas solo para vos y el alumno nunca vea en su pantalla?»**
    - *Qué nos ayuda a definir:* Priorizar la libreta clínica privada en la próxima actualización.

### Bloque 5 — Lanzamiento real y próximos pasos
13. **«Pensando en salir con tus primeros alumnos reales: ¿con cuántos empezarías la primera prueba piloto (por ejemplo, 5 a 10 personas), y preferís darles un acceso directo o que entren también con botón de Google?»**
    - *Qué nos ayuda a definir:* Planificar la transición de perfiles de prueba a alumnos reales y priorizar login con Google / envío por dominio propio.
14. **«Para motivar sin generar culpa, pensamos sumar pequeños premios o medallas positivas que celebren cuando alguien rescata un día difícil con el Plan rápido o vuelve pronto después de faltar, sin castigar jamás con “cero” (usando dinámicas tipo juego para premiar la constancia). ¿Te gustaría incluirlo así o preferís mantener el estilo sobrio actual?»**
    - *Qué nos ayuda a definir:* Definir si sumamos ese sistema positivo de medallas y reconocimientos en la siguiente etapa o lo mantenemos tal como está hoy.

---

## 6. Mini guía de 15 minutos para mostrarle la app hoy

1. **Minutos 1 a 6 — Como Alumno (`Probar en 1 clic` → *Martín Rossi* o *Sofía Pereira*):**
   - Abrí `https://entrenhabitos-app.netlify.app` en el celular y entrá en 1 clic.
   - Mostrá **`Hoy`** (Plan completo vs. Plan rápido, botón **«Mover a comodín»** y el **Plan rápido con temporizador**).
   - Entrá a **`Registrar`**, elegí *Versión Mínima* + *Falta de tiempo*, enviá y mostrá el consejo inmediato con **«Sí, sirvió / A medias / No sirvió»**.
   - Tocá tu nombre arriba a la derecha para mostrar **Perfil** (avatares DiceBear con saludo fitness, selfie/galería, los **5 temas visuales** con transición fluida y Huella/Face ID).
2. **Minutos 7 a 12 — Como Entrenador (`Probar en 1 clic` → *Lic. Mariano Cáceres · Coach*):**
   - Mostrá el **`Semáforo`** (quién necesita atención primero).
   - Abrí a *Carlos Gómez* en **`Ficha 360°`** y tocá **«Recetar Semana Descarga»** o **«Mensaje de Rescate»** para que vea que impacta directo en la pantalla del alumno.
   - Mostrá el **`Guion 1-a-1`** automático y **`Turnos`** con los botones **«Agenda (.ics)»** y **«Google Calendar»**.
3. **Minutos 13 a 15 — Cierre de confianza y preguntas:**
   - Mostrá al pie los botones de **Privacidad**, **Ayuda**, **Mis Datos** y **Arrepentimiento**.
   - Hacé las preguntas del **Bloque 1 al 5** y anotá sus respuestas directo en el visualizador [`visualizador_trazabilidad_entrenhabitos.html`](visualizador_trazabilidad_entrenhabitos.html) (pestaña **«💬 Preguntas para el Cliente»**).
