// Pliki kalendarza (.ics). Czas „pływający” (bez strefy): iPhone przyjmie go w swojej strefie.
const pad = (n) => String(n).padStart(2, '0');
const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

export function icsEvent({ uid, dateKey, hour, title, description, url, rrule, alarmMinutes = 0 }) {
  const d = dateKey.replace(/-/g, '');
  const start = d + 'T' + pad(hour) + '0000';
  const end = d + 'T' + pad(hour) + '1500';
  const now = new Date();
  const stamp = now.getUTCFullYear() + pad(now.getUTCMonth() + 1) + pad(now.getUTCDate()) + 'T' + pad(now.getUTCHours()) + pad(now.getUTCMinutes()) + '00Z';
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kolo rozwoju//PL', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT', 'UID:' + uid, 'DTSTAMP:' + stamp, 'DTSTART:' + start, 'DTEND:' + end,
    ...(rrule ? ['RRULE:' + rrule] : []),
    'SUMMARY:' + esc(title), 'DESCRIPTION:' + esc(description), ...(url ? ['URL:' + url] : []),
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(title), 'TRIGGER:-PT' + alarmMinutes + 'M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
}
