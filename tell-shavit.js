// "Tell Shavit…": turn one plain-English sentence into a task or event.
// Rule-based and on-device: nothing leaves the phone. It never saves by itself; the app shows a
// confirmation card first, and anything it can't work out is left for the normal editor.

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const DAY_RE =
  '(sun|mon|tue|tues|wed|weds|thu|thur|thurs|fri|sat)(?:day|nesday|sday|rsday|urday)?s?';
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const WORDS = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
};
const EVENT_WORDS =
  /\b(lesson|class|meeting|meetup|appointment|dentist|doctor|dinner|lunch|breakfast|brunch|party|date|game|match|concert|show|movie|flight|interview|session|wedding|birthday|practice|training|rehearsal|course|lecture|exam|haircut)\b/;

const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const at = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const addDays = (key, n) => {
  const d = at(key);
  d.setDate(d.getDate() + n);
  return iso(d);
};
const dayIndex = (word) => DAYS.findIndex((d) => d.startsWith(word.slice(0, 3)));

function hhmm(h, m, ampm) {
  h = Number(h);
  m = Number(m || 0);
  if (ampm === 'pm' && h < 12) h += 12;
  if (ampm === 'am' && h === 12) h = 0;
  // No am/pm: 1–7 is almost always the afternoon ("guitar at 4"), 8–12 stays as said.
  if (!ampm && h >= 1 && h <= 7) h += 12;
  if (h > 23 || m > 59) return null;
  return `${pad(h)}:${pad(m)}`;
}

