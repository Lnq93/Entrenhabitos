-- ============================================================================
-- ENTRENHABITOS — SEMILLA DEMO IDEMPOTENTE (PostgreSQL 17 / Supabase)
-- Contrasena para todos los usuarios demo: entrenhabitos123
-- ============================================================================

-- 1. CATALOGO DE BARRERAS CONDUCTUALES (MECE B1 a B5)
INSERT INTO catalogo_barreras (id, codigo_corto, nombre, categoria, descripcion, impacto_tipico, icono)
VALUES
  ('B1_TIME', 'B1', 'Falta de Tiempo / Agenda Saturada', 'Temporal',
   'Reuniones extendidas, jornadas laborales largas o imprevistos de agenda.',
   'Sesion omitida por creencia de que se necesita 1 hora libre completa.', '⏰'),
  ('B2_ENERGY', 'B2', 'Baja Energia / Agotamiento Mental', 'Biologica / Energetica',
   'Cansancio acumulado, mal descanso nocturno o fatiga cognitiva extrema.',
   'Incapacidad de superar la inercia estatica para iniciar la rutina.', '🔋'),
  ('B3_ROUTINE_DISRUPTION', 'B3', 'Cambio de Rutina / Viaje / Imprevisto', 'Logistica / Contextual',
   'Viajes laborales, mudanzas, dias feriados o gimnasio habitual cerrado.',
   'Ruptura del anclaje espacial y horario habitual.', '🌪️'),
  ('B4_LOGISTICS', 'B4', 'Friccion Logistica / Gym Colmado / Clima', 'Operativa',
   'Gimnasio desbordado en hora pico, lluvia torrencial, distancia o trafico.',
   'Aversion al estres adicional del entorno que frena la salida.', '🚗'),
  ('B5_GUILT_ALL_OR_NOTHING', 'B5', 'Desmotivacion / Culpa ("Todo o Nada")', 'Emocional / Volitiva',
   'Sentimiento de haber "arruinado la semana" tras una sesion perdida.',
   'Efecto "What-The-Hell": abandono total tras un pequeno desliz.', '🧠')
ON CONFLICT (id) DO NOTHING;

