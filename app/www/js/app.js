import * as store from './store.js';
import * as engine from './engine.js';
import { RATE, decodeTo16k, split, toWav, clip, pcmFromWav } from './audio.js';

const view = document.getElementById('view');
const live = document.getElementById('live');
const bar = document.querySelector('.bar'), homeBar = [...bar.children];
const LANG = { ha: 'Hausa', en: 'English' };
const CONSENT_VERSION = 'rules-draft-2026-12-31';   // wording awaits the owner's sign-off
// Staff may save the sound elsewhere only when the people recorded were told so. Older recordings were promised it stays on the device.
const SOUND_MAY_BE_KEPT = [CONSENT_VERSION, 'public sample, no consent needed'];
const SHARE_VERSION = 'share-draft-2026-12-29';   // the same
const running = new Map();                    // recording id -> progress text
let cleanup = () => {};                       // releases what the current screen holds
let screen = 0;                               // guards against a slow screen drawing over a newer one

// ---------- small helpers
function el(tag, props = {}, ...kids) {
  const { on = {}, attrs = {}, ...rest } = props;
  const n = Object.assign(document.createElement(tag), rest);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  for (const [k, v] of Object.entries(on)) n.addEventListener(k, v);
  n.append(...kids.filter((k) => k != null));
  return n;
}
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const when = (iso) => new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
const length = (s) => { const n = Math.round(s), m = Math.floor(n / 60);
  return m >= 60 ? `${Math.floor(m / 60)} hr ${m % 60} min` : m ? `${m} min ${n % 60} s` : `${n} s`; };
// As phones do it: a time for today, a day for anything older.
function lately(iso) {
  const d = new Date(iso), ago = (n) => { const x = new Date(); x.setDate(x.getDate() - n); return x.toDateString(); };
  if (d.toDateString() === ago(0)) return d.toLocaleTimeString('en-GB', { timeStyle: 'short' });
  if (d.toDateString() === ago(1)) return 'Yesterday';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) });
}
// Drawn for this app. An icon always has a word beside it or a hidden name.
const ICONS = {
  mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
  upload: 'M12 16V4M7 9l5-5 5 5M5 20h14', download: 'M12 4v12M7 11l5 5 5-5M5 20h14',
  again: 'M4 5v5h5M4.6 10a8 8 0 1 1-.4 4.5', send: 'M4 12L20 4l-5 16-4-6z', find: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5L20 20',
  play: 'M8 5v14l11-7z', pause: 'M8.5 6v12M15.5 6v12', stop: 'M7 7h10v10H7z',
  check: 'M5 12.5l4.5 4.5L19 7.5', back: 'M15 5l-7 7 7 7', next: 'M12 5v14M6 13l6 6 6-6', edit: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3', forward: 'M9 5l7 7-7 7',
  down: 'M12 5v14M6 13l6 6 6-6', up: 'M12 19V5M6 11l6-6 6 6', model: 'M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4',
};
function icon(name) {
  const make = (tag, attrs) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };
  const svg = make('svg', { viewBox: '0 0 24 24', class: `icon i-${name}`, 'aria-hidden': 'true' });
  svg.append(make('path', { d: ICONS[name] }));
  return svg;
}
const say = (text) => { live.textContent = text; };
const unseen = (text) => el('span', { className: 'sr-only' }, text);
// The speech model sometimes returns almost nothing for a part that has speech in it. Normal parts gave
// 6-15 letters a second in the 22 Dec 2026 trial, the failed one under 1; below 3 the user is told to listen.
const sparse = (t) => t.text.replace(/\s/g, '').length < 3 * (t.end - t.start);
const finished = (item) => item.turns.length === item.pieces.length;
// turn.text is the locked original. turn.corrected is the user's version, and turn.checkedAt is set only while
// that version stands ticked as checked against the sound. Recordings saved before 29 Dec 2026 have neither.
const words = (t) => t.corrected ?? t.text;
const ticked = ({ turns }) => turns.filter((t) => t.checkedAt).length;
const checked = (item) => `${ticked(item)} of ${item.turns.length} checked`;
const status = (item) => running.get(item.id) ?? (!finished(item)
  ? `Paused, ${item.turns.length} of ${item.pieces.length} written`
  : (ticked(item) === item.turns.length ? 'Checked' : checked(item)) + (translated(item) ? `, ${item.language === 'ha' ? 'English' : 'clean copy'} ready` : ''));

// turn.english is made from the words as they stood then (from). If those words change later, it is out of date.
// english.text is what the helper wrote and never changes; english.corrected is the user's version.
const stale = (t) => words(t).trim() !== '' && t.english?.from !== words(t);
const english = (t) => (t.english && words(t).trim() ? t.english.corrected ?? t.english.text : '');
const translated = ({ turns }) => turns.some((t) => t.english) && !turns.some(stale);
const COPY = { ha: { tabs: ['Hausa', 'English'], make: 'Make English copy', doing: 'Writing English', first: 'Check the Hausa first for better English.' },
  en: { tabs: ['Transcript', 'Clean copy'], make: 'Make clean copy', doing: 'Tidying up', first: 'Check the transcript first for a better copy.' } };

// A recording drawn as a strip of cloth: one band per part, as wide as the part is long.
// Pale = not transcribed yet, mid = transcribed, dark = checked. The same facts always stand beside it in words.
function strip(item, attrs = { 'aria-hidden': 'true' }, done = (t) => t.checkedAt) {
  return el('div', { className: item.pieces.length > 40 ? 'strip fine' : 'strip', attrs }, ...item.pieces.map(([a, b], i) => {
    const t = item.turns[i], band = el('i', { className: !t ? '' : done(t) ? 'done' : 'heard' });
    band.style.flexGrow = b - a;
    return band;
  }));
}

// Inner pages carry their name in the bar, beside the way back. The home page and dark pages keep the plain bar.
function show(title, ...kids) { draw(title, kids, false); }
// A dark page with one thing to do.
function stage(title, ...kids) { draw(title, kids, true); }
function draw(title, kids, dark) {
  const h = el('h1', { tabIndex: -1 }, title);
  const top = kids.find((k) => k?.className === 'top');   // the home page's dark top holds its own heading
  const inner = !dark && !top && /^#\/./.test(location.hash);
  top?.prepend(h);
  bar.className = inner ? 'bar inner' : 'bar';
  bar.replaceChildren(...(inner ? [el('a', { className: 'back', href: '#/' }, icon('back'), unseen('Recordings')), h] : homeBar));
  document.body.className = dark ? 'dark' : '';
  view.replaceChildren(...[inner || top ? null : h, ...kids].filter((k) => k != null));
  document.title = `${title} – Saurara`;
  scrollTo(0, 0);
  h.focus();
}

// ---------- drawings: sound above, writing below, in the same four parts
const SIZES = [20, 26, 17, 24];
const drawing = (className, make) => el('div', { className, attrs: { 'aria-hidden': 'true' } }, ...SIZES.map((n, k) => {
  const group = el('div', {}, ...make(n, k));
  group.style.flexGrow = n;
  return group;
}));
const wave = () => drawing('wave', (n, k) => Array.from({ length: Math.round(n / 2) }, (_, i) => {
  const bar = el('i');
  bar.style.height = `${12 + 88 * Math.abs(Math.sin(i * 1.9 + k) * Math.sin((i + .6) * 6.28 / n))}%`;
  return bar;
}));
const writing = () => drawing('writing', (n, k) => [[5, 3], [3, 6], [4, 2]].map((row, i) => el('div', {}, ...row.map((w, j) => {
  const word = el('i');
  word.style.flexGrow = 1 + (w * (k + 2) + i + j) % 5;
  return word;
}))));

// Saurara means "listen": sound going into an ear. Drawn for this app.
const EAR = [['skin', 'M44 104C36 48 70 12 112 14c44 2 68 40 60 86-6 34-30 46-40 74-8 26-26 42-50 36-20-6-26-26-20-44 6-20-14-34-18-62z'],
  ['fold', 'M66 92C62 58 84 38 112 40c28 2 42 28 36 56-6 28-30 36-38 60-4 12-12 20-22 18'], ['fold', 'M88 98c-2-20 10-32 26-30 14 2 20 16 16 30-4 12-18 16-24 28']];
function ear() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [k, v] of Object.entries({ viewBox: '28 4 156 216', class: 'ear' })) svg.setAttribute(k, v);
  svg.append(...EAR.map(([name, d]) => { const p = document.createElementNS(svg.namespaceURI, 'path'); p.setAttribute('class', name); p.setAttribute('d', d); return p; }));
  const heard = [18, 40, 74, 34, 92, 58, 100, 46, 70, 28].map((h) => { const i = el('i'); i.style.height = `${h}%`; return i; });
  return el('div', { className: 'listen', attrs: { 'aria-hidden': 'true' } }, el('div', {}, ...heard), svg);
}

// ---------- home
const dock = () => el('div', { className: 'dock' },
  el('a', { className: 'button main', href: '#/new' }, icon('mic'), 'Record'),
  el('a', { className: 'button', href: '#/upload' }, icon('upload'), 'Upload voice'));

