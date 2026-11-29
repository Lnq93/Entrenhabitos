function pad2(n) {
  return String(n).padStart(2, '0');
}

function toIcsUtcStamp(dateObj) {
  return (
    dateObj.getUTCFullYear() +
    pad2(dateObj.getUTCMonth() + 1) +
    pad2(dateObj.getUTCDate()) +
    'T' +
    pad2(dateObj.getUTCHours()) +
    pad2(dateObj.getUTCMinutes()) +
    pad2(dateObj.getUTCSeconds()) +
    'Z'
  );
}

function escapeIcsText(raw = '') {
  return String(raw)
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function buildInterviewDates(fecha, hora = '19:00', durationMin = 30) {
  const cleanHour = /^\d{1,2}:\d{2}/.test(String(hora || '')) ? String(hora).slice(0, 5) : '19:00';
  const [hh, mm] = cleanHour.split(':').map((n) => Number(n) || 0);
  const startLocal = new Date(`${fecha}T${pad2(hh)}:${pad2(mm)}:00`);
  const safeStart = Number.isNaN(startLocal.getTime()) ? new Date() : startLocal;
  const safeEnd = new Date(safeStart.getTime() + durationMin * 60_000);
  return { start: safeStart, end: safeEnd };
}

export function buildInterviewIcsContent(interview, { coachName = 'Tu Coach', studentName = '' } = {}) {
  const { start, end } = buildInterviewDates(interview.fecha, interview.hora, 30);
  const uid = `entrenhabitos-cita-${interview.id || Date.now()}@entrenhabitos.app`;
  const title = studentName
    ? `Sesión 1-a-1 Entrenhábitos — ${studentName}`
    : `Sesión 1-a-1 con ${coachName} (Entrenhábitos)`;
  const notes = [
    interview.notasAlumno ? `Tema: ${interview.notasAlumno}` : '',
    interview.acuerdoSesion ? `Acuerdo: ${interview.acuerdoSesion}` : ''
  ]
    .filter(Boolean)
    .join('\n') || 'Revisión de tu semana de entrenamiento y ajuste de plan.';

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Entrenhabitos//Agenda 1-a-1//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${toIcsUtcStamp(new Date())}`,
    `DTSTART:${toIcsUtcStamp(start)}`,
    `DTEND:${toIcsUtcStamp(end)}`,
    `SUMMARY:${escapeIcsText(title)}`,
    `DESCRIPTION:${escapeIcsText(notes)}`,
    'LOCATION:Entrenhábitos 1-a-1',
    'BEGIN:VALARM',
    'TRIGGER:-PT30M',
    'ACTION:DISPLAY',
    'DESCRIPTION:Recordatorio de sesión 1-a-1',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');
}

export function downloadInterviewIcs(interview, opts = {}) {
  if (typeof window === 'undefined' || typeof Blob === 'undefined') return;
  const content = buildInterviewIcsContent(interview, opts);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `entrenhabitos-cita-${interview.fecha || 'sesion'}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
}

export function buildGoogleCalendarUrl(interview, { coachName = 'Tu Coach', studentName = '' } = {}) {
  const { start, end } = buildInterviewDates(interview.fecha, interview.hora, 30);
  const title = studentName
    ? `Sesión 1-a-1 Entrenhábitos — ${studentName}`
    : `Sesión 1-a-1 con ${coachName}`;
  const details = interview.notasAlumno || 'Revisión de adherencia y plan semanal.';
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${toIcsUtcStamp(start)}/${toIcsUtcStamp(end)}`,
    details,
    location: 'Entrenhábitos'
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
