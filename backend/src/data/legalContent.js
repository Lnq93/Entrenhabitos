export const LEGAL_VERSIONS = {
  terminos: '1.0.0-AR',
  privacidad: '1.0.0-AR',
  ultimaActualizacion: '2026-11-28'
};

export const LEGAL_DOCUMENTS = {
  jurisdiccion: 'República Argentina',
  versions: LEGAL_VERSIONS,
  resumenEjecutivo:
    'Entrenhábitos protege tus registros de entrenamiento, energía y hábitos como Datos Sensibles bajo la Ley N° 25.326. No vendemos datos a terceros, no realizamos diagnósticos médicos ni psicoterapia automatizada, y podés ejercer en cualquier momento tus derechos ARCO (Acceso, Rectificación, Cancelación y Oposición) o revocar tu suscripción digital sin trabas.',
  leyendaAaip:
    'El titular de los datos personales tiene la facultad de ejercer el derecho de acceso a los mismos en forma gratuita a intervalos no inferiores a seis meses, salvo que se acredite un interés legítimo al efecto conforme lo establecido en el artículo 14, inciso 3 de la Ley Nº 25.326. La AGENCIA DE ACCESO A LA INFORMACIÓN PÚBLICA (AAIP), en su carácter de Órgano de Control de la Ley Nº 25.326, tiene la atribución de atender las denuncias y reclamos que interpongan quienes resulten afectados en sus derechos por incumplimiento de las normas vigentes en materia de protección de datos personales.',
  checkboxesRegistro: {
    terminosYAptoFisico:
      'Acepto los Términos y Condiciones de Uso, la Política de Privacidad y declaro contar con certificado médico / aptitud física vigente para realizar actividad física, entendiendo que Entrenhábitos no brinda diagnóstico médico ni psicoterapia clínica.',
    datosSensiblesYTransferencia:
      'Otorgo mi consentimiento previo, expreso, informado y específico (Art. 7 y Art. 12 de la Ley N° 25.326) para el tratamiento de mis datos personales y de hábitos, energía y bienestar físico/mental, incluyendo su almacenamiento seguro en servidores cloud alojados en Brasil (sa-east-1) y EE. UU. / Edge Global.'
  },
  derechosArco: [
    {
      letra: 'A',
      nombre: 'Acceso y Portabilidad (Art. 14 Ley 25.326)',
      descripcion:
        'Derecho a conocer qué datos personales y conductuales guardamos sobre vos y descargar una copia legible en formato JSON en cualquier momento, de forma gratuita.'
    },
    {
      letra: 'R',
      nombre: 'Rectificación y Actualización (Art. 16 Ley 25.326)',
      descripcion:
        'Derecho a corregir de inmediato tu nombre, edad, profesión o datos de perfil inexactos, incompletos o desactualizados directamente desde tu cuenta.'
    },
    {
      letra: 'C',
      nombre: 'Cancelación / Supresión Irreversible (Res. AAIP 47/2018)',
      descripcion:
        'Derecho a solicitar la eliminación definitiva de tu cuenta, historial de check-ins, planes y notas en cascada, dejando únicamente constancia anonimizada del trámite.'
    },
    {
      letra: 'O',
      nombre: 'Oposición y Gestión de Consentimientos (Art. 16 y 27)',
      descripcion:
        'Derecho a oponerte al envío de comunicaciones o recordatorios no esenciales y revisar el historial fechado de tus consentimientos legales otorgados.'
    }
  ],
  privacidadB2C: {
    titulo: 'Política de Privacidad para Usuarios Finales (B2C)',
    secciones: [
      {
        titulo: '1. Responsable del Tratamiento',
        contenido:
          'Entrenhábitos (proyecto digital operado por su titular / Marca Personal Entrenhábitos, República Argentina — contacto de privacidad: privacidad@entrenhabitos.app) es responsable del tratamiento de los datos personales recolectados a través de esta aplicación web progresiva (PWA).'
      },
      {
        titulo: '2. Categorías de Datos Recolectados (Incluye Datos Sensibles Art. 2)',
        contenido:
          'Recolectamos datos identificatorios (nombre, correo, edad y profesión opcional), datos conductuales y de bienestar (cuestionario inicial, plan semanal ideal/mínimo, check-ins, energía percibida, dificultad, barreras, notas y acuerdos con tu coach) y telemetría mínima de seguridad (sellos temporales UTC e IP de consentimiento conforme a la Res. AAIP 47/2018).'
      },
      {
        titulo: '3. Finalidad Exclusiva y Prohibición de Cesión Publicitaria',
        contenido:
          'Tus datos se usan exclusivamente para calcular métricas de adherencia (MTTR, TSVM y racha resiliente), adaptar tu plan con el motor de reglas y habilitar el acompañamiento 1-a-1 de tu coach asignado. Entrenhábitos jamás vende, alquila ni cede datos personales o sensibles a terceros con fines publicitarios o crediticios.'
      },
      {
        titulo: '4. Transferencia Internacional de Datos (Art. 12 Ley 25.326 y Res. 198/2023)',
        contenido:
          'Para garantizar disponibilidad 24/7 sin depender de servidores domésticos, la base de datos relacional opera en Supabase (región Sudamérica — São Paulo, Brasil, sa-east-1) y la capa web/serverless en Netlify (EE. UU. / red Edge global), ambos bajo cifrado TLS en tránsito, cifrado en reposo y Acuerdos de Procesamiento de Datos (DPA) equivalentes a cláusulas modelo RIPD/AAIP.'
      },
      {
        titulo: '5. Medidas de Seguridad Técnicas (Resolución AAIP N° 47/2018)',
        contenido:
          'Implementamos control de acceso por roles (RBAC), aislamiento lógico Row Level Security (RLS Fail-Closed) en las tablas de PostgreSQL, hash criptográfico scrypt con salt aleatorio para contraseñas, tokens JWT firmados y supresión física en cascada.'
      }
    ]
  },
  privacidadB2B: {
    titulo: 'Anexo de Privacidad para Gimnasios, Estudios y Empresas (B2B)',
    secciones: [
      {
        titulo: '1. Delimitación de Roles (Art. 25 Ley N° 25.326)',
        contenido:
          'Cuando un gimnasio, club o empresa utilice Entrenhábitos para gestionar alumnos o colaboradores, dicha organización actúa como Responsable del Tratamiento y Entrenhábitos opera exclusivamente como Encargado del Tratamiento siguiendo instrucciones documentadas.'
      },
      {
        titulo: '2. Garantía de Licitud y Aislamiento Multitenant',
        contenido:
          'La empresa cliente declara haber recabado el consentimiento previo e informado de sus miembros antes de incorporarlos. Cada entrenador y organización opera lógicamente aislado mediante RBAC, impidiendo consultar o cruzar expedientes de terceros.'
      },
      {
        titulo: '3. Prohibición de Uso Secundario y Purga a 30 Días',
        contenido:
          'Los datos corporativos o de socios nunca se utilizan para entrenar modelos públicos identificables ni se comparten entre competidores. Al finalizar el contrato B2B, la empresa cuenta con 30 días corridos para exportar sus registros antes de la supresión definitiva.'
      },
      {
        titulo: '4. Gestión y Notificación de Incidentes',
        contenido:
          'Ante cualquier brecha verificada que comprometa la confidencialidad o integridad de datos sensibles tratados para la organización, Entrenhábitos notificará al referente designado dentro de las 48 a 72 horas con informe técnico de contención.'
      }
    ]
  },
  terminos: {
    titulo: 'Términos, Condiciones y Deslinde Ético-Profesional',
    secciones: [
      {
        titulo: '1. Naturaleza del Servicio',
        contenido:
          'Entrenhábitos es una plataforma tecnológica de seguimiento de adherencia conductual y planificación dual de entrenamientos físicos (Ideal vs. Versión Mínima). No sustituye evaluación presencial ni servicios médicos de emergencia.'
      },
      {
        titulo: '2. Deslinde Médico, Psicológico y Apto Físico (Leyes 23.277, 26.529 y 26.657)',
        contenido:
          'La aplicación NO emite diagnósticos médicos, nutricionales ni psiquiátricos, ni constituye psicoterapia clínica automatizada. El usuario declara poseer evaluación médica y certificado de aptitud física vigente y se compromete a detener el ejercicio ante dolor agudo, mareo o malestar. El coaching 1-a-1 con profesionales matriculados se rige adicionalmente por las normas de su matrícula.'
      },
      {
        titulo: '3. Propiedad Intelectual y Uso Aceptable (Leyes 11.723, 22.362 y 26.388)',
        contenido:
          'El código fuente, arquitectura adaptativa, diseño visual y marca Entrenhábitos están protegidos bajo derechos de autor y propiedad industrial en Argentina. Se otorga licencia de uso personal no transferible; queda prohibido el scraping masivo o intento de intrusión contra entornos en producción (Ley 26.388 de Ciberdelitos).'
      },
      {
        titulo: '4. Botón de Arrepentimiento y Baja (Ley 24.240, CCyCN Art. 1110 y Res. 424/2020)',
        contenido:
          'En contrataciones digitales pagas, el usuario consumidor tiene derecho a revocar su aceptación dentro de los 10 días corridos desde la contratación o acceso al servicio sin costo ni penalidad mediante el Botón de Arrepentimiento visible sin login previo, recibiendo su código de trámite dentro de las 24 horas.'
      },
      {
        titulo: '5. Ley Aplicable y Jurisdicción',
        contenido:
          'Regido por las leyes de la República Argentina. Para relaciones de consumo resultan competentes los tribunales ordinarios del domicilio del consumidor (Art. 36 Ley N° 24.240), sin perjuicio de las normas de orden público aplicables; para acuerdos comerciales B2B rige la jurisdicción ordinaria argentina pactada.'
      }
    ]
  },
  faqs: [
    {
      id: 'faq-arco',
      categoria: 'Derechos ARCO',
      pregunta: '¿Qué son exactamente los derechos ARCO y cómo los ejerzo acá?',
      respuesta:
        'ARCO significa Acceso (ver y descargar tus datos en JSON), Rectificación (corregir tu nombre, edad o profesión), Cancelación (borrar tu cuenta e historial en forma definitiva) y Oposición (frenar comunicaciones opcionales). Podés ejecutar las cuatro acciones en vivo desde la pestaña «Mis Derechos ARCO» dentro del Centro de Confianza.'
    },
    {
      id: 'faq-sensibles',
      categoria: 'Privacidad',
      pregunta: '¿Por qué la ley argentina considera "datos sensibles" mis registros de gimnasio?',
      respuesta:
        'Porque bajo el artículo 2 de la Ley N° 25.326 los datos vinculados a la salud o condición psicofísica (como tu nivel de energía diaria, fatiga, lesiones o barreras emocionales) tienen protección reforzada y exigen tu consentimiento expreso e independiente antes de ser procesados.'
    },
    {
      id: 'faq-medico',
      categoria: 'Salud y Límites',
      pregunta: '¿Entrenhábitos reemplaza a un médico o a una sesión psicológica clínica?',
      respuesta:
        'No. Es una herramienta de organización conductual y entrenamiento de hábitos. No diagnostica enfermedades ni realiza terapia clínica automatizada. Siempre debés contar con certificado médico / apto físico vigente antes de entrenar.'
    },
    {
      id: 'faq-coach-visibilidad',
      categoria: 'Privacidad',
      pregunta: '¿Quién puede ver mis check-ins, barreras y notas personales?',
      respuesta:
        'Únicamente vos y tu entrenador/coach expresamente asignado mediante reglas estrictas de control de acceso (RBAC). Ningún otro alumno ni gimnasio ajeno puede ver tu historial.'
    },
    {
      id: 'faq-cloud-intl',
      categoria: 'Seguridad y Cloud',
      pregunta: '¿En qué países se guardan mis datos y por qué se informa?',
      respuesta:
        'La base de datos corre en Supabase (São Paulo, Brasil — sa-east-1) y la web/API en Netlify (EE. UU. / Edge Global) con cifrado TLS y acuerdos contractuales de protección (DPA). Informarlo y pedir tu consentimiento cumple con el artículo 12 de la Ley N° 25.326 y la Res. AAIP 198/2023.'
    },
    {
      id: 'faq-exportacion',
      categoria: 'Derechos ARCO',
      pregunta: '¿Qué incluye el archivo JSON cuando uso el botón "Exportar mis datos"?',
      respuesta:
        'Incluye tu perfil básico (sin hash de contraseña ni claves internas), evaluación de adherencia, plan semanal dual, check-ins, intervenciones evaluadas, entrevistas 1-a-1, prescripciones recibidas, historial de consentimientos firmados y solicitudes ARCO previas.'
    },
    {
      id: 'faq-borrado',
      categoria: 'Derechos ARCO',
      pregunta: 'Si elimino mi cuenta desde Cancelación/Supresión, ¿se borra todo realmente?',
      respuesta:
        'Sí. El sistema ejecuta una eliminación física irreversible en cascada sobre tus datos personales, check-ins, planes y notas en PostgreSQL (Res. AAIP 47/2018), conservando solo un comprobante anonimizado sin nombre ni correo con tu código de trámite.'
    },
    {
      id: 'faq-demo',
      categoria: 'Uso Beta',
      pregunta: '¿Por qué no puedo editar ni borrar los perfiles demo como Martín Rossi o Sofía?',
      respuesta:
        'Las cuentas demo son compartidas para probar rápidamente la plataforma. Si querés probar en vivo la Rectificación, la Oposición o la Supresión irreversible de tus datos, simplemente creá una cuenta personal gratuita desde «Nuevo Alumno».'
    },
    {
      id: 'faq-arrepentimiento',
      categoria: 'Consumidor AR',
      pregunta: '¿Cómo funciona el Botón de Arrepentimiento de 10 días?',
      respuesta:
        'Conforme a la Ley N° 24.240, Art. 1110 del CCyCN y la Res. 424/2020, si contratás un plan pago podés revocar la operación dentro de los 10 días corridos sin costo y sin siquiera estar logueado, obteniendo al instante un código de trámite y respuesta dentro de las 24 horas.'
    },
    {
      id: 'faq-b2b',
      categoria: 'Empresas / Gimnasios',
      pregunta: 'Soy dueño de un gimnasio o estudio, ¿cómo aplica esto para mis alumnos?',
      respuesta:
        'En modalidad B2B, tu gimnasio actúa como Responsable del Tratamiento frente a sus socios y Entrenhábitos opera como Encargado del Tratamiento bajo aislamiento multitenant estricto y un Anexo DPA con derecho de exportación y borrado a los 30 días de cierre.'
    }
  ]
};