// Typing "karama" also finds "ƙarama", and "sanaa" finds "sana’a".
const HOOKED = { ɓ: 'b', ɗ: 'd', ƙ: 'k', ƴ: 'y' };
const plain = (text) => text.toLowerCase().normalize('NFD').replace(/[\p{M}'’‘ʼ`]/gu, '').replace(/[ɓɗƙƴ]/g, (c) => HOOKED[c]).replace(/\s+/g, ' ');
// The words around the first match, with the match marked. Plain letters are fewer than written ones, so each keeps its place in the text.
function around(text, wanted) {
  const at = [];
  let flat = '', i = 0;
  for (const c of text) {
    for (const p of plain(c)) if (p !== ' ' || !flat.endsWith(' ')) { flat += p; at.push(i); }
    i += c.length;
  }
  const n = flat.indexOf(wanted), from = at[n], to = at[n + wanted.length] ?? text.length;
  const start = from > 40 ? text.indexOf(' ', from - 40) + 1 : 0, stop = to + 60 < text.length ? text.lastIndexOf(' ', to + 60) : text.length;
  return [start ? '… ' : '', text.slice(Math.min(start, from), from), el('mark', {}, text.slice(from, to)), text.slice(to, Math.max(stop, to)), stop < text.length ? ' …' : ''];
}
// Every part whose words or English hold what was typed, and every name that does. A result opens the page where the words are.
function search(items, wanted) {
  return items.flatMap((item) => [
    ...(plain(item.title).includes(wanted) ? [{ item, text: item.title, href: `#/r/${item.id}` }] : []),
    ...item.turns.flatMap((t, i) => {
      const spoken = words(t), copy = english(t).replace(UNCLEAR, (_, guess) => guess?.trim() || '…');
      return plain(spoken).includes(wanted) ? [{ item, t, text: spoken, lang: item.language, href: `#/r/${item.id}/${i + 1}` }]
        : plain(copy).includes(wanted) ? [{ item, t, text: copy, lang: 'en', href: `#/r/${item.id}/en/${i + 1}` }] : [];
    })]);
}
let sought = '';        // kept while the app is open, so that going back from a result shows the others
const MOST = 50;

async function home(me) {
  const items = await store.list();
  if (me !== screen) return;
  const list = el('ul', { className: 'list' }), found = el('p', { className: 'hint' });
  let shown = items;
  const box = el('input', { type: 'search', value: sought, autocomplete: 'off', placeholder: 'Search names and words', attrs: { 'aria-label': 'Search names and words' },
    on: { input: () => { sought = box.value; draw(shown); say(found.textContent); } } });
  const finder = el('div', { className: 'finder' }, icon('find'), box);
  const draw = (all) => {
    shown = all;
    finder.hidden = all.length < 2;
    const held = list.contains(document.activeElement) ? document.activeElement.hash : null, wanted = finder.hidden ? '' : plain(sought).trim();
    const results = wanted ? search(all, wanted) : [];
    found.textContent = !wanted ? '' : !results.length ? 'Nothing found.' : results.length > MOST ? `${results.length} found. The first ${MOST} are shown.` : `${results.length} found`;
    list.replaceChildren(...(wanted ? results.slice(0, MOST).map(({ item, t, text, lang, href }) => el('li', {}, el('a', { href },
      el('strong', {}, ...(t ? [item.title] : around(text, wanted))), t ? el('span', { className: 'match', lang }, ...around(text, wanted)) : null,
      el('span', { className: 'row quiet' }, t ? `${LANG[lang]}, at ${clock(t.start)}` : 'Name', el('span', {}, lately(item.createdAt))))))
      : all.map((i) => { const text = status(i);
        return el('li', {}, el('a', { href: `#/r/${i.id}` }, el('strong', {}, i.title), strip(i),
          el('span', { className: 'row' }, el('span', { className: 'state' }, text.startsWith('Checked') ? icon('check') : null, text),
            el('span', { className: 'quiet' }, lately(i.createdAt))))); })));
    if (held) [...list.querySelectorAll('a')].find((a) => a.hash === held)?.focus();
  };
  // keeps the list true while something is being transcribed
  const onProgress = async () => {
    const now = await store.list();
    if (me !== screen) return;
    if (!items.length && now.length) return route();   // the first recording has arrived: the welcome gives way to the list
    draw(now);
  };
  addEventListener('progress', onProgress);
  cleanup = () => removeEventListener('progress', onProgress);
  draw(items);
  if (!items.length) return stage('Turn a conversation into text', el('div', { className: 'picture' }, ear(), writing()),
    el('a', { className: 'button see', href: '#/features' }, 'See all it does'), dock());
  show('Your recordings', el('div', { className: 'top' }), dock(), finder, found, list);
}

// ---------- help: everything the other pages no longer say
function help() {
  const part = { start: 0, end: 1, text: '' };
  const drawn = (turns) => strip({ pieces: SIZES.map((n) => [0, n]), turns });
  show('How it works', el('ol', { className: 'steps' }, ...[
    [wave(), 'Agree, then record', 'They read the rules and tap to agree. Or upload a recording you already have.'],
    [drawn(SIZES.slice(1).map(() => part)), 'Saurara writes a first draft', 'Keep it open while it works.'],
    [drawn(SIZES.map(() => ({ ...part, checkedAt: 'x' }))), 'Listen, fix, tick', 'You know what was said.'],
    [writing(), 'Get it in English', 'An AI writes it. Read it, then tap Finish to download.'],
  ].map(([picture, name, text]) => el('li', {}, picture, el('h2', {}, name), el('p', {}, text)))),
  el('h2', {}, 'Good to know'),
  el('ul', { className: 'facts' }, ...[
    'Expect mistakes. In our test, about one Hausa word in three was wrong.',
    'The English can be wrong too. Fixing the Hausa first makes it better.',
    'Words in yellow are guesses.',
    'Download the text to have a copy.',
    'On the phone, recording goes on with the screen off.',
    'Press Pause when someone needs a break. The microphone is off until you press Continue.',
    'If you leave the recording page, it stops and saves.',
    'If a phone call comes in, the call is not recorded.',
    'What Saurara first wrote is always kept. After you change a part, tap Original to see it.',
  ].map((text) => el('li', {}, text))));
  bar.append(guide());
}
const GUIDE = [['#/help', 'Steps'], ['#/features', 'Features'], ['#/inside', 'Inside'], ['#/about', 'About']];
const guide = () => el('nav', { className: 'tabs', attrs: { 'aria-label': 'About Saurara' } }, ...GUIDE
  .map(([href, name]) => el('a', { href, attrs: href === location.hash ? { 'aria-current': 'page' } : {} }, name)));

// ---------- everything the app does today, and what it does not do yet
function features() {
  show('What you get', ...[
    ['mic', 'Record', ['Record a conversation, or upload one you already have.', 'Show people the rules, in Hausa or English, and start when they agree.',
      'Pause, then carry on in the same recording.', 'Be warned if the microphone hears nothing.', 'Keep recording with the phone’s screen off.', 'If the app is cut off, what was recorded is saved.']],
    ['model', 'Get a first draft', ['Hausa or English speech becomes written words.', 'Each piece is saved as it is written. If it stops, carry on from there.']],
    ['check', 'Make it right', ['Hear any part again while you read it. Go back 5 seconds, or slow it down.', 'Fix words by typing over them.', 'Tick what you have checked, and jump to what is left.', 'Look back at what Saurara first wrote, any time.']],
    ['edit', 'Read it in English', ['Hausa becomes English. English recordings are tidied up.', 'Guessed words are marked in yellow.', 'Be told when the Hausa changed after the English was written.', 'Change any sentence yourself.']],
    ['download', 'Keep and share', ['Download one text file: the English, the words as spoken, the times, and what was checked.', 'Send that file by WhatsApp or email.', 'Save a copy of the sound, if the people recorded were told so.', 'Delete the sound and text for good.']],
    ['find', 'Find it again', ['Name your recordings.', 'Search the names, the words and the English. Typing k also finds ƙ.']],
    ['up', 'Help Saurara listen better', ['Give corrected parts for training, only if everyone says yes to a second question.', 'Leave out any part with a name.', 'Delete what you gave, for good, at any time.']],
  ].map(([picture, name, lines]) => el('section', { className: 'gives' }, el('h2', {}, icon(picture), name), el('ul', {}, ...lines.map((text) => el('li', {}, text))))),
  el('h2', {}, 'Not yet'), el('ul', { className: 'facts quiet' }, ...['Showing who is speaking.', 'Hausa and English mixed in one recording.',
    'Counts and summaries of many interviews.'].map((text) => el('li', {}, text))));
  bar.append(guide());
}

// ---------- who made it
function about() {
  show('About', ear(), el('p', { className: 'lead' }, 'Saurara means “listen” in Hausa. We made it so that what people say in Hausa can be written down, read and used.'),
    el('section', { className: 'maker' }, el('img', { src: 'img/jjmb.webp', width: 800, height: 800, alt: 'JJMB Data Science Hub logo' }),
      el('h2', {}, 'Made by JJMB Data Science Hub'), el('p', {}, 'We do statistics, data tools and training for researchers, NGOs and businesses, from Bauchi, Nigeria.')),
    el('section', { className: 'maker' }, el('h2', {}, 'About the Creator'), el('img', { className: 'face', src: 'img/jerry.webp', width: 256, height: 256, alt: 'Jerry Zachary Bannister, sitting in a wheelchair' }),
      el('h3', {}, 'Jerry Zachary Bannister'), el('p', {}, 'Wheelchair user · Statistician, Data Scientist & ML Builder'),
      ...[['GitHub: @batestguy', 'https://github.com/batestguy'], ['Support via Flutterwave', 'https://flutterwave.com/donate/gmyzcbwwzafs'], ['Email: batesthommie@gmail.com', 'mailto:batesthommie@gmail.com']]
        .map(([name, href]) => el('a', { className: 'button', href, target: '_blank', rel: 'noopener' }, name))),
    el('h2', {}, 'Built with'), el('ul', { className: 'facts' }, ...['Omnilingual, a speech model by Meta', 'sherpa-onnx, which runs it on the phone', 'DeepSeek, for the English'].map((text) => el('li', {}, text))));
  bar.append(guide());
}

// ---------- what is inside: the parts of the whole system, and what passes between them
function inside() {
  const piece = (picture, name, text) => el('li', {}, icon(picture), el('div', {}, el('h3', {}, name), el('p', {}, text)));
  const helper = (name, text) => el('li', {}, el('h3', {}, name), el('p', {}, text));
  const passes = (picture, text) => el('p', { className: `passes ${picture}` }, icon(picture), text);
  const state = (name, text, now) => el('li', { className: now ? 'now' : '' }, el('strong', {}, name), el('span', {}, text));
  show('How it works', el('p', { className: 'lead' }, 'Speech becomes text on your phone, then English on our server.'),
    el('section', { className: 'place' }, el('h2', {}, 'On your phone'), el('ul', {},
      piece('mic', 'Sound', 'Recorded or uploaded.'),
      piece('model', 'Speech model', 'Writes the first draft in Hausa or English. No internet needed.'),
      piece('check', 'Your staff', 'Listen, fix and tick each part. The first draft is always kept.'))),
    el('div', { className: 'between' }, passes('down', 'Corrected text'), passes('up', 'English draft')),
    el('section', { className: 'place away' }, el('h2', {}, 'On our server'), el('p', {}, 'Four AI helpers work on the text.'),
      el('ol', { className: 'helpers' },
        helper('Clean-up', 'Fixes spelling and spacing'), helper('Mistake finder', 'Points out doubtful words'),
        helper('Translator', 'Writes the English'), helper('Checker', 'Compares it with the Hausa'))),
    el('h2', {}, 'Why we built it this way'),
    el('ul', { className: 'facts' }, ...['Recording and the first draft work without signal.',
      'People decide. Guesses are marked in yellow, and staff have the last word.'].map((text) => el('li', {}, text))),
    el('h2', {}, 'Where we are now'),
    el('ul', { className: 'states' }, state('Working', 'Every page, tested on a computer', true), state('Next', 'First test on a real phone'),
      state('Later', 'Saurara Insights, a one-page summary of your interviews')));
  bar.append(guide());
}

// Shows that the microphone hears something, and says so when it hears nothing at all for 5 seconds.
// show(loud) is to be called five times a second.
function gauge() {
  const bars = Array.from({ length: 36 }, () => el('i'));
  const warning = el('p', { className: 'error', attrs: { role: 'alert' } });
  let silent = 0;
  const show = (loud, on = true) => {
    bars.forEach((b, i) => { b.style.height = bars[i + 1]?.style.height
      ?? `${Math.max(6, Math.min(100, 2 * (20 * Math.log10(loud + 1e-9) + 55)))}%`; });
    silent = loud < .001 && on ? silent + 1 : 0;
    const text = silent < 25 ? '' : 'No sound. Check the microphone.';
    if (warning.textContent !== text) warning.textContent = text;
  };
  return { bars: el('div', { className: 'sound', attrs: { 'aria-hidden': 'true' } }, ...bars), warning, show };
}
function meter(stream, resting) {
  const ctx = new AudioContext(), ear = ctx.createAnalyser(), wave = new Float32Array(ear.fftSize = 8192), drawn = gauge();
  ctx.createMediaStreamSource(stream).connect(ear);
  const timer = setInterval(() => {
    ear.getFloatTimeDomainData(wave);
    drawn.show(resting() ? 0 : Math.sqrt(wave.reduce((sum, v) => sum + v * v, 0) / wave.length), ctx.state === 'running' && !resting());
  }, 200);
  return { ...drawn, stop: () => { clearInterval(timer); ctx.close(); } };
}

// ---------- saving a new recording
const named = (d) => `Recording ${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}, ${d.toLocaleTimeString('en-GB', { timeStyle: 'short' })}`;
async function add(pcm, title, language, agreedAt, share, createdAt = new Date().toISOString(), wording = CONSENT_VERSION) {
  if (pcm.length < RATE / 2) throw new Error('too short');
  const item = {
    id: crypto.randomUUID(), title, language, createdAt,
    seconds: pcm.length / RATE, consent: { given: true, at: agreedAt, wording, ...(share ? { share: { given: true, at: agreedAt, wording: SHARE_VERSION } } : {}) },
    pieces: split(pcm), turns: [], modelId: null, finalText: '',
  };
  await store.create(item, toWav(pcm));
  return item.id;
}
// Ends what the phone is recording, if anything, and saves it. The phone lets go of the sound only once it is saved here.
async function collect() {
  const got = await engine.recorder.take();
  if (!got) return null;
  // A recording cut off before an update was agreed to under the words of that time; version 1.2 did not note them.
  const { language, at, share, wording = 'rules-draft-2026-12-30' } = got.note;
  let id;
  try { id = await add(got.pcm, named(new Date(at)), language, at, share, at, wording); } catch (e) {
    if (e.message === 'too short') await engine.recorder.forget();
    throw e;
  }
  await engine.recorder.forget();
  return id;
}

// ---------- new recording: choose the language, hand over the phone, one tap to agree and start
// The one place in the app that says what happens to people's words. Read by the person recorded, before every recording.
const RULES = {
  ha: { title: 'Kafin mu fara', lines: ['Za a mayar da wannan hira zuwa rubutu.', 'Sautin zai tsaya a hannun ma’aikatan da suka ɗauke ku, sai dai idan kun yarda a raba shi. Za su iya ajiye kwafi.',
    'Za a aika da rubutun, ba sautin ba, zuwa sabobin DeepSeek domin gyara da fassara.', 'Kuna iya cewa a’a.'],
  no: 'A’a', yes: ['Na yarda', 'Dukanmu mun yarda'], starts: (yes) => `Za a fara ɗaukar sauti da zarar kun danna “${yes}”.`,
  more: 'Idan kuna so', too: ['Na yarda da wannan ma', 'Dukanmu mun yarda da wannan ma'], draft: 'Rubutun gwaji',
  before: { title: 'Shin kowa ya yarda da wannan?', more: 'Sai idan sun yarda da wannan ma', too: 'Kowa ya yarda da wannan ma', yes: 'Eh, zaɓi fayil' } },
  en: { title: 'Before we start', lines: ['This conversation will be turned into text.', 'The sound stays with the staff who record you, unless you agree to share it. They may keep a safe copy.',
    'The text, not the sound, will be sent to DeepSeek’s servers to be corrected and translated.', 'You can say no.'],
  no: 'No', yes: ['I agree', 'We all agree'], starts: (yes) => `Recording starts when you tap “${yes}”.`,
  more: 'Only if you want to', too: ['I agree to this too', 'We all agree to this too'], draft: 'Draft wording',
  before: { title: 'Did everyone agree to this?', more: 'Only if they also said yes to this', too: 'Everyone said yes to this too', yes: 'Yes, choose file' } },
};
// The second question, always apart from the first: a no here changes nothing else.
const SHARE = {
  ha: 'Tambaya ta biyu. Za mu iya ajiye sautin muryarku da rubutun da aka gyara, domin koya wa Saurara jin Hausa da kyau? '
    + 'JJMB Data Science Hub za ta ajiye su a asirce, a na’urar da ke iya kasancewa a wajen Najeriya. Kuna iya cewa a’a, kuma kuna iya cewa a goge su daga baya.',
  en: 'A second question. May we also keep the sound of your voices and the corrected text, to teach Saurara to listen better? '
    + 'JJMB Data Science Hub will keep them private, on servers that may be outside Nigeria. You can say no, and you can ask us to delete them later.',
};
function second(language, change, label = RULES[language].before.too) {
  const yes = el('input', { type: 'checkbox', on: { change } });
  return { yes, body: [el('p', { className: 'consent', lang: language }, SHARE[language]), el('label', { className: 'choice yes', lang: language }, yes, label)] };
}
// The page while recording, the same in a browser and on a phone. hold(true) pauses and hold(false) goes on; it fails if the microphone does not come back.
function recordingPage(drawn, foot, stop, hold) {
  const time = el('p', { className: 'clock' }, '0:00'), problem = el('p', { className: 'error', attrs: { role: 'alert' } });
  let paused = false, busy = false;
  const button = el('button', { type: 'button', className: 'round hold', on: { click: async () => {
    if (busy) return;
    busy = true;
    problem.textContent = '';
    try { await hold(!paused); tell(!paused); say(paused ? 'Paused. The microphone is off.' : 'Recording'); } catch (e) { problem.textContent = e.message; }
    busy = false;
  } } });
  function tell(now) {
    paused = now;
    button.replaceChildren(icon(now ? 'mic' : 'pause'), now ? 'Continue' : 'Pause');
    foot.textContent = now ? 'The microphone is off' : foot.dataset.text;
    const h = view.querySelector('h1');
    if (h) document.title = `${h.textContent = now ? 'Paused' : 'Recording'} – Saurara`;
  }
  foot.dataset.text = foot.textContent;
  stage('Recording', time, drawn?.bars, drawn?.warning, problem,
    el('div', { className: 'rounds' }, button, el('button', { type: 'button', className: 'round main', on: { click: stop } }, icon('stop'), 'Stop')), foot);
  tell(false);
  return { time, tell: (now) => { if (!busy && now !== paused) tell(now); } };
}
function fresh(uploading) {
  const error = el('p', { className: 'error', attrs: { role: 'alert' } });
  const people = ['One person', 'More than one'].map((name, i) => [name, el('input', { type: 'radio', name: 'people', checked: !i })]);
  let language, more, record, recorder, stream, timer, level, agreedAt, finish, closed = false;

  // The person recorded reads this page, so all of it is in their language. An upload was recorded before, so there staff answer (`before`), in the same language.
  function rules(chosen) {
    language = chosen;
    const said = RULES[language], all = Number(people[1][1].checked), yes = said.yes[all];
    more = uploading ? second(language) : second(language, null, said.too[all]);
    const file = el('input', { type: 'file', id: 'file', accept: 'audio/*,video/mp4,.m4a,.amr,.ogg', on: { change: () => {
      if (!file.files[0]) return;
      agreedAt = new Date().toISOString();
      use(file.files[0], file.files[0].name.replace(/\.[^.]+$/, ''));
    } } });
    record = el('button', { type: 'button', className: 'main', lang: language, on: { click: start } }, yes);
    show(uploading ? said.before.title : said.title, el('span', { className: 'chip', lang: language }, said.draft),
      el('ul', { className: 'consent rules', lang: language }, ...[...said.lines, ...(uploading ? [] : [said.starts(yes)])].map((text) => el('li', {}, text))),
      el('section', {}, el('h2', { lang: language }, uploading ? said.before.more : said.more), ...more.body),
      error,
      el('div', { className: 'dock' }, el('a', { className: 'button no', href: '#/', lang: language }, said.no),
        ...(uploading ? [file, el('label', { className: 'button main', htmlFor: 'file', lang: language }, said.before.yes)] : [record])));
    document.querySelector('h1').lang = language;
  }

  async function start() {
    agreedAt = new Date().toISOString();
    error.textContent = '';
    record.disabled = true;
    if (engine.recorder) return startOnPhone();
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      error.textContent = 'Allow the microphone, or upload a file.';
      record.disabled = false;
      return;
    }
    if (closed) return stream.getTracks().forEach((t) => t.stop());
    const parts = [];
    recorder = new MediaRecorder(stream);
    recorder.ondataavailable = (e) => parts.push(e.data);
    recorder.onstop = () => {
      engine.keepAwake(false);
      clearInterval(timer);
      level?.stop();
      stream.getTracks().forEach((t) => t.stop());
      use(new Blob(parts, { type: recorder.mimeType }), named(new Date()));
    };
    engine.keepAwake(true);
    let since = Date.now(), before = 0;   // before: what was recorded up to the last pause
    const resting = () => recorder.state === 'paused';
    recorder.start(1000);
    try { level = meter(stream, resting); } catch { /* the recording matters more than the picture of it */ }
    const { time } = recordingPage(level, el('p', {}, 'Keep this page open'), () => recorder.stop(), (on) => {
      if (on) { recorder.pause(); before += Date.now() - since; } else { recorder.resume(); since = Date.now(); }
      stream.getTracks().forEach((t) => { t.enabled = !on; });
    });
    timer = setInterval(() => { time.textContent = clock((before + (resting() ? 0 : Date.now() - since)) / 1000); }, 500);
  }

  // The phone records by itself, screen on or off. This page only shows how it is going.
  async function startOnPhone() {
    try {
      await left;   // a recording from before is saved first
      await engine.recorder.start({ language, at: agreedAt, share: more.yes.checked, wording: CONSENT_VERSION });
    } catch (e) {
      error.textContent = e.message;
      record.disabled = false;
      return;
    }
    const drawn = gauge();
    finish = () => {
      finish = null;
      clearInterval(timer);
      save(collect);
    };
    if (closed) return finish();
    const page = recordingPage(drawn, el('p', {}, 'You can turn the screen off'), () => finish?.(), engine.recorder.pause);
    timer = setInterval(async () => {
      const now = await engine.recorder.state().catch(() => null);
      if (!now || !finish) return;
      page.time.textContent = clock(now.seconds);
      page.tell(!!now.paused);
      if (!document.hidden) drawn.show(now.loud, !now.paused);
      if (!now.going) finish();   // the phone is full, or something else took the microphone
    }, 200);
  }

  function use(blob, name) {
    return save(async () => add(await decodeTo16k(blob), name, language, agreedAt, more.yes.checked));
  }

  async function save(make) {
    if (!closed) stage('Preparing', el('div', { className: 'picture busy' }, wave()));
    try {
      const id = await make();
      if (!id) throw new Error('nothing recorded');
      transcribe(id);
      if (!closed) location.hash = `#/r/${id}`;
    } catch (e) {
      if (closed) { cleanup(); cleanup = () => {}; screen++; }   // the user has moved on, but must still be told
      show('That did not work', el('p', {}, e?.name === 'QuotaExceededError'
        ? (engine.recorder && !uploading ? 'This phone is full. Free some space, then open Saurara again. Your recording is kept until then.'
          : 'This device is full, so the recording was not saved.') : 'The sound is too short, damaged, or not a sound file.'),
      el('button', { type: 'button', className: 'main', on: { click: route } }, 'Try again'));
    }
  }

  cleanup = () => {
    closed = true;
    clearInterval(timer);
    if (recorder && recorder.state !== 'inactive') recorder.stop();   // paused counts too
    finish?.();
    stream?.getTracks().forEach((t) => t.stop());
  };
  const choice = (input, text) => el('label', { className: 'choice' }, input, text);
  show(uploading ? 'Upload voice' : 'New recording',
    uploading ? null : el('fieldset', {}, el('legend', {}, 'Who will speak?'), el('div', { className: 'choices' }, ...people.map(([name, input]) => choice(input, name)))),
    el('h2', { className: 'ask' }, 'Language spoken'),
    ...['ha', 'en'].map((v) => el('button', { type: 'button', value: v, className: 'go', on: { click: () => rules(v) } }, LANG[v], icon('forward'))),
    el('p', { className: 'quiet' }, uploading ? 'Next: the rules everyone must have agreed to.' : 'Next: hand them the phone to read the rules, or read them aloud.'));
}

// ---------- transcribing: saved after every piece, so a closed page can continue
const mark = (id, text) => { running.set(id, text); dispatchEvent(new CustomEvent('progress', { detail: { id } })); };
async function transcribe(id) {
  if (running.has(id)) return;
  mark(id, 'Starting');
  engine.keepAwake(true);
  let error = '';
  try {
    const pcm = await pcmFromWav(await store.getAudio(id));
    for (;;) {
      const item = await store.get(id);
      if (!item || finished(item)) break;
      const n = item.turns.length, [from, to] = item.pieces[n];
      mark(id, `Writing part ${n + 1} of ${item.pieces.length}`);
      const { text, modelId } = await engine.transcribe(pcm.slice(from, to));
      const now = await store.get(id);   // re-read: it may have been deleted meanwhile
      if (!now) break;
      now.turns.push({ start: from / RATE, end: to / RATE, text });
      now.modelId = modelId;
      await store.save(now);
    }
  } catch (e) {
    error = e.message || 'Something went wrong.';
  }
  engine.keepAwake(false);
  running.delete(id);
  dispatchEvent(new CustomEvent('progress', { detail: { id, error, done: true } }));
}

// ---------- English: only the parts that have none yet, or whose words changed since. Each part is saved as it arrives.
async function translate({ id, language, turns }) {
  if (running.has(id)) return;
  const todo = turns.flatMap((t, i) => (stale(t) ? [i] : [])), all = todo.length;
  let done = 0, error = '';
  const tell = () => mark(id, `${COPY[language].doing}, ${done} of ${all}`);
  const work = async () => {
    while (todo.length && !error) {
      const i = todo.shift(), t = (await store.get(id))?.turns[i];
      if (!t) return;
      const from = words(t), { text, issues, model, prompts } = await engine.english(language, from);
      await store.update(id, (now) => { now.turns[i].english = { from, text, issues, model, prompts, at: new Date().toISOString() }; });
      done++;
      tell();
    }
  };
  tell();
  engine.keepAwake(true);
  await Promise.all([work(), work(), work()].map((w) => w.catch((e) => { error ||= e.message || 'Something went wrong.'; })));
  engine.keepAwake(false);
  running.delete(id);
  dispatchEvent(new CustomEvent('progress', { detail: { id, error, done: true } }));
}

// ---------- one recording
async function recording(me, id, page, at) {
  const item = await store.get(id);
  if (me !== screen) return;
  if (!item) return show('Recording not found', el('a', { className: 'button', href: '#/' }, 'See all recordings'));
  if (!finished(item)) return unfinished(me, item);
  const wav = await store.getAudio(id);
  if (me !== screen) return;
  (({ share: sharing, en: copy, finish: done })[page] ?? transcript)(me, item, wav, at - 1);
}

// Three pages of the same recording, one tap apart. replace: Back then leads to the list, not through the tabs.
function tabs(item, now) {
  return el('nav', { className: 'tabs', attrs: { 'aria-label': 'This recording' } }, ...[...COPY[item.language].tabs, 'Finish'].map((name, i) => {
    const here = i === now, href = `#/r/${item.id}${['', '/en', '/finish'][i]}`;
    return el('a', { href, attrs: here ? { 'aria-current': 'page' } : {}, on: { click: (e) => { e.preventDefault(); if (!here) location.replace(href); } } }, name);
  }));
}

// One sound at a time: a part stops the whole recording and any other part, and the other way round.
// blocks: the page's elements for the parts, in order, so the one being heard can be marked.
function sounds(item, wav, blocks) {
  const url = URL.createObjectURL(wav);
  const whole = el('audio', { src: url, on: { play: () => { pause(); follow(); }, pause: follow, timeupdate: follow, ended: follow } });
  const all = el('button', { type: 'button', className: 'play', on: { click: () => (whole.paused ? whole.play() : whole.pause()) } },
    icon('play'), icon('pause'), unseen('Play recording'));
  const head = el('b', { hidden: true });
  let bands = el('i');
  // Pressing the strip plays from that place. Without a pointer, each part has its own Play button.
  const seek = el('span', { className: 'seek', on: { click: (e) => {
    const box = seek.getBoundingClientRect();
    whole.currentTime = Math.max(0, Math.min(.999, (e.clientX - box.left) / box.width)) * item.seconds;
    whole.play();
  } } }, bands, head);
  function follow() {
    const on = !whole.paused, t = whole.currentTime;
    all.classList.toggle('on', on);
    all.lastChild.textContent = on ? 'Pause recording' : 'Play recording';
    head.hidden = !t || whole.ended;
    head.style.left = `${100 * t / item.seconds}%`;
    blocks().forEach((p, i) => p.classList.toggle('now', on && t >= item.turns[i].start && t < item.turns[i].end));
  }
  // The part being heard, or paused. Each part is known by the word on its own Play button.
  const player = new Audio();
  let playing = null, clipUrl = '', step = 0;   // step: seconds to go back when carrying on, to hear the last words again
  const tell = () => {
    if (!playing) return;
    playing.textContent = player.paused ? 'Play' : 'Pause';
    playing.parentNode.classList.toggle('on', !player.paused);
  };
  player.onplay = player.onpause = tell;
  player.onended = stop;
  function pause() { if (!player.paused) { player.pause(); step = 1; tell(); } }
  function stop() {
    player.pause();
    tell();
    playing = null;
    URL.revokeObjectURL(clipUrl);
  }
  const goBack = (seconds) => { player.currentTime = Math.max(0, player.currentTime - seconds); };
  function play(t, name, note, speed = 1) {
    if (playing === name) {
      if (!player.paused) return pause();
      goBack(step);
    } else {
      stop();
      playing = name;
      player.src = clipUrl = URL.createObjectURL(clip(wav, t.start, t.end));
    }
    step = 0;
    whole.pause();
    player.playbackRate = player.defaultPlaybackRate = speed;
    const started = player.play();
    tell();
    started.catch((e) => {
      if (playing !== name || e.name === 'AbortError') return;
      stop();
      note.textContent = 'This part could not be played.';
      say(note.textContent);
    });
  }
  return { all, seek, whole, play,
    leave: (name) => { if (playing === name) stop(); },
    back: (name) => { if (playing === name) { goBack(5); step = 0; } },
    speed: (n) => { player.playbackRate = player.defaultPlaybackRate = n; },
    bands: (fresh) => { bands.replaceWith(fresh); bands = fresh; },
    close: () => { stop(); whole.pause(); URL.revokeObjectURL(url); } };
}

// What both pages share: saving one part's changes, and the download.
function saver(item) {
  const saved = el('span', { className: 'quiet' }), problem = el('p', { className: 'error', attrs: { role: 'alert' } });
  let timer;
  async function take() {
    problem.textContent = '';
    try { const { name, text } = textFile(item); if (await engine.saveText(name, text)) say('Downloaded'); } catch (e) { problem.textContent = e.message; problem.scrollIntoView({ block: 'center' }); }
  }
  return { saved, problem, take, close: () => clearTimeout(timer),
    async keep(change, note, before = '') {
      clearTimeout(timer);
      try {
        await store.update(item.id, change);
        note.textContent = before;
        saved.textContent = 'Saved';
        timer = setTimeout(() => { saved.textContent = ''; }, 1500);
      } catch {
        saved.textContent = '';
        // From here, because another page would read back what was saved before.
        note.replaceChildren('Not saved. Download your text now.', el('button', { type: 'button', on: { click: take } }, icon('download'), 'Download text'));
        say('Not saved. Download your text now.');
      }
    } };
}
const hasText = (item) => [...item.turns.map(words), item.finalText].some((t) => t.trim());
// Final text typed before 29 Dec 2026, when there was one box for the whole recording. Still shown and downloaded.
const earlier = (item) => (item.finalText.trim() ? el('section', { className: 'extra' }, el('h2', {}, 'Earlier final text'),
  el('p', { className: 'original', lang: 'en' }, item.finalText)) : null);

// How fast a part is played while it is being checked. One choice for all recordings.
const SPEEDS = [1, .75, .5], SPEED = 'saurara-speed';
const speed = () => SPEEDS.find((n) => n === Number(localStorage.getItem(SPEED))) ?? 1;

// ---------- first tab: the words as spoken. at: the part to open, when coming from a search
function transcript(me, item, wav, asked) {
  const hausa = item.language === 'ha';
  const { saved, problem, keep, close } = saver(item);
  const sound = sounds(item, wav, () => view.querySelectorAll('.part'));
  const count = el('span', { className: 'count' });
  const next = el('button', { type: 'button', on: { click: go } });
  const lines = [];   // for each part: what opens and closes it
  let at = -1;        // the part last worked on, the only one that can be open
  const left = () => item.turns.map((t, i) => (t.checkedAt ? -1 : i)).filter((i) => i >= 0);
  function recount() {
    count.textContent = checked(item);
    const more = left().length > 0;
    next.replaceChildren(...(more ? [icon('next'), 'Next', unseen(' unchecked part')] : [hasText(item) && !translated(item) ? COPY[item.language].tabs[1] : 'Finish', icon('forward')]));
    next.className = more ? '' : 'main';
    sound.bands(strip(item));
  }
  // To the first unchecked part after the last one worked on, then round to the top; when none is left, on to the next page.
  function go() {
    const n = left().find((i) => i > at) ?? left()[0];
    if (n == null) return location.replace(`#/r/${item.id}/${hasText(item) && !translated(item) ? 'en' : 'finish'}`);
    goTo(n);
  }
  function goTo(n) {
    open(n);
    lines[n].button.focus({ preventScroll: true });
    lines[n].button.scrollIntoView({ block: 'start' });
  }
  // Reads as a document; one part at a time opens to be heard, fixed and ticked. What was tapped stays where it was on the screen.
  function open(n) {
    const { button } = lines[n], from = button.getBoundingClientRect().top;
    if (at !== n) lines[at]?.show(false);
    at = n;
    lines[n].show(true);
    scrollBy(0, button.getBoundingClientRect().top - from);
  }
  // English arriving from the other tab's work
  const onProgress = async ({ detail }) => {
    const now = detail.id === item.id && await store.get(item.id);
    if (!now || me !== screen) return;
    item.turns.forEach((t, i) => { t.english = now.turns[i].english; });
    recount();
  };
  addEventListener('progress', onProgress);
  cleanup = () => { removeEventListener('progress', onProgress); sound.close(); close(); };

  function part(t, i) {
    const which = `, part ${i + 1}`;
    const note = el('p', { className: 'note' });
    const name = unseen('Play');
    const flag = el('p', { className: 'chip', hidden: !!t.checkedAt }, 'Few words, listen again');
    const box = el('textarea', { id: `part-${i + 1}`, value: words(t), lang: item.language, spellcheck: !hausa,
      placeholder: 'No words', on: { input: edit }, attrs: { 'aria-label': `${LANG[item.language]} text${which}` } });
    const tick = el('input', { type: 'checkbox', checked: !!t.checkedAt, on: { change: mark } });
    const first = el('p', { className: 'original', hidden: true, id: `first-${i + 1}`, lang: t.text ? item.language : 'en' }, t.text || '(no words heard)');
    const peek = el('button', { type: 'button', className: 'plain', attrs: { 'aria-expanded': 'false', 'aria-controls': first.id },
      on: { click: () => { first.hidden = !first.hidden; peek.setAttribute('aria-expanded', String(!first.hidden)); } } }, 'Original', unseen(which));
    let removed = '';

    // Until something is changed the box itself shows the original, so there is nothing more to open.
    function compare() {
      peek.hidden = box.value === t.text;
      if (peek.hidden) { first.hidden = true; peek.setAttribute('aria-expanded', 'false'); }
    }
    const record = (before) => {
      const { corrected, checkedAt } = t;
      keep((now) => {
        now.turns[i].corrected = corrected;
        if (checkedAt) now.turns[i].checkedAt = checkedAt; else delete now.turns[i].checkedAt;
        if (corrected === undefined) delete now.turns[i].corrected;
      }, note, before);
      recount();
    };
    function edit() {
      t.corrected = box.value;
      compare();
      if (t.checkedAt) {
        delete t.checkedAt;
        tick.checked = flag.hidden = false;
        removed = 'Changed, so tick it again.';
        say(removed);
      }
      record(removed);
    }
    function mark() {
      removed = '';
      if (tick.checked) { t.corrected = box.value; t.checkedAt = new Date().toISOString(); } else delete t.checkedAt;
      flag.hidden = tick.checked;
      record();
      say(checked(item));
    }
    compare();
    const said = el('span', { className: 'said' }), done = el('span', { className: 'ok' }, icon('check'), unseen('Checked. '));
    const pace = el('button', { type: 'button', className: 'plain', on: { click: () => {
      localStorage.setItem(SPEED, SPEEDS[(SPEEDS.indexOf(speed()) + 1) % SPEEDS.length]);
      sound.speed(speed());
      paced();
      say(pace.firstChild.textContent);
    } } });
    const paced = () => pace.replaceChildren(speed() === 1 ? 'Normal speed' : `Speed ${speed()}`, unseen(which));
    paced();
    // In the order of the work: listen, fix, tick.
    const tools = el('div', { className: 'tools', id: `tools-${i + 1}`, hidden: true }, el('div', { className: 'row' },
      el('button', { type: 'button', className: 'play', on: { click: () => sound.play(t, name, note, speed()) } }, icon('play'), icon('pause'), name, unseen(which)),
      el('button', { type: 'button', className: 'plain', on: { click: () => sound.back(name) } }, icon('again'), 'Back 5 s', unseen(which)), pace),
    box, el('div', { className: 'row' }, peek, el('label', { className: 'check' }, tick, el('span', {}, 'Checked', unseen(which)))), first);
    const button = el('button', { type: 'button', className: 'line', attrs: { 'aria-controls': tools.id }, on: { click: () => (tools.hidden ? open(i) : show(false)) } },
      el('span', { className: 'time' }, clock(t.start), unseen(` to ${clock(t.end)}. `)), done, said, unseen(which));
    function show(now) {
      tools.hidden = !now;
      if (now) paced(); else sound.leave(name);   // a closed part has no button to stop it with
      button.setAttribute('aria-expanded', String(now));
      const text = words(t).trim();
      said.replaceChildren(text || (t.checkedAt ? 'No speech here' : 'No words'));
      said.lang = text ? item.language : 'en';
      said.classList.toggle('quiet', !text);
      said.hidden = now;
      done.hidden = now || !t.checkedAt;
    }
    show(false);
    lines[i] = { button, show };
    return el('section', { className: 'part' }, el('h2', { className: 'sr-only' }, `Part ${i + 1}`), button, sparse(t) ? flag : null, tools, note);
  }

  // The name is asked for here, when there is something to name, and not before recording.
  const input = el('input', { type: 'text', id: 'title', maxLength: 120, autocomplete: 'off' });
  const nameProblem = el('p', { className: 'note' });
  const form = el('form', { className: 'naming', hidden: true, on: { submit: async (e) => {
    e.preventDefault();
    const title = input.value.trim() || item.title;
    try { await store.update(item.id, (now) => { now.title = title; }); } catch { nameProblem.textContent = 'Not saved.'; return say('Not saved.'); }
    item.title = bar.querySelector('h1').textContent = title;
    document.title = `${title} – Saurara`;
    form.hidden = true;
    rename.focus();
  } } }, el('label', { className: 'field', htmlFor: 'title' }, 'Place or group, not a person'),
  el('div', { className: 'row' }, input, el('button', { type: 'submit' }, 'Save')), nameProblem);
  const rename = el('button', { type: 'button', className: 'plain', on: { click: () => {
    input.value = item.title; form.hidden = false; scrollTo(0, 0); input.focus(); input.select();
  } } }, icon('edit'), unseen('Rename'));

  recount();
  show(item.title, form,
    el('p', { className: 'hint' }, item.turns.some((t) => t.text) ? 'First draft. Tap any text to listen, fix and tick.' : 'No words were heard.'),
    el('div', { className: 'sheet' }, ...item.turns.map(part)), problem,
    el('div', { className: 'follow' }, sound.all, el('div', { className: 'middle' }, sound.seek, el('div', { className: 'row' }, count, saved)), next, sound.whole));
  bar.append(rename, tabs(item, 0));
  if (lines[asked]) goTo(asked);
}

// ---------- second tab: English from Hausa, or a tidy copy of English speech. Made by the helper team, corrected by the user.
const UNCLEAR = /\[unclear(?::\s*([^\]]*))?\]/gi;   // how the helpers mark a word they are guessing
function marked(text) {
  let from = 0;
  const out = [];
  for (const m of text.matchAll(UNCLEAR)) {
    out.push(text.slice(from, m.index), el('mark', {}, m[1]?.trim() || '…', unseen(' (a guess)')));
    from = m.index + m[0].length;
  }
  return [...out, text.slice(from)];
}