-- 2. CATALOGO DE INTERVENCIONES ADAPTATIVAS (INT-01 a INT-07)
INSERT INTO catalogo_intervenciones (
  id, codigo, titulo, tipo, badge, duracion_estimada_min, descripcion, fundamento_conductual, pasos_accion_json
)
VALUES
  ('INT_01', 'INT-01', 'Version Minima ("Dia Dificil")', 'activate_minimal_version', 'Rescate de Habito', 18,
   'Realiza 2 o 3 ejercicios multiarticulares clave a ritmo moderado. Tu unico objetivo hoy es preservar la identidad de quien no abandona.',
   'Fogg Behavior Model: Al caer la motivacion o el tiempo, bajamos drasticamente la dificultad para cruzar la linea de accion.',
   '["2 series de Sentadillas en Copa (Goblet Squat) o Prensa (10-12 reps)","2 series de Remo con mancuerna o Jalon al Pecho (10-12 reps)","1 serie de Plancha abdominal (45 segundos)"]'::jsonb),
  ('INT_02', 'INT-02', 'Micro-meta de Entrada (Regla de los 2 Minutos)', 'entry_micrometa', 'Activacion Inmediata', 10,
   'Compromiso exclusivo de ponerte la ropa deportiva, llegar al gimnasio y hacer 5-10 minutos de caminata suave. Tenes permiso explicito de retirarte luego si persiste el agotamiento.',
   'Habitos Atomicos: Superar la inercia estatica de inicio. El 80% de las veces, una vez en movimiento, se continua.',
   '["Ponerse ropa deportiva sin negociar","Trasladarse al gimnasio / espacio de entreno","5 min de caminata o movilidad suave articular","Decision libre: seguis 10 min mas o volves a descansar cumpliendo la micro-meta"]'::jsonb),
  ('INT_03', 'INT-03', 'Reprogramacion Inteligente Sin Culpa', 'smart_reschedule', 'Ajuste de Calendario', 0,
   'Reubicamos esta sesion en la proxima ventana disponible de tu semana sin sobrecargar dias consecutivos y sin deudas emocionales.',
   'Cognitivo-Conductual: Tratar el desvio como un dato de calibracion de agenda, no como una falta moral.',
   '["Mover la sesion al dia siguiente o al fin de semana","No intentar compensar duplicando el entrenamiento","Proteger hidratacion y descanso el resto del dia"]'::jsonb),
  ('INT_04', 'INT_04', 'Entrenamiento Alternativo en Casa / Movilidad Express', 'home_mobility_express', 'Cero Friccion de Traslado', 15,
   'Circuito con peso corporal en el living de tu casa o habitacion de hotel. No requiere maquinas ni traslado.',
   'Mantiene el disparador del habito activo eliminando la friccion logistica de transporte y equipamiento.',
   '["3 rondas: 12 Sentadillas al aire + 10 Flexiones en pared/suelo + 15 Puente de gluteos","3 minutos de estiramiento suave de columna y cadera","Respiracion diafragmatica para bajar cortisol"]'::jsonb),
  ('INT_05', 'INT_05', 'Protocolo "Never Miss Twice" (Blindaje Proxima Sesion)', 'never_miss_twice', 'Proteccion de Cadena', 5,
   'Ayer no se pudo y es parte de la vida. Hoy protegemos la regla de oro: nunca fallar dos veces seguidas. Preparamos la mochila y fijamos la hora innegociable.',
   'James Clear: Un fallo es un accidente, dos fallos consecutivos es el inicio de un nuevo habito de abandono.',
   '["Dejar la ropa deportiva lista hoy mismo a la vista","Bloquear 30 minutos inamovibles en el calendario","Compromiso de hacer al menos la version minima manana"]'::jsonb),
  ('INT_06', 'INT_06', 'Rampa de Retorno Progresivo (Anti-Agujetas)', 'progressive_return_ramp', 'Reinsercion Segura', 25,
   'Tras mas de 7 dias de pausa, volver a la misma intensidad genera dolor muscular extremo (DOMS) y nuevo abandono. Entrenamos al 60% de volumen esta semana.',
   'Fisiologia y Conducta: Evitar la aversion al dolor muscular desmedido que sabotea la reanudacion del habito.',
   '["Reduccion de series a la mitad (2 series por ejercicio)","Dejar 4 repeticiones en reserva (RIR 4, lejos del fallo)","Priorizar la fluidez articular sobre el tonelaje"]'::jsonb),
  ('INT_07', 'INT_07', 'Ventana Horaria de Menor Friccion', 'schedule_window_shift', 'Optimizacion de Contexto', 0,
   'Cambiar el turno del entrenamiento de la tarde/noche (hora pico, cansancio acumulado) a la manana o mediodia.',
   'Arquitectura de Decisiones: Eludir la perdida de fuerza de voluntad por fatiga de decisiones vespertina.',
   '["Probar sesion matutina de 30 min antes de iniciar la jornada","O aprovechar la pausa de almuerzo para una rutina express cerca del trabajo"]'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- 3. USUARIOS DEMO (Coach principal + 4 perfiles arquetipicos de alumno)
-- Hash scrypt de 'entrenhabitos123'
INSERT INTO usuarios (codigo_externo, nombre, email, password_hash, rol, edad, profesion, avatar, coach_asignado_id, es_demo, activo)
VALUES
  ('coach_mariano', 'Lic. Mariano Caceres', 'coach@entrenhabitos.app',
   'scrypt$entrenhabitos_demo_salt_v1_2026$98c932dc9bea42b484cf6eafac874f84ece71b1dee6ed7895d6c68a001e8682ca8d8e315ccde545e7c9e3f33b6cabef81b760ff6645f043497546d76122bc387',
   'COACH', 35, 'Neuropsicologo & Personal Trainer', '🧠', NULL, TRUE, TRUE)
ON CONFLICT (codigo_externo) DO NOTHING;

INSERT INTO usuarios (codigo_externo, nombre, email, password_hash, rol, edad, profesion, avatar, coach_asignado_id, es_demo, activo)
VALUES
  ('alumno_martin', 'Martin Rossi', 'martin@entrenhabitos.app',
   'scrypt$entrenhabitos_demo_salt_v1_2026$98c932dc9bea42b484cf6eafac874f84ece71b1dee6ed7895d6c68a001e8682ca8d8e315ccde545e7c9e3f33b6cabef81b760ff6645f043497546d76122bc387',
   'ALUMNO', 34, 'Abogado Corporativo', '👨‍💼',
   (SELECT id FROM usuarios WHERE codigo_externo = 'coach_mariano'), TRUE, TRUE),
  ('alumno_lucia', 'Lucia Mendez', 'lucia@entrenhabitos.app',
   'scrypt$entrenhabitos_demo_salt_v1_2026$98c932dc9bea42b484cf6eafac874f84ece71b1dee6ed7895d6c68a001e8682ca8d8e315ccde545e7c9e3f33b6cabef81b760ff6645f043497546d76122bc387',
   'ALUMNO', 29, 'Product Manager Tech', '👩‍💻',
   (SELECT id FROM usuarios WHERE codigo_externo = 'coach_mariano'), TRUE, TRUE),
  ('alumno_carlos', 'Carlos Gomez', 'carlos@entrenhabitos.app',
   'scrypt$entrenhabitos_demo_salt_v1_2026$98c932dc9bea42b484cf6eafac874f84ece71b1dee6ed7895d6c68a001e8682ca8d8e315ccde545e7c9e3f33b6cabef81b760ff6645f043497546d76122bc387',
   'ALUMNO', 42, 'Medico de Urgencias', '👨‍⚕️',
   (SELECT id FROM usuarios WHERE codigo_externo = 'coach_mariano'), TRUE, TRUE),
  ('alumno_sofia', 'Sofia Pereira', 'sofia@entrenhabitos.app',
   'scrypt$entrenhabitos_demo_salt_v1_2026$98c932dc9bea42b484cf6eafac874f84ece71b1dee6ed7895d6c68a001e8682ca8d8e315ccde545e7c9e3f33b6cabef81b760ff6645f043497546d76122bc387',
   'ALUMNO', 26, 'Disenadora Grafica Freelance', '🎨',
   (SELECT id FROM usuarios WHERE codigo_externo = 'coach_mariano'), TRUE, TRUE)
ON CONFLICT (codigo_externo) DO NOTHING;

-- 4. PERFILES DE ADHERENCIA
INSERT INTO perfiles_adherencia (
  usuario_id, arquetipo_key, arquetipo_nombre, hipotesis_activa, objetivos, estrategia_innegociable,
  barrera_predominante_id, frecuencia_objetivo_sem, alerta_riesgo, score_adherencia,
  tasa_salvataje_minima, mttr_dias, racha_actual_semanas, onboarding_completado, respuestas_onboarding_json
)
VALUES
  ((SELECT id FROM usuarios WHERE codigo_externo = 'alumno_martin'),
   'PERFECCIONISTA', 'Perfeccionista / Todo o Nada',
   'Fuerte autoexigencia inicial. Considera que menos de 60 minutos "no vale la pena". Excelente respuesta demostrada a la Version Minima de 20 min cuando se le encuadra como preservacion de identidad.',
   'Hipertrofia general, salud cardiovascular y descompresion mental tras el trabajo.',
   'Validacion obligatoria de la Version Minima como exito total.',
   'B1_TIME', 4, 'amarillo', 80.00, 50.00, 2.00, 4, TRUE,
   '{"q_historial":"experimentado_parado","q_motivo_abandono":"tiempo","q_reaccion_fallo":"todo_o_nada","q_disponibilidad":"4_dias","q_version_minima":"duda"}'::jsonb),
  ((SELECT id FROM usuarios WHERE codigo_externo = 'alumno_lucia'),
   'FATIGA_COGNITIVA', 'Fatiga Cognitiva / Agotamiento Mental',
   'Agotamiento mental agudo pasadas las 19 hs. La mayor friccion es trasladarse al gimnasio y cambiarse. La intervencion de movilidad/fuerza de 15 min en casa le permite sostener el habito con alta constancia.',
   'Tonificacion, manejo del estres laboral y salud postural.',
   'Micro-metas de entrada y rutinas en casa sin traslado.',
   'B2_ENERGY', 3, 'verde', 100.00, 25.00, 1.00, 6, TRUE,
   '{"q_historial":"esporadico","q_motivo_abandono":"energia","q_reaccion_fallo":"agotado","q_disponibilidad":"3_dias","q_version_minima":"si_clave"}'::jsonb),
  ((SELECT id FROM usuarios WHERE codigo_externo = 'alumno_carlos'),
   'HORARIOS_CAOTICOS', 'Horarios Caoticos / Turnos Rotativos',
   'Turnos nocturnos rotativos desarticulan la planificacion fija. Tras 2 sesiones perdidas consecutivas aparece desconexion por verguenza de no poder cumplir. Requiere alerta urgente del coach y reestructuracion sin culpa.',
   'Reduccion de dolor lumbar, fuerza funcional y resistencia al estres.',
   'Flexibilidad adaptativa, semanas de contingencia y rescate dinamico.',
   'B3_ROUTINE_DISRUPTION', 3, 'rojo', 25.00, 0.00, 3.00, 0, TRUE,
   '{"q_historial":"esporadico","q_motivo_abandono":"desorganizacion","q_reaccion_fallo":"desborde","q_disponibilidad":"3_dias","q_version_minima":"si_clave"}'::jsonb),
  ((SELECT id FROM usuarios WHERE codigo_externo = 'alumno_sofia'),
   'PENDIENTE', 'Nuevo Ingreso / Evaluacion Pendiente',
   'Perfil nuevo listo para realizar el Onboarding y Diagnostico Inicial interactivo en vivo.',
   'Iniciar entrenamiento de fuerza por primera vez de forma sustentable.',
   'Definir piso realista tras completar diagnostico inicial.',
   NULL, 3, 'verde', 0.00, 0.00, 0.00, 0, FALSE,
   '{}'::jsonb)
ON CONFLICT (usuario_id) DO NOTHING;

-- 5. PLANES SEMANALES VIGENTES (Martin, Lucia, Carlos; Sofia aun no completa onboarding)
INSERT INTO planes_semanales (usuario_id, frecuencia_objetivo, preferir_minima, vigente)
SELECT u.id, 4, FALSE, TRUE FROM usuarios u
WHERE u.codigo_externo = 'alumno_martin'
  AND NOT EXISTS (SELECT 1 FROM planes_semanales p WHERE p.usuario_id = u.id);

INSERT INTO planes_semanales (usuario_id, frecuencia_objetivo, preferir_minima, vigente)
SELECT u.id, 3, FALSE, TRUE FROM usuarios u
WHERE u.codigo_externo = 'alumno_lucia'
  AND NOT EXISTS (SELECT 1 FROM planes_semanales p WHERE p.usuario_id = u.id);

INSERT INTO planes_semanales (usuario_id, frecuencia_objetivo, preferir_minima, vigente)
SELECT u.id, 3, FALSE, TRUE FROM usuarios u
WHERE u.codigo_externo = 'alumno_carlos'
  AND NOT EXISTS (SELECT 1 FROM planes_semanales p WHERE p.usuario_id = u.id);

-- 6. SESIONES DEL PLAN DUAL CON ANCLAJE HORARIO Y DIA COMODIN (10 sesiones en 3 planes)
-- Martin Rossi (4 sesiones)
INSERT INTO sesiones_plan_dual (
  plan_id, orden_dia, dia_semana, nombre_sesion, bloque_horario, gatillo_cotidiano, es_dia_comodin,
  ideal_titulo, ideal_duracion_min, ideal_ejercicios_json,
  minima_titulo, minima_duracion_min, minima_ejercicios_json
)
VALUES
  ((SELECT id FROM planes_semanales WHERE usuario_id = (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_martin') AND vigente = TRUE ORDER BY id ASC LIMIT 1),
   1, 'Lunes', 'Fuerza Torso Superior', '19:30 hs', 'Inmediatamente al salir del estudio juridico', FALSE,
   'Fuerza Torso Superior (60 min)', 60,
   '["Press Banca con Barra - 4x8","Remo con Barra - 4x10","Press Militar con Mancuernas - 3x10","Jalon al Pecho - 3x12"]'::jsonb,
   'Basicos Torso ("Dia Dificil", 20 min)', 20,
   '["Press de Banca con Mancuernas - 2x10","Remo en Polea Baja - 2x10","Elevaciones Laterales - 2x15"]'::jsonb),
  ((SELECT id FROM planes_semanales WHERE usuario_id = (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_martin') AND vigente = TRUE ORDER BY id ASC LIMIT 1),
   2, 'Miercoles', 'Fuerza y Potencia Pierna', '19:30 hs', 'Despues de cerrar expedientes de mitad de semana', FALSE,
   'Fuerza Pierna Completa (60 min)', 60,
   '["Sentadilla Trasera con Barra - 4x8","Prensa Inclinada - 3x12","Peso Muerto Rumano - 4x10","Curl Femoral Tumbado - 3x12"]'::jsonb,
   'Pierna Express ("Dia Dificil", 20 min)', 20,
   '["Sentadillas en Copa (Goblet) con Mancuerna - 2x12","Peso Muerto Rumano con Mancuernas - 2x10","Zancadas Estaticas - 2x10"]'::jsonb),
  ((SELECT id FROM planes_semanales WHERE usuario_id = (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_martin') AND vigente = TRUE ORDER BY id ASC LIMIT 1),
   3, 'Viernes', 'Full Body Funcional', '18:30 hs', 'Antes de volver a casa el viernes', FALSE,
   'Full Body Fuerza y Resistencia (60 min)', 60,
   '["Peso Muerto Convencional - 4x6","Press Inclinado con Mancuernas - 3x10","Dominadas Asistidas o Jalon - 3x10","Plancha Abdominal con Peso - 3x45s"]'::jsonb,
   'Circuito 2 Ejercicios ("Dia Dificil", 15 min)', 15,
   '["Superserie: Prensa de Piernas (2x12) + Jalon al Pecho (2x10)","1 minuto de Plancha final"]'::jsonb),
  ((SELECT id FROM planes_semanales WHERE usuario_id = (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_martin') AND vigente = TRUE ORDER BY id ASC LIMIT 1),
   4, 'Sabado', 'Acondicionamiento y Core', '10:30 hs', 'Despues del desayuno tranquilo del sabado (Dia Comodin)', TRUE,
   'Acondicionamiento y Recuperacion Activa (45 min)', 45,
   '["Remoergometro / Bici estatica - 20 min intervalos suaves","Circuito de Core - 3 rondas","Movilidad de cadera y hombros - 10 min"]'::jsonb,
   'Caminata Rapida y Movilidad (20 min)', 20,
   '["Caminata vigorosa al aire libre o cinta - 15 min","Movilidad articular suave - 5 min"]'::jsonb),

  -- Lucia Mendez (3 sesiones)
  ((SELECT id FROM planes_semanales WHERE usuario_id = (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_lucia') AND vigente = TRUE ORDER BY id ASC LIMIT 1),
   1, 'Martes', 'Gimnasio Empuje y Hombros', '19:15 hs', 'Apenas cierra la notebook del ultimo standup', FALSE,
   'Empuje y Deltoides (50 min)', 50,
   '["Press Banca Inclinado con Mancuernas - 3x10","Press de Hombro Sentada - 3x10","Fondos en Banco - 3x12","Elevaciones Laterales - 3x15"]'::jsonb,
   'Flexiones y Bandas en Casa (15 min)', 15,
   '["Flexiones apoyando rodillas o en pared - 3x10","Aperturas con Banda Elastica - 3x15","Plancha frontal activa - 2x40s"]'::jsonb),
  ((SELECT id FROM planes_semanales WHERE usuario_id = (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_lucia') AND vigente = TRUE ORDER BY id ASC LIMIT 1),
   2, 'Jueves', 'Gimnasio Traccion y Espalda', '19:15 hs', 'Despues de cortar jornada remota (mochila ya armada)', FALSE,
   'Traccion y Postura (50 min)', 50,
   '["Jalon al Pecho Agarre Neutro - 4x10","Remo Gironda en Polea - 3x12","Face Pulls para postura - 4x15","Curl de Biceps con Mancuernas - 3x12"]'::jsonb,
   'Remo con Mancuerna y Plancha en Casa (15 min)', 15,
   '["Remo a una mano con mancuerna - 2x10 por brazo","Pajaro para deltoides posterior - 2x12","Plancha lateral - 2x30s por lado"]'::jsonb),
  ((SELECT id FROM planes_semanales WHERE usuario_id = (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_lucia') AND vigente = TRUE ORDER BY id ASC LIMIT 1),
   3, 'Sabado', 'Pierna y Gluteos', '11:00 hs', 'Media manana sin reuniones (Dia Comodin de recuperacion)', TRUE,
   'Pierna, Cadera y Gluteo (50 min)', 50,
   '["Hip Thrust con Barra - 4x10","Prensa de Piernas - 3x12","Sentadilla Bulgara - 3x10 por pierna","Puente de Gluteos Unilateral - 3x12"]'::jsonb,
   'Movilidad y Peso Corporal en Casa (20 min)', 20,
   '["Puente de gluteos en colchoneta - 3x15","Sentadillas profundas sin peso - 2x15","Estiramiento de psoas - 5 min"]'::jsonb),

  -- Carlos Gomez (3 sesiones)
  ((SELECT id FROM planes_semanales WHERE usuario_id = (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_carlos') AND vigente = TRUE ORDER BY id ASC LIMIT 1),
   1, 'Lunes', 'Fuerza General Funcional', '07:30 hs', 'Antes de entrar al primer pase de sala', FALSE,
   'Fuerza General A (50 min)', 50,
   '["Sentadilla Goblet - 3x10","Remo con Mancuerna - 3x10","Press de Banca con Mancuernas - 3x10","Plancha Abdominal - 3x40s"]'::jsonb,
   'Circuito Rapido de Emergencia (15 min)', 15,
   '["2 rondas: 10 Sentadillas + 10 Flexiones + 30s Plancha"]'::jsonb),
  ((SELECT id FROM planes_semanales WHERE usuario_id = (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_carlos') AND vigente = TRUE ORDER BY id ASC LIMIT 1),
   2, 'Miercoles', 'Fuerza General B', '07:30 hs', 'Antes del turno hospitalario matutino', FALSE,
   'Fuerza General B (50 min)', 50,
   '["Peso Muerto Rumano con Mancuernas - 3x10","Jalon en Polea - 3x10","Press Militar con Mancuernas - 3x10","Bird-Dog y Deadbug - 3 rondas"]'::jsonb,
   'Circuito Rapido de Emergencia (15 min)', 15,
   '["2 rondas: 10 Peso Muerto Mancuernas + 10 Jalon + 30s Core"]'::jsonb),
  ((SELECT id FROM planes_semanales WHERE usuario_id = (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_carlos') AND vigente = TRUE ORDER BY id ASC LIMIT 1),
   3, 'Viernes', 'Cardio y Movilidad Lumbar', '13:00 hs', 'Ventana flexible post-guardia (Dia Comodin)', TRUE,
   'Cardio y Descompresion Lumbar (40 min)', 40,
   '["Eliptica o Cinta continua - 25 min suaves","Descompresion en barra fija y estiramiento lumbar - 15 min"]'::jsonb,
   'Pausa Activa y Movilidad en Guardia (10 min)', 10,
   '["Movilidad de cadera y columna suave - 10 min"]'::jsonb)
ON CONFLICT (plan_id, orden_dia) DO NOTHING;

-- 7. CHECK-INS DIARIOS HISTORICOS (13 check-ins)
INSERT INTO checkins_adherencia (
  codigo_externo, usuario_id, fecha, estado, barrera_id, dificultad, energia, tiempo_real_min, tiempo_registro_seg, notas
)
VALUES
  ('chk_m1', (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_martin'), '2026-10-14', 'ideal', NULL, 2, 4, 60, 18, 'Arranque firme la semana.'),
  ('chk_m2', (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_martin'), '2026-10-16', 'minima', 'B1_TIME', 4, 3, 20, 25, 'Audiencia extendida hasta las 19:30.'),
  ('chk_m3', (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_martin'), '2026-10-18', 'ideal', NULL, 3, 4, 55, 15, 'Buena energia el viernes.'),
  ('chk_m4', (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_martin'), '2026-10-19', 'missed', 'B5_GUILT_ALL_OR_NOTHING', 5, 2, 0, 32, 'Senti que ya habia perdido la semana.'),
  ('chk_m5', (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_martin'), '2026-10-21', 'minima', 'B1_TIME', 3, 3, 18, 20, 'Salve la sesion con la version corta.'),

  ('chk_l1', (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_lucia'), '2026-10-15', 'ideal', NULL, 2, 4, 50, 22, 'Excelente sesion de empuje.'),
  ('chk_l2', (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_lucia'), '2026-10-17', 'minima', 'B2_ENERGY', 3, 2, 15, 19, 'Mucha fatiga de pantalla; hice movilidad y remo en casa.'),
  ('chk_l3', (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_lucia'), '2026-10-19', 'ideal', NULL, 2, 4, 48, 17, 'Volvi con buena energia.'),
  ('chk_l4', (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_lucia'), '2026-10-21', 'ideal', NULL, 3, 4, 52, 14, 'Muy comoda con el ritmo.'),

  ('chk_c1', (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_carlos'), '2026-10-13', 'ideal', NULL, 2, 4, 50, 20, 'Primera sesion antes de guardia.'),
  ('chk_c2', (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_carlos'), '2026-10-15', 'missed', 'B3_ROUTINE_DISRUPTION', 5, 1, 0, 35, 'Cambio imprevisto de guardia nocturna.'),
  ('chk_c3', (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_carlos'), '2026-10-17', 'missed', 'B3_ROUTINE_DISRUPTION', 5, 1, 0, 40, 'Doble turno en urgencias.'),
  ('chk_c4', (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_carlos'), '2026-10-20', 'missed', 'B5_GUILT_ALL_OR_NOTHING', 5, 1, 0, 45, 'Me costo retomar despues de tantos dias.')
ON CONFLICT (codigo_externo) DO NOTHING;

-- 8. INTERVENCIONES APLICADAS PARA LOS CHECK-INS DEMO
INSERT INTO intervenciones_aplicadas (checkin_id, usuario_id, intervencion_id, regla_disparada, prioridad, rationale, feedback_alumno, evaluada_en)
VALUES
  ((SELECT id FROM checkins_adherencia WHERE codigo_externo = 'chk_m2'),
   (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_martin'),
   'INT_01', 'RULE_RESCUE_CONFIRMED_01', 'medium', 'Version minima activada por agenda saturada.', 'si', '2026-10-16T22:10:00Z'),
  ((SELECT id FROM checkins_adherencia WHERE codigo_externo = 'chk_m4'),
   (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_martin'),
   'INT_05', 'RULE_GUILT_05', 'high', 'Protocolo Never Miss Twice ante culpa todo-o-nada.', 'si', '2026-10-20T12:00:00Z'),
  ((SELECT id FROM checkins_adherencia WHERE codigo_externo = 'chk_m5'),
   (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_martin'),
   'INT_01', 'RULE_RESCUE_CONFIRMED_01', 'medium', 'Version minima consolidada sin culpa.', 'si', '2026-10-21T22:00:00Z'),
  ((SELECT id FROM checkins_adherencia WHERE codigo_externo = 'chk_l2'),
   (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_lucia'),
   'INT_04', 'RULE_DISRUPTION_04', 'medium', 'Rutina express en casa por fatiga vespertina.', 'si', '2026-10-17T22:30:00Z'),
  ((SELECT id FROM checkins_adherencia WHERE codigo_externo = 'chk_c2'),
   (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_carlos'),
   'INT_03', 'RULE_DISRUPTION_04', 'medium', 'Reprogramacion por guardia rotativa.', 'parcial', '2026-10-16T10:00:00Z'),
  ((SELECT id FROM checkins_adherencia WHERE codigo_externo = 'chk_c3'),
   (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_carlos'),
   'INT_05', 'RULE_RECOVERY_02', 'critical', '2 faltas consecutivas: alerta preventiva.', 'no', '2026-10-18T11:00:00Z'),
  ((SELECT id FROM checkins_adherencia WHERE codigo_externo = 'chk_c4'),
   (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_carlos'),
   'INT_06', 'RULE_PROT_RAMP_07', 'critical', 'Rampa progresiva y alerta critica al coach.', NULL, NULL)
ON CONFLICT (checkin_id) DO NOTHING;

-- 9. PESOS BAYESIANOS DE INTERVENCIONES POR ALUMNO
INSERT INTO pesos_intervenciones_usuario (usuario_id, barrera_id, intervencion_id, peso_efectividad)
VALUES
  ((SELECT id FROM usuarios WHERE codigo_externo = 'alumno_martin'), 'B1_TIME', 'INT_01', 0.85),
  ((SELECT id FROM usuarios WHERE codigo_externo = 'alumno_martin'), 'B5_GUILT_ALL_OR_NOTHING', 'INT_05', 0.80),
  ((SELECT id FROM usuarios WHERE codigo_externo = 'alumno_lucia'), 'B2_ENERGY', 'INT_04', 0.90),
  ((SELECT id FROM usuarios WHERE codigo_externo = 'alumno_carlos'), 'B3_ROUTINE_DISRUPTION', 'INT_03', 0.35),
  ((SELECT id FROM usuarios WHERE codigo_externo = 'alumno_carlos'), 'B3_ROUTINE_DISRUPTION', 'INT_05', 0.25)
ON CONFLICT (usuario_id, barrera_id, intervencion_id) DO NOTHING;

-- 10. ENTREVISTA 1-A-1 DEMO PRECARGADA
INSERT INTO entrevistas_1a1 (
  codigo_externo, alumno_id, coach_id, fecha, hora, estado, notas_alumno,
  resumen_telemetrico_json, talking_points_sugeridos_json
)
VALUES (
  'req_demo_martin',
  (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_martin'),
  (SELECT id FROM usuarios WHERE codigo_externo = 'coach_mariano'),
  '2026-10-24', '19:00', 'confirmada',
  'Revision de estrategia para dias de audiencias judiciales largas.',
  '{"scoreAdherencia":80,"tasaSalvatajeMinima":50,"rachaActualSemanas":4,"alertaRiesgo":"amarillo","mttrDias":2.0,"totalCheckins":5,"topBarrera":"Falta de Tiempo / Agenda Saturada"}'::jsonb,
  '[{"categoria":"Calibracion de Rutina","tema":"Alto uso de Version Minima (50%)","sugerenciaCoach":"Validar si 4 dias ideales es realista o conviene bajar piso semanal."}]'::jsonb
)
ON CONFLICT (codigo_externo) DO NOTHING;

-- 11. PRESCRIPCION DEMO COACH -> ALUMNO
INSERT INTO prescripciones_coach (
  codigo_externo, alumno_id, coach_id, tipo, titulo, mensaje, payload_json, activa, fijada
)
VALUES (
  'presc_demo_carlos_rescate',
  (SELECT id FROM usuarios WHERE codigo_externo = 'alumno_carlos'),
  (SELECT id FROM usuarios WHERE codigo_externo = 'coach_mariano'),
  'MENSAJE_RESCATE',
  '💬 Mensaje Directo de tu Coach 1-a-1',
  'Hola Carlos! Vi las guardias dobles de esta semana. Cero culpa: acordemos 10 minutos de movilidad al despertar despues de la guardia y el viernes charlamos 1-a-1.',
  '{"origen":"seed_inicial"}'::jsonb,
  TRUE, FALSE
)
ON CONFLICT (codigo_externo) DO NOTHING;

-- 12. CONTROL IDEMPOTENTE DEL SEEDER (Anti-Zombie Seeder)
INSERT INTO app_metadata (clave, valor_json)
VALUES ('demo_seeded', '{"seeded":true,"version":"1.0"}'::jsonb)
ON CONFLICT (clave) DO NOTHING;