export function parseTell(input, today, defaultDate = today, now = new Date()) {
  let s = ` ${String(input || '').toLowerCase()} `
    .replace(/[’']/g, "'")
    .replace(/[,!?]/g, ' ')
    .replace(/\s+/g, ' ');
  for (const [w, n] of Object.entries(WORDS))
    s = s.replace(new RegExp(`\\b${w}\\b`, 'g'), String(n));
  const out = { kind: 'task', name: '', time: '', end: '', date: '', days: [] };
  const evening =
    /\b(tonight|this evening|in the evening|evening|dinner|pm|birthday|party|drinks|bar|wedding|concert|date night)\b/.test(
      s,
    );
  s = s.replace(/\bo['’]?clock\b/g, ' ');
  const cut = (re, fn) => {
    const m = s.match(re);
    if (!m) return false;
    s = s.replace(m[0], ' ');
    fn?.(m);
    return true;
  };

  // Who it's for and how it's asked: "hey shavit", "please", "remind me to", "add … to my calendar".
  // Speech recognition often mishears his name ("Savid", "Shavid").
  cut(/^\s*(?:(?:hey|hi|yo|ok|okay)[,!]?\s+)?(?:shavit|shavid|savid|savit|shaveet)\b[,!]?/);
  cut(/^\s*(hey|hi|yo)\b[,!]?(?=\s)/);
  if (
    cut(
      /\b(remind me to|remind me|remember to|don't forget to|dont forget to|i need to|i have to|i've got to|i gotta|todo:?|to-do:?)\b/,
    )
  )
    out.kind = 'task';
  cut(/\b(add|put|save|schedule|set up|book) (it|this|that)\b/);
  cut(/\b(add|put|save|schedule|set up|book)\b(?= .+)/);
  cut(/\b(to|in|into|on) (my|the) (calendar|diary|schedule|day|week)\b/);
  s = s.replace(/\b(for me|please|pls|thanks|thank you)\b/g, ' ');

  // From now: "in 3 minutes", "in 20 min", "in an hour", "in half an hour", "in 2 hours".
  cut(
    /\bin (\d+(?:\.\d+)?|an?|half an?|a couple of|a few) (minutes?|mins?|hours?|hrs?|h)\b/,
    (m) => {
      const n =
        { a: 1, an: 1, 'half a': 0.5, 'half an': 0.5, 'a couple of': 2, 'a few': 3 }[m[1]] ??
        Number(m[1]);
      const at = new Date(now.getTime() + Math.round(/^h/.test(m[2]) ? n * 60 : n) * 60000);
      out.time = `${pad(at.getHours())}:${pad(at.getMinutes())}`;
      out.date = iso(at);
      out.soon = true;
    },
  );

  // A written date, "2026-12-31" (the model writes these): read before times, so "12" isn't a time.
  cut(/\b(?:on )?(\d{4})-(\d{2})-(\d{2})\b/, (m) => {
    const key = `${m[1]}-${m[2]}-${m[3]}`;
    if (iso(at(key)) === key) out.date = key;
  });

  // Times: "from 4 to 6", "4-6pm", "at 16:30", "4pm", "noon".
  const T = '(\\d{1,2})(?:[:.](\\d{2}))?\\s*(am|pm)?';
  cut(new RegExp(`\\b(?:from )?${T}\\s*(?:-|–|to|till|until)\\s*${T}\\b`), (m) => {
    const ampm2 = m[6];
    out.time =
      hhmm(m[1], m[2], m[3] || (ampm2 && Number(m[1]) <= Number(m[4]) ? ampm2 : undefined)) || '';
    out.end = hhmm(m[4], m[5], ampm2) || '';
  });
  if (!out.time)
    cut(
      new RegExp(
        `\\b(?:at|@)\\s*${T}\\b|\\b(\\d{1,2})(?:[:.](\\d{2}))?\\s*(am|pm)\\b|\\b(\\d{1,2})[:](\\d{2})\\b`,
      ),
      (m) => {
        out.time =
          (m[1]
            ? hhmm(m[1], m[2], m[3])
            : m[4]
              ? hhmm(m[4], m[5], m[6])
              : hhmm(m[7], m[8], 'h24')) || '';
      },
    );
  if (!out.time && cut(/\b(at )?noon\b/)) out.time = '12:00';
  if (!out.time && cut(/\b(at )?midnight\b/)) out.time = '00:00';
  cut(/\bfor (\d+(?:\.\d+)?|an?|half an?) (hours?|hrs?|minutes?|mins?)\b/, (m) => {
    const n = m[1] === 'a' || m[1] === 'an' ? 1 : m[1].startsWith('half') ? 0.5 : Number(m[1]);
    out.minutes = Math.round(/^h/.test(m[2]) ? n * 60 : n);
  });

  // "dinner at 8", "tonight at 9": the evening, not the morning.
  if (
    evening &&
    !out.soon &&
    out.time &&
    Number(out.time.slice(0, 2)) >= 8 &&
    Number(out.time.slice(0, 2)) < 12 &&
    !/\bam\b/.test(String(input).toLowerCase())
  )
    out.time = `${Number(out.time.slice(0, 2)) + 12}${out.time.slice(2)}`;

  // Repeats: "every day", "weekdays", "every wednesday and friday", "on mondays".
  if (cut(/\b(every ?day|daily|each day)\b/)) out.days = [0, 1, 2, 3, 4, 5, 6];
  else if (cut(/\b(every )?week ?days\b/)) out.days = [1, 2, 3, 4, 5];
  else if (cut(/\b(every )?week ?ends?\b/)) out.days = [0, 6];
  else if (
    !cut(
      new RegExp(`\\b(?:every|each) (${DAY_RE}(?:(?: and | & | |, ?|/)(?:every )?${DAY_RE})*)\\b`),
      (m) => {
        out.days = [...new Set(m[1].match(new RegExp(DAY_RE, 'g')).map(dayIndex))].sort();
      },
    )
  )
    cut(
      /\b(?:on )?(sun|mon|tues|wednes|thurs|fri|satur)days\b/,
      (m) => (out.days = [dayIndex(m[1])]),
    );

  // One-time dates.
  if (!out.days.length) {
    const wd = at(today).getDay();
    if (cut(/\b(the )?day after tomorrow\b/)) out.date = addDays(today, 2);
    else if (cut(/\b(tomorrow|tmrw|tmr)\b/)) out.date = addDays(today, 1);
    else if (cut(/\b(today|tonight|this evening)\b/)) out.date = today;
    else if (cut(/\bin (\d+) days?\b/, (m) => (out.date = addDays(today, Number(m[1]))))) void 0;
    else if (
      cut(
        new RegExp(`\\b(?:next week,? (?:on )?(${DAY_RE})|(?:on )?(${DAY_RE}),? next week)\\b`),
        (m) => {
          // "next week on Tuesday": that weekday in the coming Sunday-to-Saturday week.
          out.date = addDays(today, 7 - wd + dayIndex(m[0].match(new RegExp(DAY_RE))[0]));
        },
      )
    )
      void 0;
    else if (cut(/\bnext week('s)?\b/)) {
      out.date = addDays(today, 7);
      out.week = true;
    } else if (cut(/\bthis week('s)?\b/)) {
      out.date = today;
      out.week = true;
    } else
      cut(new RegExp(`\\b(next |this |on |this coming )?${DAY_RE}\\b`), (m) => {
        const target = dayIndex(m[0].trim().split(' ').pop());
        let diff = (target - wd + 7) % 7;
        // "next monday" is the one in the coming week, not the one in this week.
        if (/^next/.test(m[0].trim()) && wd + diff <= 6) diff += 7;
        out.date = addDays(today, diff);
        if (!/^next/.test(m[0].trim())) out.weekday = target;
      });
    if (!out.date) {
      const year = at(today).getFullYear();
      const fix = (m, d) => {
        let key = `${year}-${pad(m)}-${pad(d)}`;
        if (key < today) key = `${year + 1}-${pad(m)}-${pad(d)}`;
        out.date = key;
      };
      const mon = `(${MONTHS.join('|')})[a-z]*`;
      cut(new RegExp(`\\b(?:on )?(?:the )?(\\d{1,2})(?:st|nd|rd|th)? (?:of )?${mon}\\b`), (m) =>
        fix(MONTHS.indexOf(m[2]) + 1, m[1]),
      ) ||
        cut(new RegExp(`\\b(?:on )?${mon} (\\d{1,2})(?:st|nd|rd|th)?\\b`), (m) =>
          fix(MONTHS.indexOf(m[1]) + 1, m[2]),
        ) ||
        (Number((s.match(/\b(\d{1,2})[/.](\d{1,2})\b/) || [])[2]) <= 12 &&
          cut(/\b(?:on )?(\d{1,2})[/.](\d{1,2})\b/, (m) => fix(Number(m[2]), Number(m[1])))) ||
        cut(/\b(?:on )?the (\d{1,2})(?:st|nd|rd|th)\b/, (m) => {
          const t = at(today);
          let d = new Date(t.getFullYear(), t.getMonth(), Number(m[1]));
          if (iso(d) < today) d = new Date(t.getFullYear(), t.getMonth() + 1, Number(m[1]));
          out.date = iso(d);
        });
    }
  }

  // What's left is the name. Drop the filler around it.
  let name = s
    .replace(/\b(i have|i've got|ive got|i got|there's|there is|we have|i've|got)\b/g, ' ')
    .replace(/\b(at|on|from|for|every|each|this|next)\s*$/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(a|an|the|my|to)\s+/, '')
    .replace(/\s+(at|on|from|for|every|this|next|and|in|it)$/, '')
    .trim();
  if (EVENT_WORDS.test(name) || out.end || out.minutes) out.kind = 'event';
  if (/^(remind me|remember)/i.test(String(input).trim())) out.kind = 'task';
  // Keep the person's own capitals ("with Dana", "to Rome") where the name appears as typed.
  const typed = String(input || '').replace(/[’']/g, "'");
  const found = name ? typed.toLowerCase().indexOf(name) : -1;
  if (found >= 0) name = typed.slice(found, found + name.length);
  out.name = name ? name[0].toUpperCase() + name.slice(1) : '';
  if (out.kind === 'event' && out.time && !out.end) {
    const [h, m] = out.time.split(':').map(Number);
    const total = h * 60 + m + (out.minutes || 60);
    out.end = `${pad(Math.floor(total / 60) % 24)}:${pad(total % 60)}`;
  }
  if (out.kind === 'event' && out.time && out.end && out.end <= out.time && !out.minutes) {
    // "from 10 to 1" means 10:00–13:00, not past midnight.
    const [h] = out.end.split(':').map(Number);
    if (h < 12) out.end = `${pad(h + 12)}:${out.end.slice(3)}`;
  }
  delete out.minutes;
  delete out.soon;
  out.dated = Boolean(out.date);
  if (!out.days.length && !out.date) out.date = defaultDate;
  out.missing = [!out.name && 'name', !out.time && 'time'].filter(Boolean);
  return out;
}

export function describeTell(p) {
  const days = [
    'Sundays',
    'Mondays',
    'Tuesdays',
    'Wednesdays',
    'Thursdays',
    'Fridays',
    'Saturdays',
  ];
  const when =
    p.days.length === 7
      ? 'Every day'
      : p.days.join() === '1,2,3,4,5'
        ? 'Weekdays'
        : p.days.join() === '0,6'
          ? 'Weekends'
          : p.days.length
            ? 'Every ' + p.days.map((d) => days[d].replace(/s$/, '')).join(' & ')
            : at(p.date).toLocaleDateString('en-GB', {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
              });
  const time = p.time
    ? p.kind === 'event' && p.end
      ? `${p.time}–${p.end}`
      : p.time
    : 'no time yet';
  return `${when} · ${time}`;
}