// Things that use our server need the code each NGO was given. Asked for once.
function doorFor(then) {
  const code = el('input', { type: 'text', id: 'code', maxLength: 20, autocomplete: 'off', autocapitalize: 'characters', spellcheck: false });
  const codeProblem = el('p', { className: 'error', attrs: { role: 'alert' } });
  const door = el('form', { className: 'naming', hidden: true, on: { submit: async (e) => {
    e.preventDefault();
    codeProblem.textContent = '';
    try {
      if (!await engine.useCode(code.value.replace(/[^a-z0-9]/gi, ''))) { codeProblem.textContent = 'That code is not right.'; return code.focus(); }
    } catch (error) { codeProblem.textContent = error.message; return; }
    door.hidden = true;
    then();
  } } }, el('label', { className: 'field', htmlFor: 'code' }, 'Access code, from JJMB Data Science Hub'),
  el('div', { className: 'row' }, code, el('button', { type: 'submit' }, 'Continue')), codeProblem);
  const askCode = () => { door.hidden = false; scrollTo(0, 0); code.focus(); };
  return { door, askCode };
}

function copy(me, item, wav, asked) {
  const label = COPY[item.language], { saved, problem, keep, close } = saver(item);
  const sound = sounds(item, wav, () => view.querySelectorAll('.para'));
  const line = el('p', { className: 'count' }), hint = el('p', { className: 'hint' });
  const sheet = el('div', { className: 'sheet' });
  const make = (text) => el('button', { type: 'button', className: 'main', on: { click: () => { problem.textContent = ''; if (engine.needsCode()) askCode(); else translate(item); } } }, text);
  const { door, askCode } = doorFor(() => translate(item));
  const dock = el('div', { className: 'follow' });
  let shown = [];   // what each paragraph was drawn from, so one being edited is left alone

  function para(t, i) {
    const which = `, part ${i + 1}`, note = el('p', { className: 'note' }), name = unseen('Play');
    const when = el('button', { type: 'button', className: 'plain when', on: { click: () => sound.play(t, name, note) } }, icon('play'), icon('pause'),
      clock(t.start), name, unseen(which));
    const out = el('section', { className: 'para' }, when);
    if (!words(t).trim()) { out.append(el('p', { className: 'quiet' }, 'No words')); return out; }
    if (!t.english) { const w = writing(); w.classList.add(running.has(item.id) ? 'busy' : 'idle'); out.append(w); return out; }
    const read = el('button', { type: 'button', className: 'read', on: { click: () => { box.value = english(t); read.replaceWith(box); box.focus(); } } });
    const box = el('textarea', { lang: 'en', spellcheck: true, attrs: { 'aria-label': `English text${which}` }, on: {
      input: () => {
        t.english.corrected = box.value;
        keep((now) => { if (now.turns[i].english) now.turns[i].english.corrected = box.value; }, note);
        head();
      },
      blur: () => { if (english(t).trim()) { fill(); box.replaceWith(read); } },
    } });
    const fill = () => read.replaceChildren(unseen(`Edit${which}: `), ...marked(english(t)));
    fill();
    const asked = t.english.issues?.length && t.english.corrected == null;
    out.append(english(t).trim() ? read : box, ...[
      stale(t) ? el('p', { className: 'chip' }, `${label.tabs[0]} changed`) : null,
      asked ? el('details', {}, el('summary', {}, 'Look again', unseen(which)), el('ul', { className: 'facts' }, ...t.english.issues.map((x) => el('li', {}, x)))) : null,
    ].filter(Boolean), note);
    return out;
  }
  // The line above the text and the bar below it.
  function head() {
    const working = running.get(item.id), some = item.turns.some((t) => t.english), missing = item.turns.filter(stale).length;
    const unchecked = item.turns.length - ticked(item), guesses = item.turns.some((t) => english(t).search(UNCLEAR) >= 0);
    line.textContent = working ?? (missing ? `${missing} of ${item.turns.length} to do` : 'Ready');
    hint.textContent = working ? 'Keep Saurara open' : !hasText(item) ? 'There are no words yet.'
      : !some ? (unchecked ? label.first : 'Written by an AI. Needs internet.')
        : guesses ? 'AI draft. Yellow words are guesses.' : 'AI draft. Tap to change it.';
    sound.bands(strip(item, undefined, (t) => t.english && !stale(t)));
    const middle = el('div', { className: 'middle' }, sound.seek, el('div', { className: 'row' }, line, saved));
    dock.replaceChildren(...(!some && !working ? (hasText(item) ? [make(label.make)] : [])
      : [sound.all, middle, working ? null : missing ? make('Continue') : el('button', { type: 'button', className: 'main', on: { click: () => location.replace(`#/r/${item.id}/finish`) } }, 'Finish', icon('forward')), sound.whole].filter(Boolean)));
  }
  function body() {
    sheet.hidden = !item.turns.some((t) => t.english) && !running.has(item.id);
    picture.hidden = !sheet.hidden;
    item.turns.forEach((t, i) => {
      const now = JSON.stringify([t.english?.at, t.english?.from, words(t), running.has(item.id) && !t.english]);
      if (shown[i] === now) return;
      const fresh = para(t, i);
      if (sheet.children[i]) sheet.children[i].replaceWith(fresh); else sheet.append(fresh);
      shown[i] = now;
    });
  }
  const picture = el('div', { className: 'picture' }, wave(), writing());
  const onProgress = async ({ detail }) => {
    const now = detail.id === item.id && await store.get(item.id);
    if (!now || me !== screen) return;
    item.turns.forEach((t, i) => { if (now.turns[i].english?.at !== t.english?.at) t.english = now.turns[i].english; });
    body();
    head();
    if (detail.error) { problem.textContent = detail.error; if (engine.needsCode()) askCode(); }
    else say(detail.done ? 'Ready' : line.textContent);
  };
  addEventListener('progress', onProgress);
  cleanup = () => { removeEventListener('progress', onProgress); sound.close(); close(); };
  body();
  head();
  show(item.title, hint, problem, door, picture, sheet, earlier(item), dock);
  bar.append(tabs(item, 1));
  const there = sheet.children[asked];
  if (there) { there.querySelector('button').focus({ preventScroll: true }); there.scrollIntoView({ block: 'start' }); }
}

