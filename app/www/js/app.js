import * as store from './store.js';
import * as engine from './engine.js';
import { RATE, decodeTo16k, split, toWav, clip, pcmFromWav } from './audio.js';

const view = document.getElementById('view');
const live = document.getElementById('live');
const LANG = { ha: 'Hausa', en: 'English' };
const CONSENT_VERSION = 'draft-2026-12-22';   // wording awaits the owner's sign-off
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
  play: 'M8 5v14l11-7z', pause: 'M8.5 6v12M15.5 6v12', stop: 'M7 7h10v10H7z',
  check: 'M5 12.5l4.5 4.5L19 7.5', back: 'M15 5l-7 7 7 7', next: 'M12 5v14M6 13l6 6 6-6',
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
  : ticked(item) === item.turns.length ? 'Checked' : checked(item));

// A recording drawn as a strip of cloth: one band per part, as wide as the part is long.
// Pale = not transcribed yet, mid = transcribed, dark = checked. The same facts always stand beside it in words.
function strip(item, attrs = { 'aria-hidden': 'true' }) {
  return el('div', { className: item.pieces.length > 40 ? 'strip fine' : 'strip', attrs }, ...item.pieces.map(([a, b], i) => {
    const t = item.turns[i], band = el('i', { className: !t ? '' : t.checkedAt ? 'done' : 'heard' });
    band.style.flexGrow = b - a;
    return band;
  }));
}

