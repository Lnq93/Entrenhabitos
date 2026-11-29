# Textos Legales Base — República Argentina (Borradores Listos para Integrar en Entrenhábitos)

> **Estado:** Borrador completo alineado a Ley 25.326 (AAIP), Res. 47/2018, Disp. 60-E/2016, Res. 198/2023, Ley 24.240 (CCyCN) y Leyes 11.723 / 22.362 / 26.388. Completar los campos entre `[CORCHETES]` antes de publicar comercialmente y validar con asesor letrado local.

---

## 1. Textos Exactos para Checkboxes de Registro (Consentimiento Expreso)

```text
[ ] Acepto los Términos y Condiciones de Uso, la Política de Privacidad y declaro contar con certificado médico / aptitud física vigente para realizar actividad física, entendiendo que Entrenhábitos no brinda diagnóstico médico ni psicoterapia clínica.

[ ] Otorgo mi consentimiento previo, expreso, informado y específico (Art. 7 y Art. 12 de la Ley N° 25.326) para el tratamiento de mis datos personales y datos de hábitos, energía y bienestar físico/mental por parte de [NOMBRE/RAZÓN SOCIAL], incluyendo su almacenamiento seguro en servidores cloud alojados en Brasil (sa-east-1) y EE. UU. / Edge Global.
```

---

## 2. Política de Privacidad para Usuarios Finales (B2C)

### 2.1 Responsable del Tratamiento
**[NOMBRE COMPLETO O RAZÓN SOCIAL DEL TITULAR]** (CUIT **[XX-XXXXXXXX-X]**), con domicilio en **[DOMICILIO LEGAL EN ARGENTINA]** y correo de contacto de privacidad **[privacidad@entrenhabitos.app]** (en adelante, **"Entrenhábitos"**), es el responsable del tratamiento de los datos personales recolectados a través de esta aplicación web progresiva (PWA).

### 2.2 Datos que Recolectamos
1. **Datos de identificación y contacto:** Nombre completo, correo electrónico, edad y ocupación/profesión (opcional).
2. **Datos sensibles de hábitos y bienestar (Art. 2 Ley N° 25.326):** Respuestas del cuestionario inicial de adherencia, frecuencia de entrenamiento, registro de sesiones (*Ideal*, *Versión Mínima*, *Inasistencia* o *Descanso Protegido*), nivel percibido de energía diaria, dificultad percibida, barreras reportadas, notas personales y acuerdos quincenales con su entrenador o coach asignado.
3. **Datos técnicos y de seguridad:** Dirección IP de acceso, registros de auditoría de inicio de sesión (`401`/`403`) y sellos temporales UTC para proteger la integridad de la cuenta (Res. AAIP 47/2018 y Ley 26.388).

### 2.3 Finalidad del Tratamiento
Los datos se utilizan **única y exclusivamente** para:
- Calcular métricas de consistencia y adherencia (*Score de Adherencia*, *TSVM* y *MTTR*).
- Sugerir adaptaciones conductuales mediante nuestro motor de reglas (*Versión Mínima*, micro-metas o descansos protegidos).
- Permitir el seguimiento personalizado por parte de su **Coach asignado** (quien únicamente visualiza a sus propios asesorados mediante control de acceso RBAC).
- Garantizar la seguridad operativa, prevenir accesos ilegítimos y cumplir obligaciones legales en Argentina.

**Entrenhábitos no vende, alquila ni cede datos personales o sensibles a terceros con fines publicitarios o crediticios.**

### 2.4 Transferencia Internacional de Datos (Art. 12 Ley 25.326 y Res. AAIP 198/2023)
Para brindar disponibilidad continua en la nube sin depender de servidores domésticos, los datos se alojan bajo protocolos cifrados TLS en tránsito y cifrado en reposo en:
- **Supabase Inc. (PostgreSQL):** Región Sudamérica — São Paulo, **Brasil (`sa-east-1`)**.
- **Netlify Inc.:** Capa de ejecución serverless y CDN web — **Estados Unidos** / nodos Edge globales.

Dichos proveedores operan como Encargados del Tratamiento sujetos a acuerdos de procesamiento de datos (*Data Processing Agreements*) y garantías contractuales equivalentes a las Cláusulas Contractuales Modelo aprobadas por la AAIP. Al aceptar esta política, el titular presta consentimiento informado para dicha transferencia internacional conforme al Art. 12 de la Ley 25.326.

### 2.5 Medidas de Seguridad (Resolución AAIP N° 47/2018)
Aplicamos controles de acceso basados en roles (RBAC), aislamiento lógico en base de datos (*Row Level Security* en PostgreSQL), cifrado de contraseñas mediante `scrypt` con *salt* aleatorio, tokens de sesión firmados y políticas anti-inyección / limitación de intentos.

### 2.6 Derechos ARCO y Leyenda Obligatoria AAIP
El usuario podrá ejercer en todo momento, de forma gratuita, sus derechos de **Acceso, Rectificación, Actualización, Supresión y Confidencialidad** enviando un correo a **[privacidad@entrenhabitos.app]** o mediante los controles de exportación/eliminación de cuenta dentro de su perfil.