// ---------- third tab: what to do with the corrected text
function done(me, item, wav) {
  const { problem, take, close } = saver(item), name = COPY[item.language].tabs[1] === 'English' ? 'English copy' : 'Clean copy';
  const inside = el('ul', { className: 'facts' });
  const get = el('button', { type: 'button', className: 'main', on: { click: take } }, icon('download'), 'Download corrected text');
  const send = el('button', { type: 'button', hidden: !engine.canSend, on: { click: async () => {
    problem.textContent = '';
    try { const { name, text } = textFile(item); await engine.sendText(name, text); } catch (e) { problem.textContent = e.message; }
  } } }, icon('send'), 'Send corrected text');
  // The sound only ever goes to a place staff choose on the phone's own save screen.
  const kept = SOUND_MAY_BE_KEPT.includes(item.consent.wording), wrong = el('p', { className: 'error', attrs: { role: 'alert' } }), line = el('p', {});
  const size = `About ${Math.max(1, Math.round(wav.size / 1e6))} MB. Anyone who has the file can hear it, so keep it somewhere safe.`;
  line.textContent = kept ? size : 'The people recorded were told it stays on this device, so it cannot be saved elsewhere.';
  const keep = el('button', { type: 'button', on: { click: async () => {
    wrong.textContent = '';
    keep.disabled = true;
    engine.keepAwake(true);
    try {
      const saved = await engine.saveSound(`${fileName(item)}.wav`, wav, (share) => { line.textContent = `Saving, ${Math.floor(100 * share)}%. Keep Saurara open.`; });
      if (saved) say('Sound saved');
    } catch (e) { wrong.textContent = e.message; }
    engine.keepAwake(false);
    keep.disabled = false;
    line.textContent = size;
  } } }, icon('download'), 'Save the sound');
  function tell() {
    const all = item.turns.length, some = item.turns.some((t) => english(t).trim()), old = item.turns.filter(stale).length;
    get.disabled = send.disabled = !hasText(item);
    inside.replaceChildren(...[`${ticked(item)} of ${all} ${all === 1 ? 'part' : 'parts'} checked.${ticked(item) < all ? ' The rest are marked in the file.' : ''}`,
      `${LANG[item.language]} text included.`, !some ? `No ${name} yet.` : old ? `${name} included, but ${old} of ${all} parts are missing or out of date.` : `${name} included.`].map((text) => el('li', {}, text)));
  }
  const onProgress = async ({ detail }) => {
    const now = detail.id === item.id && await store.get(item.id);
    if (now && me === screen) { item.turns = now.turns; tell(); }
  };
  addEventListener('progress', onProgress);
  cleanup = () => { removeEventListener('progress', onProgress); close(); };
  tell();
  const shared = item.share?.at, ready = engine.canShare && (item.share || ticked(item)), label = shared ? 'Shared for training' : 'Upload voice and corrected text';
  const why = shared ? 'Thank you. You can see or delete what was sent.' : !engine.canShare ? 'This works in the phone app.' : !ready ? 'First tick the parts you have checked.'
    : item.consent.share ? 'They said yes to this. Only ticked parts can be sent.' : 'They have not said yes to this. You will be asked to read them the question first.';
  show(item.title, el('section', { className: 'gives' }, el('h2', {}, icon('download'), 'The text'), inside, get, send, problem),
    el('section', { className: 'gives' }, el('h2', {}, icon('mic'), 'The sound'), line, kept ? keep : null, wrong),
    el('section', { className: 'gives' }, el('h2', {}, icon('up'), 'Help Saurara learn'), el('p', {}, why),
      ready ? el('a', { className: 'button', href: `#/r/${item.id}/share` }, icon('up'), label) : el('button', { type: 'button', disabled: true }, icon('up'), label)),
    el('p', { className: 'quiet' }, `${LANG[item.language]}, ${length(item.seconds)}, ${when(item.createdAt)}`), remover(item));
  bar.append(tabs(item, 2));
}