function show(title, ...kids) {
  const h = el('h1', { tabIndex: -1 }, title);
  const back = /^#\/./.test(location.hash) ? el('a', { className: 'back', href: '#/' }, icon('back'), 'Recordings') : null;
  const top = kids.find((k) => k?.className === 'top');   // the home page's dark top holds its own heading
  top?.prepend(h);
  document.body.className = '';
  view.replaceChildren(...[back, top ? null : h, ...kids].filter((k) => k != null));
  document.title = `${title} – Saurara`;
  scrollTo(0, 0);
  h.focus();
}
// A dark page with one thing to do.
function stage(...args) {
  show(...args);
  document.body.className = 'dark';
  view.querySelector('.back')?.remove();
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

// ---------- home
const dock = () => el('div', { className: 'dock' },
  el('a', { className: 'button main', href: '#/new' }, icon('mic'), 'Record'),
  el('a', { className: 'button', href: '#/upload' }, icon('upload'), 'Upload'));

async function home(me) {
  const items = await store.list();
  if (me !== screen) return;
  const list = el('ul', { className: 'list' });
  const draw = (all) => {
    const held = list.contains(document.activeElement) ? document.activeElement.hash : null;
    list.replaceChildren(...all.map((i) => { const text = status(i);
      return el('li', {}, el('a', { href: `#/r/${i.id}` }, el('strong', {}, i.title), strip(i),
        el('span', { className: 'row' }, el('span', { className: 'state' }, text === 'Checked' ? icon('check') : null, text),
          el('span', { className: 'quiet' }, lately(i.createdAt))))); }));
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
  if (!items.length) return stage('Turn a conversation into text', el('div', { className: 'picture' }, wave(), writing()), dock());
  show('Your recordings', el('div', { className: 'top' }), dock(), list);
}

// ---------- help: everything the other pages no longer say
function help() {
  const part = { start: 0, end: 1, text: '' };
  const drawn = (turns) => strip({ pieces: SIZES.map((n) => [0, n]), turns });
  show('How it works', el('ol', { className: 'steps' }, ...[
    [wave(), 'Ask, then record', 'Or upload a recording you already have.'],
    [drawn(SIZES.slice(1).map(() => part)), 'Saurara writes a first draft', 'Keep it open while it works.'],
    [drawn(SIZES.map(() => ({ ...part, checkedAt: 'x' }))), 'Listen, fix, tick', 'Then download the text.'],
  ].map(([picture, name, text]) => el('li', {}, picture, el('h2', {}, name), el('p', {}, text)))),
  el('h2', {}, 'Good to know'),
  el('ul', { className: 'facts' }, ...[
    'Expect mistakes. In our test, about one Hausa word in three was wrong.',
    'Sound and text are kept only on this device. Download the text to have a copy.',
    'If you leave while recording, it stops and saves.',
    'What Saurara first wrote is always kept. After you change a part, tap Original to see it.',
  ].map((text) => el('li', {}, text))));
}

// Shows that the microphone hears something, and says so when it hears nothing at all for 5 seconds.
function meter(stream) {
  const ctx = new AudioContext(), ear = ctx.createAnalyser(), wave = new Float32Array(ear.fftSize = 8192);
  ctx.createMediaStreamSource(stream).connect(ear);
  const bars = Array.from({ length: 36 }, () => el('i'));
  const warning = el('p', { className: 'error', attrs: { role: 'alert' } });
  let silent = 0;
  const timer = setInterval(() => {
    ear.getFloatTimeDomainData(wave);
    const loud = Math.sqrt(wave.reduce((sum, v) => sum + v * v, 0) / wave.length);
    bars.forEach((b, i) => { b.style.height = bars[i + 1]?.style.height
      ?? `${Math.max(6, Math.min(100, 2 * (20 * Math.log10(loud + 1e-9) + 55)))}%`; });
    silent = loud < .001 && ctx.state === 'running' ? silent + 1 : 0;
    const text = silent < 25 ? '' : 'No sound. Check the microphone.';
    if (warning.textContent !== text) warning.textContent = text;
  }, 200);
  return { bars: el('div', { className: 'sound', attrs: { 'aria-hidden': 'true' } }, ...bars), warning,
    stop: () => { clearInterval(timer); ctx.close(); } };
}

// ---------- new recording: choose the language, read the words aloud, one tap to agree and start
const CONSENT = {
  ha: 'Za a mayar da wannan hira zuwa rubutu. Sautin zai tsaya a wannan na’ura. Za a aika da rubutun, '
    + 'ba sautin ba, zuwa sabobin DeepSeek domin gyara da fassara. Kuna iya cewa a’a. Kun yarda?',
  en: 'This conversation will be turned into text. The sound stays on this device. The text, not the sound, '
    + 'will be sent to DeepSeek’s servers to be corrected and translated. You can say no. Do you agree?',
};
function fresh(uploading) {
  const error = el('p', { className: 'error', attrs: { role: 'alert' } });
  const langs = ['ha', 'en'].map((v) => el('input', { type: 'radio', name: 'lang', value: v, on: { change: update } }));
  const words = el('p', { className: 'consent' });
  const record = el('button', { type: 'button', className: 'main', on: { click: start } }, icon('mic'), 'Everyone agreed, record');
  const file = el('input', { type: 'file', id: 'file', accept: 'audio/*,video/mp4,.m4a,.amr,.ogg', on: { change: () => {
    if (!file.files[0]) return;
    agreedAt = new Date().toISOString();
    use(file.files[0], file.files[0].name.replace(/\.[^.]+$/, ''));
  } } });
  const choose = el('label', { className: 'button main', htmlFor: 'file' }, icon('upload'), 'Everyone agreed, choose file');
  const ask = el('section', { hidden: true }, el('div', { className: 'row' }, el('h2', {}, 'Read this aloud'),
    el('span', { className: 'chip' }, 'Draft wording')), words, ...(uploading ? [file, choose] : [record]));
  let recorder, stream, timer, level, agreedAt, closed = false;

  const language = () => langs.find((r) => r.checked)?.value;
  function update() {
    words.textContent = CONSENT[language()];
    words.lang = language();
    ask.hidden = false;
  }

  async function start() {
    agreedAt = new Date().toISOString();
    error.textContent = '';
    record.disabled = true;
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
      clearInterval(timer);
      level?.stop();
      stream.getTracks().forEach((t) => t.stop());
      const now = new Date();
      use(new Blob(parts, { type: recorder.mimeType }), `Recording ${now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}, `
        + now.toLocaleTimeString('en-GB', { timeStyle: 'short' }));
    };
    const t0 = Date.now();
    const time = el('p', { className: 'clock' }, '0:00');
    timer = setInterval(() => { time.textContent = clock((Date.now() - t0) / 1000); }, 500);
    recorder.start(1000);
    try { level = meter(stream); } catch { /* the recording matters more than the picture of it */ }
    stage('Recording', time, level?.bars, level?.warning,
      el('button', { type: 'button', className: 'round', on: { click: () => recorder.stop() } }, icon('stop'), 'Stop'),
      el('p', {}, 'Keep this page open'));
  }

  async function use(blob, name) {
    const lang = language();
    if (!closed) stage('Preparing', el('div', { className: 'picture busy' }, wave()));
    try {
      const pcm = await decodeTo16k(blob);
      if (pcm.length < RATE / 2) throw new Error('too short');
      const item = {
        id: crypto.randomUUID(), title: name, language: lang, createdAt: new Date().toISOString(),
        seconds: pcm.length / RATE, consent: { given: true, at: agreedAt, wording: CONSENT_VERSION },
        pieces: split(pcm), turns: [], modelId: null, finalText: '',
      };
      await store.create(item, toWav(pcm));
      transcribe(item.id);
      if (!closed) location.hash = `#/r/${item.id}`;
    } catch (e) {
      if (closed) { cleanup(); cleanup = () => {}; screen++; }   // the user has moved on, but must still be told
      show('That did not work', el('p', {}, e?.name === 'QuotaExceededError'
        ? 'This device is full, so the recording was not saved.' : 'The sound is too short, damaged, or not a sound file.'),
      el('button', { type: 'button', className: 'main', on: { click: route } }, 'Try again'));
    }
  }

  cleanup = () => {
    closed = true;
    clearInterval(timer);
    if (recorder?.state === 'recording') recorder.stop();
    stream?.getTracks().forEach((t) => t.stop());
  };
  show('Ask first', error, el('fieldset', {}, el('legend', {}, 'Language spoken'),
    el('div', { className: 'choices' }, ...langs.map((r) => el('label', { className: 'choice' }, r, LANG[r.value])))), ask);
}

// ---------- transcribing: saved after every piece, so a closed page can continue
async function transcribe(id) {
  if (running.has(id)) return;
  const mark = (text) => { running.set(id, text); dispatchEvent(new CustomEvent('progress', { detail: { id } })); };
  mark('Starting');
  let error = '';
  try {
    const pcm = await pcmFromWav(await store.getAudio(id));
    for (;;) {
      const item = await store.get(id);
      if (!item || finished(item)) break;
      const n = item.turns.length, [from, to] = item.pieces[n];
      mark(`Writing part ${n + 1} of ${item.pieces.length}`);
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
  running.delete(id);
  dispatchEvent(new CustomEvent('progress', { detail: { id, error, done: true } }));
}

// ---------- one recording
async function recording(me, id, error = '') {
  const item = await store.get(id);
  if (me !== screen) return;
  if (!item) return show('Recording not found', el('a', { className: 'button', href: '#/' }, 'See all recordings'));
  if (!finished(item)) return unfinished(me, item, error);

  const wav = await store.getAudio(id);
  if (me !== screen) return;
  const url = URL.createObjectURL(wav);
  const hausa = item.language === 'ha';
  const count = el('span', { className: 'count' }), saved = el('span', { className: 'quiet' });
  const next = el('button', { type: 'button', on: { click: go } });
  let savedTimer;
  let bands = strip(item), at = -1;   // at: the part last worked on
  const left = () => item.turns.map((t, i) => (t.checkedAt ? -1 : i)).filter((i) => i >= 0);
  function recount() {
    count.textContent = checked(item);
    const more = left().length > 0;
    next.replaceChildren(icon(more ? 'next' : 'download'), more ? 'Next' : 'Download', unseen(more ? ' unchecked part' : ' text'));
    next.className = more ? '' : 'main';
    next.disabled = !more && download.disabled;
    const now = strip(item);
    bands.replaceWith(now);
    bands = now;
  }
  function go() {
    const n = left().find((i) => i > at) ?? left()[0];
    if (n == null) return saveTxt(item);
    const target = view.querySelectorAll('.part h2')[n];
    at = n;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'start' });
  }
  const download = el('button', { type: 'button', className: 'main', on: { click: () => saveTxt(item) } }, icon('download'), 'Download text');
  const ready = () => { download.disabled = ![...item.turns.map(words), item.finalText].some((t) => t.trim());
    next.disabled = !left().length && download.disabled; };

  async function keep(note, before = '') {
    ready();
    clearTimeout(savedTimer);
    try {
      await store.save(item);
      note.textContent = before;
      saved.textContent = 'Saved';
      savedTimer = setTimeout(() => { saved.textContent = ''; }, 1500);
    } catch {
      saved.textContent = '';
      note.textContent = 'Not saved. Download your text now.';
      say(note.textContent);
    }
  }

  // One sound at a time: a part stops the whole recording and any other part, and the other way round.
  const whole = el('audio', { src: url, on: { play: () => { stop(); follow(); }, pause: follow, timeupdate: follow, ended: follow } });
  const all = el('button', { type: 'button', className: 'play', on: { click: () => (whole.paused ? whole.play() : whole.pause()) } },
    icon('play'), icon('pause'), unseen('Play recording'));
  const head = el('b', { hidden: true });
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
    view.querySelectorAll('.part').forEach((p, i) => p.classList.toggle('now', on && t >= item.turns[i].start && t < item.turns[i].end));
  }
  const player = new Audio();
  let playing = null, clipUrl = '';
  player.onended = stop;
  function stop() {
    player.pause();
    URL.revokeObjectURL(clipUrl);
    if (playing) { playing.textContent = 'Play'; playing.parentNode.classList.remove('on'); }
    playing = null;
  }
  function play(t, name, note) {
    const same = playing === name;
    stop();
    if (same) return;
    whole.pause();
    playing = name;
    name.textContent = 'Stop';
    name.parentNode.classList.add('on');
    player.src = clipUrl = URL.createObjectURL(clip(wav, t.start, t.end));
    player.play().catch((e) => {
      if (playing !== name || e.name === 'AbortError') return;
      stop();
      note.textContent = 'This part could not be played.';
      say(note.textContent);
    });
  }
  cleanup = () => { stop(); whole.pause(); clearTimeout(savedTimer); URL.revokeObjectURL(url); };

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
    function edit() {
      t.corrected = box.value;
      compare();
      if (t.checkedAt) {
        delete t.checkedAt;
        tick.checked = flag.hidden = false;
        removed = 'Changed, so tick it again.';
        say(removed);
      }
      keep(note, removed);
      recount();
    }
    function mark() {
      removed = '';
      if (tick.checked) { t.corrected = box.value; t.checkedAt = new Date().toISOString(); } else delete t.checkedAt;
      flag.hidden = tick.checked;
      keep(note);
      recount();
      say(checked(item));
    }
    compare();
    return el('section', { className: 'part', on: { focusin: () => { at = i; } } },
      el('div', { className: 'row' },
        el('button', { type: 'button', className: 'play', on: { click: () => play(t, name, note) } }, icon('play'), icon('stop'), name, unseen(which)),
        el('h2', { tabIndex: -1 }, unseen(`Part ${i + 1} `), el('span', { className: 'time' }, `${clock(t.start)} to ${clock(t.end)}`)),
        sparse(t) ? flag : null),
      box, first, note,
      el('div', { className: 'row' }, peek, el('label', { className: 'check' }, tick, el('span', {}, 'Checked', unseen(which)))));
  }

  function english() {
    const note = el('p', { className: 'note' });
    const box = el('textarea', { id: 'final', value: item.finalText, spellcheck: true, lang: 'en',
      attrs: { 'aria-label': 'English copy', 'aria-describedby': 'final-draft' },
      on: { input: () => { item.finalText = box.value; keep(note); } } });
    return el('details', { className: 'extra', open: !!item.finalText.trim() }, el('summary', {}, 'English copy'),
      el('p', { className: 'quiet', id: 'final-draft' }, 'Draft – check against the Hausa'), box, note);
  }

  // The name is asked for here, when there is something to name, and not before recording.
  function naming() {
    const input = el('input', { type: 'text', id: 'title', maxLength: 120, autocomplete: 'off' });
    const problem = el('p', { className: 'note' });
    const form = el('form', { hidden: true, on: { submit: async (e) => {
      e.preventDefault();
      const old = item.title;
      item.title = input.value.trim() || old;
      try { await store.save(item); } catch { item.title = old; problem.textContent = 'Not saved.'; return say('Not saved.'); }
      view.querySelector('h1').textContent = item.title;
      document.title = `${item.title} – Saurara`;
      form.hidden = true; line.hidden = false;
      open.focus();
    } } }, el('label', { className: 'field', htmlFor: 'title' }, 'Place or group, not a person'),
    el('div', { className: 'row' }, input, el('button', { type: 'submit' }, 'Save')), problem);
    const open = el('button', { type: 'button', className: 'plain', on: { click: () => {
      input.value = item.title; line.hidden = true; form.hidden = false; input.focus(); input.select();
    } } }, 'Rename');
    const line = el('div', { className: 'row' }, el('p', { className: 'quiet' }, `${LANG[item.language]}, ${length(item.seconds)}`), open);
    return el('div', { className: 'naming' }, line, form);
  }

  ready();
  recount();
  show(item.title, naming(),
    el('div', { className: 'follow' }, all, el('div', { className: 'middle' }, el('div', { className: 'row' }, count, saved), seek), next, whole),
    el('p', { className: 'hint' }, item.turns.some((t) => t.text) ? 'First draft. Listen, fix, tick.' : 'No words were heard.'),
    ...item.turns.map(part),
    hausa ? english() : item.finalText.trim() ? el('section', { className: 'extra' }, el('h2', {}, 'Earlier final text'),
      el('p', { className: 'original', lang: 'en' }, item.finalText)) : null,
    download, remover(item));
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
    box.replaceChildren(el('p', {}, 'Delete the sound and text for good?'),
      el('button', { type: 'button', className: 'stop', on: { click: async () => {
        await store.remove(item.id); say('Deleted'); location.hash = '#/';
      } } }, 'Delete'), no);
    no.focus();
  };
  const idle = () => box.replaceChildren(
    el('button', { type: 'button', className: 'danger', on: { click: ask } }, 'Delete'));
  idle();
  return box;
}

