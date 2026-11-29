// Read a run from the text of a Strava activity screenshot (recognised on the phone).
// Only distance, moving time, pace and date are used; names, titles, maps and badges are ignored.
import { dateKey, shiftDate } from './helper-model.js';

const MONTHS = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];
const TIME = /(?<![\d:/])(\d{1,2}:\d{2}(?::\d{2})?)(?!\s*\/)(?![\d:])/;
const toSeconds = (t) => t.split(':').reduce((n, p) => n * 60 + Number(p), 0);

// The text right after a label (e.g. "Moving Time"), where its value sits. OCR may read the
// two columns row by row, so the value can be one or two lines after the label.
function after(lines, label) {
  const i = lines.findIndex((l) => l.toLowerCase().includes(label));
  return i < 0 ? '' : lines.slice(i, i + 5).join('\n');
}

export function parseStravaText(lines, today = dateKey()) {
  lines = lines.map((l) => String(l).trim()).filter(Boolean);
  const all = lines.join('\n'),
    warnings = [];
  // Distance: "5.00 km" (or miles, converted). "/km" in a pace never matches.
  const dist =
    after(lines, 'distance').match(/(?<![\d/:])(\d+(?:[.,]\d+)?)\s*(km|mi)\b/i) ??
    all.match(/(?<![\d/:])(\d+(?:[.,]\d+)?)\s*(km|mi)\b/i);
  let km = dist ? Number(dist[1].replace(',', '.')) : null;
  if (dist && dist[2].toLowerCase() === 'mi') {
    km = Math.round(km * 1.609344 * 100) / 100;
    warnings.push('Converted from miles.');
  }
  // Moving time: the first time value after the label that isn't a pace ("4:49 /km")
  // or a clock time ("Today at 15:43").
  const timeText = after(lines, 'moving time')
    .split('\n')
    .filter((l) => !/\bat\s+\d/i.test(l))
    .join('\n');
  const time = timeText.match(TIME) ?? null;
  let seconds = time ? toSeconds(time[1]) : null;
  const paceMatch = all.match(/(\d{1,2}):(\d{2})\s*\/\s*(km|mi)/i);
  const pace = paceMatch ? Number(paceMatch[1]) * 60 + Number(paceMatch[2]) : null;
  if (!seconds && pace && km) {
    seconds = Math.round(pace * km);
    warnings.push('Time worked out from the pace. Check it.');
  }
  if (seconds && pace && km && paceMatch[3].toLowerCase() === 'km') {
    const ours = Math.floor(seconds / km);
    if (Math.abs(ours - pace) > 2)
      warnings.push('The pace doesn’t match distance and time. Check them.');
  }
  // Date: "Today at", "Yesterday at", "26 October 2026", or "October 26, 2026".
  let date = null;
  if (/\btoday\b/i.test(all)) date = today;
  else if (/\byesterday\b/i.test(all)) date = shiftDate(today, -1);
  else {
    const m =
      all.match(/(\d{1,2})\s+([a-z]+)\s+(\d{4})/i) ??
      all.match(/([a-z]+)\s+(\d{1,2}),?\s+(\d{4})/i)?.slice(0, 4);
    if (m) {
      const [day, month] = /^\d/.test(m[1]) ? [m[1], m[2]] : [m[2], m[1]];
      const index = MONTHS.indexOf(month.toLowerCase());
      if (index >= 0)
        date = `${m[3]}-${String(index + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  }
  if (!date) warnings.push('No date in the screenshot: set it yourself.');
  if (!km || !seconds)
    throw new Error(
      `Couldn’t read the ${!km ? 'distance' : 'moving time'} from this screenshot. Use one of the run’s page in Strava.`,
    );
  return { km, seconds, date, warnings };
}