// ---------- giving corrected parts for training: only ticked ones, only after a second yes, and never a part the user leaves out
function sharing(me, item, wav) {
  const parts = item.turns.map((t, i) => ({ t, i })).filter(({ t }) => t.checkedAt && words(t).trim());
  const sound = sounds(item, wav, () => []), problem = el('p', { className: 'error', attrs: { role: 'alert' } });
  const agreed = item.consent.share, ask = second(item.language, tell);
  const line = el('p', { className: 'quiet' }), send = el('button', { type: 'button', className: 'main', on: { click: go } });
  let after = go;   // what goes on once the code is right
  const { door, askCode } = doorFor(() => after());
  cleanup = () => sound.close();
  if (item.share?.at) return sent();
  const rows = parts.map(({ t, i }) => {
    const which = `, part ${i + 1}`, note = el('p', { className: 'note' }), name = unseen('Play');
    const pick = el('input', { type: 'checkbox', checked: true, on: { change: tell } });
    return { t, i, pick, row: el('section', { className: 'part' }, el('div', { className: 'row' },
      el('button', { type: 'button', className: 'play', on: { click: () => sound.play(t, name, note) } }, icon('play'), icon('pause'), name, unseen(which)),
      el('span', { className: 'time' }, clock(t.start)), el('label', { className: 'check' }, pick, el('span', {}, 'Send', unseen(which)))),
    el('p', { className: 'original', lang: item.language }, words(t)), note) };
  });
  const picked = () => rows.filter((r) => r.pick.checked);
  let busy = false;
  function tell() {
    const n = picked().length;
    send.disabled = busy || !n || !(agreed || ask.yes.checked);
    if (!busy) send.replaceChildren(icon('up'), `Send ${n} ${n === 1 ? 'part' : 'parts'}`);
  }
  async function go() {
    if (busy || !picked().length || !(agreed || ask.yes.checked)) return;
    problem.textContent = '';
    after = go;
    if (engine.needsCode()) return askCode();
    busy = true;
    rows.forEach((r) => { r.pick.disabled = true; });
    tell();
    engine.keepAwake(true);
    try {
      const chosen = picked(), consent = agreed ?? { given: true, at: new Date().toISOString(), wording: SHARE_VERSION };
      // The number is saved before anything leaves, so whatever arrives can always be found and deleted.
      const id = item.share?.id ?? crypto.randomUUID();
      if (!item.share) { item.share = { id }; await store.update(item.id, (now) => { now.share = { id }; }); }
      const list = [];
      for (const { t } of chosen) {
        line.textContent = `Sending ${list.length + 1} of ${chosen.length}. Keep Saurara open.`;
        say(line.textContent);
        list.push({ sha: await engine.shareClip(id, clip(wav, t.start, t.end)), start: t.start, end: t.end, text: words(t), original: t.text });
      }
      await engine.shareDone({ share: id, language: item.language, model: item.modelId, consent, parts: list });
      item.share = { id, at: new Date().toISOString(), parts: list.length, consent };
      await store.update(item.id, (now) => { now.share = item.share; });
      say('Sent. Thank you.');
      if (me === screen) sent();
    } catch (e) {
      problem.textContent = e.message;
      if (engine.needsCode()) askCode();
    } finally {
      engine.keepAwake(false);
      busy = false;
      line.textContent = '';
      rows.forEach((r) => { r.pick.disabled = false; });
      tell();
    }
  }
  // Also offered when sending stopped half way, because some parts may have arrived.
  function undo(name) {
    const box = el('section', { className: 'remove' });
    const wrong = el('p', { className: 'error', attrs: { role: 'alert' } });
    const button = el('button', { type: 'button', className: 'danger', on: { click: remove } }, name);
    async function remove() {
      wrong.textContent = '';
      after = remove;
      if (engine.needsCode()) return askCode();
      button.disabled = true;
      try {
        await engine.unshare(item.share.id);
        await store.update(item.id, (now) => { delete now.share; });
        say('Deleted from the shared store');
        if (me === screen) route();
      } catch (e) { wrong.textContent = e.message; button.disabled = false; if (engine.needsCode()) askCode(); }
    }
    box.append(wrong, button);
    return box;
  }
  function sent() {
    const { id, at, parts: n } = item.share;
    show('Shared for training', door, el('p', { className: 'lead' }, 'Thank you. This helps Saurara listen better.'),
      el('ul', { className: 'facts' }, el('li', {}, `${n} ${n === 1 ? 'part' : 'parts'} sent, ${when(at)}`), el('li', {}, `Number: ${id.slice(0, 8)}`),
        el('li', {}, 'If anyone changes their mind, delete it here.')), undo('Delete what was sent'));
    back();
  }
  function back() { const a = bar.querySelector('.back'); a.href = `#/r/${item.id}/finish`; a.lastChild.textContent = 'Back to Finish'; }
  tell();
  show('Help Saurara listen better', door,
    agreed ? el('p', { className: 'hint' }, `Everyone said yes to sharing, ${when(agreed.at)}.`)
      : el('section', {}, el('div', { className: 'row' }, el('h2', {}, 'Read this aloud'), el('span', { className: 'chip' }, 'Draft wording')), ...ask.body),
    el('h2', {}, 'Leave out names'), el('p', { className: 'hint' }, 'Untick any part with a name, phone number or address.'),
    ...rows.map((r) => r.row), problem, line, item.share ? undo('Delete what already arrived') : null, el('div', { className: 'dock' }, send));
  back();
}

