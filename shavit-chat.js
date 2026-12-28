// "Talk to Shavit": the chat behind his face.
// On an iPhone with Apple Intelligence, the on-device model (ShavitDevice.ask) turns a message
// into a short reply plus simple Tell Shavit commands ("dentist on tuesday at 15:30",
// "move dentist to wednesday at 10:00"). Those commands then go through the same rule-based
// parsers as the Tell box, so the model never writes to Shavit's data itself: every change
// becomes a card the person confirms. Without the model, the message itself is the command.
import { parseTell, describeTell } from './tell-shavit.js';
import { parseMove } from './tell-move.js';
import {
  activitiesOn,
  tasksOn,
  taskKind,
  shiftDate,
  localDate,
  sessionKey,
} from './helper-model.js';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** A plain-text summary of the next `days` days, for the model to answer questions from. */
export function scheduleContext(state, today, days = 7, now = '') {
  const lines = [
    `Today is ${DAY_NAMES[localDate(today).getDay()]} ${today}${now ? `, ${now}` : ''}.`,
  ];
  for (let i = 0; i < days; i++) {
    const key = shiftDate(today, i);
    const items = [
      ...tasksOn(state, key).map((t) => ({
        time: t.time || '',
        text: `${t.name} (${taskKind(t)}${(t.done ?? []).includes(key) ? ', done' : ''})`,
      })),
      ...activitiesOn(state, key).map((a) => ({
        time: a.time || '',
        text: `${a.name} (workout${state.sessions?.[sessionKey(key, a.id)]?.completed ? ', done' : ''})`,
      })),
    ].sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
    const label = `${i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : DAY_NAMES[localDate(key).getDay()]} ${key}`;
    lines.push(
      `${label}: ${items.length ? items.map((x) => (x.time ? `${x.time} ${x.text}` : x.text)).join('; ') : 'nothing planned'}`,
    );
  }
  // The weekly workout plan and what is in each plan, so "which days are back days?" can be
  // answered from facts instead of guessed.
  const week = (state.schedule ?? [])
    .map((list, d) =>
      list.length ? `${DAY_NAMES[d]}: ${list.map((a) => a.name).join(' + ')}` : '',
    )
    .filter(Boolean);
  if (week.length) lines.push(`Weekly workouts: ${week.join('; ')}.`);
  for (const t of (state.templates ?? []).slice(0, 8))
    if (t.exercises?.length)
      lines.push(
        `Plan ${t.name}: ${t.exercises
          .slice(0, 10)
          .map((e) => e.name)
          .join(', ')}.`,
      );
  return lines.join('\n');
}

/** Jokes, fun facts, quotes and pep talks come from Shavit's own lines, not the model. */
export const wantsALine = (text) =>
  /\b(joke|fun fact|fact|quote|pep ?talk|motivat\w*|cheer me up|make me laugh)\b/i.test(text);

/** Turn the model's commands into cards: add (parsed Tell), move (parsed move) or unclear. */
export function cardsFrom(commands, today, day = today) {
  return (
    (commands ?? [])
      .map((c) => String(c ?? '').trim())
      // A template echoed back ("<what> today at <HH:MM>") is not a real command.
      .filter((c) => c && !/[<>]|\bHH:MM\b|\bweekday\b/i.test(c))
      .slice(0, 6)
      .map((text) => {
        const m = parseMove(text, today);
        if (m) return m.missing ? { type: 'unclear', text } : { type: 'move', text, m };
        const p = parseTell(text, today, day);
        if (p.missing.includes('name') || p.missing.includes('time'))
          return { type: 'unclear', text, p };
        return { type: 'add', text, p, label: describeTell(p) };
      })
  );
}

/** A question about the schedule ("which days are back days?") asks for an answer, not cards. */
export const isQuestion = (text) =>
  !/\b(add|remind|move|put|schedule|book|plan|set)\b/i.test(text) &&
  (/\?\s*$/.test(text) ||
    /^(what|when|which|where|who|how|why|do|does|did|am|is|are|have|has|in what|on what)\b/i.test(
      text.trim(),
    ));

/** What to do without the model: treat the message as one Tell Shavit command. */
export function fallbackTurn(text) {
  return { reply: '', commands: [text], fallback: true };
}

/** Clean up whatever came back from the model; anything odd becomes "didn't get that". */
export function cleanTurn(raw) {
  const reply = typeof raw?.reply === 'string' ? raw.reply.trim().slice(0, 400) : '';
  const commands = Array.isArray(raw?.commands)
    ? raw.commands
        .filter((c) => typeof c === 'string' && c.trim())
        .map((c) => c.trim().slice(0, 200))
    : [];
  return { reply, commands };
}

// Shavit's voice: a short list, at most five. Best quality first, no novelty voices (Bells,
// Zarvox…) or the Eloquence ones (Grandma, Rocko…), US and UK English before the rest.
const SILLY =
  /^(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|kathy|ralph|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;
const QUALITY = { premium: 0, enhanced: 1, default: 2 };
export function pickVoices(voices, chosenId = '', max = 5) {
  const accent = (v) => (/^en[-_](US|GB)$/i.test(v.language) ? 0 : 1);
  const good = (voices ?? [])
    .filter((v) => v?.id && v.name && !SILLY.test(v.name))
    .sort(
      (a, b) =>
        (QUALITY[a.quality] ?? 3) - (QUALITY[b.quality] ?? 3) ||
        accent(a) - accent(b) ||
        a.name.localeCompare(b.name),
    );
  // One of each name: "Ava (Premium)" and "Ava" are the same person.
  const seen = new Set(),
    list = good.filter((v) => {
      const key = v.name.replace(/\s*\(.*\)$/, '').toLowerCase();
      return seen.has(key) ? false : seen.add(key);
    });
  const picked = list.slice(0, max),
    chosen = (voices ?? []).find((v) => v.id === chosenId);
  if (chosen && !picked.some((v) => v.id === chosen.id)) picked[picked.length - 1] = chosen;
  return picked;
}