function saveTxt(item) {
  const typed = item.finalText.trim(), hausa = item.language === 'ha';
  const text = [item.title, `Recorded in ${LANG[item.language]}, added ${when(item.createdAt)}`,
    `${ticked(item)} of ${item.turns.length} ${item.turns.length === 1 ? 'part' : 'parts'} checked against the sound`, '', `${LANG[item.language].toUpperCase()} TEXT`, '',
    ...item.turns.flatMap((t) => [`${clock(t.start)} to ${clock(t.end)}${t.checkedAt ? '' : ' [not checked]'}`,
      words(t).trim() || (t.checkedAt ? '(no speech in this part)' : '(no words)'), '']),
    ...(typed ? [hausa ? 'ENGLISH COPY (draft, check against the Hausa)' : 'FINAL TEXT SAVED EARLIER', '', typed, ''] : []),
    '---',
    `First written by a speech model (${item.modelId}), then open to correction by the user. The model gives no confidence scores.`,
    'Nobody has confirmed the parts marked [not checked]. They may still contain the model\'s mistakes.',
    ...(typed ? [hausa ? 'The English copy was entered by the user.'
      : 'The final text saved earlier was entered by the user, who may have started from the model\'s text.'] : []),
    'No AI helper was used.', ''].join('\n').replace(/\r?\n/g, '\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff', text], { type: 'text/plain;charset=utf-8' }));
  const name = item.title.replace(/[\\/:*?"<>|\x00-\x1f]+/g, ' ').trim().slice(0, 80) || 'transcript';
  el('a', { href: url, download: `${name}.txt` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  say('Downloaded');
}

// ---------- routing
function route() {
  cleanup(); cleanup = () => {};
  const me = ++screen;
  const id = location.hash.match(/^#\/r\/(.+)$/)?.[1];
  const page = id ? recording(me, id) : location.hash === '#/new' ? fresh() : location.hash === '#/upload' ? fresh(true)
    : location.hash === '#/help' ? help() : home(me);
  Promise.resolve(page).catch(() => {
    if (me === screen) show('That did not work', el('p', {}, 'Your recordings could not be opened.'));
  });
}
addEventListener('hashchange', route);
route();