function unfinished(me, item, error) {
  const line = el('p', { className: 'state' });
  let bands = el('div');
  const wait = el('p', { className: 'quiet' }, 'Keep Saurara open');
  const again = el('button', { type: 'button', className: 'main', on: { click: () => transcribe(item.id) } }, 'Continue');
  const problem = el('p', { className: 'error', attrs: { role: 'alert' } }, error);
  const draw = (now) => {
    const done = now.turns.length, all = item.pieces.length;
    const text = running.get(item.id);
    line.textContent = text ?? status(now);
    const fresh = strip(now, { role: 'progressbar', 'aria-label': 'Parts transcribed', 'aria-valuemin': 0,
      'aria-valuemax': all, 'aria-valuenow': done });
    bands.replaceWith(fresh);
    bands = fresh;
    bands.classList.add('big');
    if (text) bands.children[done]?.classList.add('busy');
    wait.hidden = !text;
    again.hidden = !!text;
    if (text) { problem.textContent = ''; say(text); }
  };
  const onProgress = async ({ detail }) => {
    if (detail.id !== item.id) return;
    const now = await store.get(item.id);
    if (me !== screen || !now) return;
    if (finished(now)) { say('Transcript ready'); return route(); }
    draw(now);
    if (detail.error) problem.textContent = detail.error;
  };
  addEventListener('progress', onProgress);
  cleanup = () => removeEventListener('progress', onProgress);
  show(item.title, line, bands, wait, problem, again, remover(item));
  draw(item);
}

