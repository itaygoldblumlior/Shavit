// What Shavit says when you tap his face: fun facts, his dad jokes, pep talks and (soon) quotes.
// Facts are only ones that are well established; keep them short and in his calm, dry voice.

export const FACTS = [
  'Octopuses have three hearts. I have one, and it’s full of your plans.',
  'A day on Venus is longer than its year. Imagine the to-do list.',
  'Bananas are berries. Strawberries aren’t. Nobody asked them.',
  'Sharks were around before trees. Sharks don’t use calendars. Trees don’t either.',
  'Wombats make cube-shaped poop. That’s it. That’s the fact.',
  'Your heart beats about 100,000 times a day. No days off. Respect.',
  'You have more than 600 muscles. Leg day uses the biggest one, your glutes.',
  'Light from the Sun takes about eight minutes to reach you. Still faster than your replies.',
  'A group of flamingos is called a flamboyance.',
  'Sloths can hold their breath for up to 40 minutes. Longer than most meetings. Barely.',
  'The 10,000 steps goal started as a 1960s Japanese pedometer ad, not a study.',
  'The marathon is 42.195 km because of the 1908 London Olympics route.',
  'The word calendar comes from the Latin kalendae, the first day of the month, when debts were due.',
  'In October 1582, ten days were skipped. October 4 was followed by October 15. Great week to forget plans.',
  'Monday is named after the Moon. Saturday after Saturn. Sunday after, well, the Sun.',
  'Leap years exist because a year is about 365 and a quarter days. Somebody has to keep track. I do.',
  'An early American alarm clock, built in 1787, could only ring at 4 a.m. Its maker got up at 4 anyway.',
  'Cleopatra lived closer in time to the Moon landing than to the building of the Great Pyramid.',
  'Oxford University was teaching students before the Aztec capital Tenochtitlan was founded.',
  'Sea otters hold hands while they sleep so they don’t drift apart.',
  'Hippos can’t really swim. They walk and bounce along the bottom.',
  'A pineapple takes about two years to grow. Be patient with your gains.',
  'Honey basically never goes bad, if it’s sealed and dry.',
  'The Eiffel Tower gets a few centimetres taller in summer. Heat makes the metal expand.',
  'Earth’s days are getting very slightly longer over time. Still not long enough for everything.',
  'Koalas sleep up to 20 hours a day. Don’t get ideas.',
  'Your stomach makes a new lining every few days, so it doesn’t digest itself.',
  'Flamingos are pink because of what they eat. You are what you eat. Think about it.',
];

export const JOKES = [
  'Why did the calendar get promoted? It had a lot of dates.',
  'I asked a calendar out once. Fully booked.',
  'I’d tell you a joke about the bench… but it’s not working out.',
  'Why don’t calendars ever get lonely? They’re always seeing someone on the 14th.',
  'My favourite exercise? A cross between a lunge and a crunch. The lunch.',
  'What did the dumbbell say to the barbell? Weight for me.',
  'I tried to write a joke about procrastination. I’ll finish it later.',
  'Why did the clock go to the gym? It wanted to work on its second hand.',
  'What did one calendar say to the other? Your days are numbered.',
  'I only do squats for one reason. To pick up snacks.',
  'Time flies like an arrow. Fruit flies like a banana.',
  'Did you hear about the claustrophobic astronaut? He just needed a little space.',
  'I’m reading a book about anti-gravity. I can’t put it down.',
  'What’s a calendar’s favourite fruit? Dates. Obviously. I said it twice.',
  'Why did the runner stop listening to music? He broke too many records.',
  'I used to hate facial hair. Then it grew on me.',
  'Why did the scarecrow win an award? He was outstanding in his field.',
  'Why don’t eggs tell jokes? They’d crack each other up.',
  'What do you call a lazy kangaroo? A pouch potato.',
  'I told my plans a joke. They didn’t laugh. They were already full.',
];

// Pep talks: Shavit's own words, in his voice (ideas Itay liked, never copied lines from books or manga).
export const PEP = [
  'Small stuff, done every day. The results are just that, showing up later.',
  'Yesterday’s done. What are you planning to be tomorrow?',
  'Just for today, try trusting yourself. Report back.',
  'There’s more than one way to be great. Pick yours. Put it in me.',
  'Making a mistake won’t kill you.',
];

// Itay sends these. Each: { text, by } (by is optional; leave it out if unsure who said it).
export const QUOTES = [];

export function allLines() {
  return [
    ...FACTS.map((text, i) => ({ id: 'f' + i, kind: 'Fun fact', text })),
    ...JOKES.map((text, i) => ({ id: 'j' + i, kind: 'Dad joke', text })),
    ...PEP.map((text, i) => ({ id: 'p' + i, kind: 'Pep talk', text })),
    ...QUOTES.map((q, i) => ({ id: 'q' + i, kind: 'Quote', text: q.text, by: q.by })),
  ];
}

// A shuffled bag: every line once before any repeats, never the same line twice in a row.
// `says` is the saved state ({ bag: [ids], last: id }); returns [line, newSays].
export function nextLine(says = {}, random = Math.random, lines = allLines()) {
  const ids = new Set(lines.map((l) => l.id));
  let bag = (says.bag || []).filter((id) => ids.has(id));
  if (!bag.length) {
    bag = [...ids];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    if (bag.length > 1 && bag[0] === says.last) bag.push(bag.shift());
  }
  const id = bag[0];
  return [lines.find((l) => l.id === id), { ...says, bag: bag.slice(1), last: id }];
}