> **Órgano de Control (Texto Obligatorio AAIP):**  
> *«El titular de los datos personales tiene la facultad de ejercer el derecho de acceso a los mismos en forma gratuita a intervalos no inferiores a seis meses, salvo que se acredite un interés legítimo al efecto conforme lo establecido en el artículo 14, inciso 3 de la Ley Nº 25.326. La AGENCIA DE ACCESO A LA INFORMACIÓN PÚBLICA, en su carácter de Órgano de Control de la Ley Nº 25.326, tiene la atribución de atender las denuncias y reclamos que interpongan quienes resulten afectados en sus derechos por incumplimiento de las normas vigentes en materia de protección de datos personales.»*

---

## 3. Anexo de Privacidad para Empresas, Gimnasios y Coaches Asociados (B2B / Encargado del Tratamiento)

Cuando una **Empresa, Gimnasio, Club o Estudio** utilice Entrenhábitos para gestionar a sus clientes o colaboradores:
1. **Delimitación de Roles:** La Empresa o Gimnasio contratante reviste el carácter de **Responsable del Tratamiento**, y Entrenhábitos actúa exclusivamente como **Encargado del Tratamiento** bajo los términos del Art. 25 de la Ley N° 25.326.
2. **Garantía de Licitud:** La Empresa contratante declara haber recabado el consentimiento previo, expreso e informado de cada alumno/usuario antes de incorporarlo a la plataforma o asignarle un entrenador.
3. **Aislamiento Multitenant Estricto:** Los datos de cada organización y coach se mantienen lógicamente aislados; ningún tercero ni otra empresa adherida puede consultar, cruzar ni exportar expedientes ajenos.
4. **Confidencialidad del Personal y Subencargados:** Todo acceso administrativo con fines de soporte técnico queda sujeto a secreto profesional y registro de auditoría.
5. **Devolución y Eliminación Segura al Cierre:** Finalizada la relación contractual B2B, la Empresa podrá descargar sus registros durante **30 días corridos**, vencido el cual Entrenhábitos ejecutará la supresión definitiva e irreversible de la base productiva.
6. **Gestión de Incidentes:** Ante cualquier brecha verificada de confidencialidad o integridad que comprometa datos personales de la Empresa, Entrenhábitos notificará al contacto designado dentro de las **48 a 72 horas** siguientes detallando alcance y medidas de mitigación.

---

## 4. Términos, Condiciones y Deslinde Ético-Profesional

1. **Objeto:** Entrenhábitos es una plataforma digital de organización de rutinas, seguimiento de adherencia conductual y soporte a entrenamientos 1-a-1.
2. **Deslinde Médico, Psicológico y de Aptitud Física:**
   - La plataforma **no constituye un dispositivo médico**, no realiza diagnósticos clínicos, nutricionales ni psicoterapéuticos automatizados, y **no reemplaza la consulta médica ni el tratamiento profesional presencial**.
   - El Usuario declara contar con **certificado de aptitud física / evaluación médica vigente** antes de ejecutar cualquier actividad física sugerida en el Plan Dual o en su Versión Mínima. Ante cualquier dolor agudo, mareo, falta de aire o malestar, debe detener de inmediato el ejercicio y acudir a un profesional de la salud.
   - Todo acompañamiento 1-a-1 prestado por profesionales matriculados (como el área de psicología o neuropsicología) se regirá adicionalmente por las normas de ejercicio profesional vigentes en la jurisdicción del usuario (`Ley 23.277` y códigos provinciales) y su consentimiento informado específico.
3. **Propiedad Intelectual (`Ley 11.723` y `Ley 22.362`):** El software, código fuente, diseño visual *Athletic Precision*, arquitectura de reglas adaptativas y la marca **Entrenhábitos** son propiedad exclusiva de **[TITULAR/EMPRESA]**. Se otorga una licencia de uso personal, revocable y no transferible. Queda prohibida la copia, desensamblado, *scraping* automatizado o ejecución de pruebas de intrusión contra entornos públicos en producción (conductas sancionadas bajo la `Ley 26.388`).
4. **Planes Pagos, Botón de Arrepentimiento y Baja (`Ley 24.240` / Art. 1110 CCyCN):** En caso de contratarse suscripciones digitales pagas, el usuario consumidor cuenta con un plazo de **10 días corridos** desde la contratación o acceso al servicio para revocar la aceptación sin costo ni penalidad mediante el **Botón de Arrepentimiento** visible en el sitio, recibiendo el código de trámite dentro de las 24 horas hábiles.
5. **Jurisdicción y Ley Aplicable:** Estos términos se rigen por las leyes de la **República Argentina**. En relaciones de consumo serán competentes los tribunales ordinarios correspondientes al domicilio del consumidor (`Art. 36 Ley 24.240`); en acuerdos comerciales B2B entre empresas, los tribunales ordinarios de **[CIUDAD/PROVINCIA DEL TITULAR, ARGENTINA]**.