function remover(item) {
  const box = el('section', { className: 'remove' });
  const ask = () => {
    const no = el('button', { type: 'button', on: { click: () => { idle(); box.querySelector('button').focus(); } } }, 'Keep it');
    box.replaceChildren(el('p', {}, item.share ? 'Delete the sound and text from this phone? What you shared for training stays. To delete that too, do it first, under “Shared for training”.' : 'Delete the sound and text for good?'),
      el('button', { type: 'button', className: 'stop', on: { click: async () => {
        await store.remove(item.id); engine.forgetSent(); say('Deleted'); location.hash = '#/';
      } } }, 'Delete'), no);
    no.focus();
  };
  const idle = () => box.replaceChildren(
    el('button', { type: 'button', className: 'danger', on: { click: ask } }, 'Delete'));
  idle();
  return box;
}

const fileName = (item) => item.title.replace(/[\\/:*?"<>|\x00-\x1f]+/g, ' ').trim().slice(0, 80) || 'transcript';
// The one text file, whether it is downloaded or sent.
function textFile(item) {
  const typed = item.finalText.trim(), hausa = item.language === 'ha', made = item.turns.filter((t) => english(t).trim());
  const all = item.turns.length, parts = (n) => `${n} of ${all} ${all === 1 ? 'part' : 'parts'}`, time = (t) => `${clock(t.start)} to ${clock(t.end)}`;
  const edited = made.filter((t) => t.english.corrected != null).length, old = made.filter(stale).length;
  const text = [item.title, `Recorded in ${LANG[item.language]}, added ${when(item.createdAt)}`,
    `${parts(ticked(item))} checked against the sound`, '',
    ...(made.length ? [hausa ? 'ENGLISH COPY (AI draft)' : 'CLEAN COPY (AI draft)', '',
      ...item.turns.flatMap((t) => [`${time(t)}${t.english && stale(t) ? ' [the text below was changed later]' : ''}`,
        english(t).trim() || (words(t).trim() ? '(not made)' : '(no words)'), ''])] : []),
    ...(typed ? ['FINAL TEXT SAVED EARLIER', '', typed, ''] : []),
    `${LANG[item.language].toUpperCase()} TEXT`, '',
    ...item.turns.flatMap((t) => [`${time(t)}${t.checkedAt ? '' : ' [not checked]'}`,
      words(t).trim() || (t.checkedAt ? '(no speech in this part)' : '(no words)'), '']),
    '---',
    `First written by a speech model (${item.modelId}), then open to correction by the user. The model gives no confidence scores.`,
    'Nobody has confirmed the parts marked [not checked]. They may still contain the model\'s mistakes.',
    ...(typed ? ['The final text saved earlier was entered by the user, who may have started from the model\'s text.'] : []),
    ...(made.length ? [`The ${hausa ? 'English' : 'clean'} copy was written by an AI (DeepSeek ${[...new Set(made.map((t) => t.english.model))].join(', ')}, instructions `
        + `${[...new Set(made.map((t) => t.english.prompts))].join(', ')}). The user changed ${parts(edited)}. It may be wrong.`,
      '[unclear: word] marks a guess.', ...(old ? [`${parts(old)} of it are out of date.`] : [])] : ['No AI helper was used.']), ''].join('\n').replace(/\r?\n/g, '\r\n');
  return { name: `${fileName(item)}.txt`, text: `\ufeff${text}` };
}

function route() {
  cleanup(); cleanup = () => {};
  const me = ++screen;
  const [, id, part, at] = location.hash.match(/^#\/r\/([^/]+?)(?:\/(en|share|finish))?(?:\/(\d+))?$/) ?? [];
  const page = id ? recording(me, id, part, at) : location.hash === '#/new' ? fresh() : location.hash === '#/upload' ? fresh(true)
    : location.hash === '#/help' ? help() : location.hash === '#/inside' ? inside()
      : location.hash === '#/features' ? features() : location.hash === '#/about' ? about() : home(me);
  Promise.resolve(page).catch(() => {
    if (me === screen) show('That did not work', el('p', {}, 'Your recordings could not be opened.'));
  });
}
addEventListener('hashchange', route);
route();
// The maker's logo, then the app's name, cover the first page for a moment. A tap or a key ends it sooner; only the first tap is held back from what is under it.
const intro = document.getElementById('intro'), enter = () => intro.remove();
intro.addEventListener('click', enter);
intro.addEventListener('animationend', (e) => { if (e.target === intro) enter(); });
addEventListener('keydown', enter, { once: true });
// A recording the phone made before the app was closed or cut off.
const left = engine.recorder ? collect().then((id) => { if (id) transcribe(id); }).catch(() => {}) : null;
