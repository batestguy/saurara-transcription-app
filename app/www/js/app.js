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
const say = (text) => { live.textContent = text; };
const unseen = (text) => el('span', { className: 'sr-only' }, text);
// The speech model sometimes returns almost nothing for a part that has speech in it. Normal parts gave
// 6-15 letters a second in the 22 Dec 2026 trial, the failed one under 1; below 3 the user is told to listen.
const sparse = (t) => t.text.replace(/\s/g, '').length < 3 * (t.end - t.start);
const finished = (item) => item.turns.length === item.pieces.length;
// turn.text is the locked original. turn.corrected is the user's version, and turn.checkedAt is set only while
// that version stands ticked as checked against the sound. Recordings saved before 29 Dec 2026 have neither.
const words = (t) => t.corrected ?? t.text;
const checked = ({ turns }) => `${turns.filter((t) => t.checkedAt).length} of ${turns.length} `
  + `${turns.length === 1 ? 'part' : 'parts'} checked`;
const status = (item) => running.get(item.id) ?? (finished(item) ? checked(item) : 'Not finished');

function show(title, ...kids) {
  const h = el('h1', { tabIndex: -1 }, title);
  view.replaceChildren(h, ...kids.filter((k) => k != null));
  document.title = `${title} – Saurara`;
  scrollTo(0, 0);
  h.focus();
}

// ---------- home
async function home(me) {
  const items = await store.list();
  if (me !== screen) return;
  show('Your recordings',
    el('a', { className: 'button main', href: '#/new' }, 'New recording'),
    items.length
      ? el('ul', { className: 'list' }, ...items.map((i) => el('li', {},
        el('a', { href: `#/r/${i.id}` }, el('strong', {}, i.title),
          el('span', { className: 'quiet' },
            `${LANG[i.language]}, ${clock(i.seconds)}. ${status(i)}. ${when(i.createdAt)}`)))))
      : el('p', { className: 'quiet' }, 'Nothing here yet. Record a conversation or upload a file to start.'));
}

// ---------- new recording
function fresh() {
  const error = el('p', { className: 'error', attrs: { role: 'alert' } });
  const agree = el('input', { type: 'checkbox', on: { change: update } });
  const title = el('input', { type: 'text', id: 'title', maxLength: 120, autocomplete: 'off' });
  const langs = ['ha', 'en'].map((v) => el('input', { type: 'radio', name: 'lang', value: v, on: { change: update } }));
  const record = el('button', { type: 'button', className: 'main', on: { click: start } }, 'Record');
  const file = el('input', { type: 'file', id: 'file', accept: 'audio/*,video/mp4,.m4a,.amr,.ogg',
    on: { change: () => { if (file.files[0]) use(file.files[0], file.files[0].name.replace(/\.[^.]+$/, '')); } } });
  const upload = el('label', { className: 'button', htmlFor: 'file' }, 'Upload a file');
  const hint = el('p', { className: 'quiet', id: 'hint' });
  const source = el('section', {}, el('h2', {}, '3. Add the sound'), hint, record, file, upload);
  record.setAttribute('aria-describedby', 'hint');
  file.setAttribute('aria-describedby', 'hint');
  let recorder, stream, timer, closed = false;

  const language = () => langs.find((r) => r.checked)?.value;
  function update() {
    const ready = agree.checked && !!language();
    record.disabled = file.disabled = !ready;
    upload.style.opacity = ready ? 1 : .55;
    hint.textContent = ready ? 'Record now, or choose a recording you already have.'
      : 'First confirm permission and choose the language.';
  }

  async function start() {
    error.textContent = '';
    record.disabled = true;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      error.textContent = 'The microphone is not available. Allow it in the browser, or upload a file.';
      return update();
    }
    if (closed) return stream.getTracks().forEach((t) => t.stop());
    const parts = [];
    recorder = new MediaRecorder(stream);
    recorder.ondataavailable = (e) => parts.push(e.data);
    recorder.onstop = () => {
      clearInterval(timer);
      stream.getTracks().forEach((t) => t.stop());
      if (!closed) use(new Blob(parts, { type: recorder.mimeType }), `Recording ${when(new Date().toISOString())}`);
    };
    const t0 = Date.now();
    const time = el('p', { className: 'clock' }, '0:00');
    timer = setInterval(() => { time.textContent = clock((Date.now() - t0) / 1000); }, 500);
    recorder.start(1000);
    show('Recording', time, el('p', { className: 'quiet' }, 'Keep this page open until you finish.'),
      el('button', { type: 'button', className: 'stop', on: { click: () => recorder.stop() } }, 'Stop and transcribe'));
  }

  async function use(blob, name) {
    const lang = language(), typed = title.value.trim(), consentAt = new Date().toISOString();
    show('Preparing the sound', el('p', { className: 'quiet' }, 'This takes a moment for long recordings.'));
    try {
      const pcm = await decodeTo16k(blob);
      if (pcm.length < RATE / 2) throw new Error('too short');
      const item = {
        id: crypto.randomUUID(), title: typed || name, language: lang, createdAt: new Date().toISOString(),
        seconds: pcm.length / RATE, consent: { given: true, at: consentAt, wording: CONSENT_VERSION },
        pieces: split(pcm), turns: [], modelId: null, finalText: '',
      };
      await store.create(item, toWav(pcm));
      transcribe(item.id);
      if (!closed) location.hash = `#/r/${item.id}`;
    } catch (e) {
      if (closed) return;
      const full = e?.name === 'QuotaExceededError';
      show('That did not work', el('p', {}, full
        ? 'There is not enough space on this device to save the recording.'
        : 'The sound could not be read. It may be too short, damaged, or a type this browser cannot open.'),
      el('button', { type: 'button', className: 'main', on: { click: route } }, 'Try again'));
    }
  }

  cleanup = () => {
    closed = true;
    clearInterval(timer);
    if (recorder?.state === 'recording') recorder.stop();
    stream?.getTracks().forEach((t) => t.stop());
  };
  show('New recording', error,
    el('section', {}, el('h2', {}, '1. Ask permission'),
      el('div', { className: 'consent', lang: 'ha' }, el('p', {},
        'Za a mayar da wannan hira zuwa rubutu. Sautin zai tsaya a wannan na’ura. Za a aika da rubutun, '
        + 'ba sautin ba, zuwa sabobin DeepSeek domin gyara da fassara. Kuna iya cewa a’a. Kun yarda?')),
      el('div', { className: 'consent' }, el('p', {},
        'This conversation will be turned into text. The sound stays on this device. The text, not the sound, '
        + 'will be sent to DeepSeek’s servers to be corrected and translated. You can say no. Do you agree?')),
      el('p', { className: 'quiet' }, 'Draft wording, not yet approved. In this test version nothing is sent to DeepSeek.'),
      el('label', { className: 'check' }, agree, 'Everyone recorded has agreed')),
    el('fieldset', {}, el('legend', {}, '2. Language spoken'),
      el('div', { className: 'choices' }, ...langs.map((r) => el('label', { className: 'choice' }, r, LANG[r.value])))),
    el('section', {}, el('label', { className: 'field', htmlFor: 'title' }, 'Name (optional)'), title),
    source);
  update();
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
      mark(`Transcribing part ${n + 1} of ${item.pieces.length}`);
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
  if (!item) return show('Recording not found', el('a', { className: 'button', href: '#/' }, 'Your recordings'));
  if (!finished(item)) return unfinished(me, item, error);

  const wav = await store.getAudio(id);
  if (me !== screen) return;
  const url = URL.createObjectURL(wav);
  const hausa = item.language === 'ha';
  const count = el('p', { className: 'count' }, checked(item));
  const download = el('button', { type: 'button', className: 'main', on: { click: () => saveTxt(item) } }, 'Download .txt');
  const ready = () => { download.disabled = ![...item.turns.map(words), item.finalText].some((t) => t.trim()); };

  async function keep(note, before = '') {
    ready();
    try { await store.save(item); note.textContent = `${before}Saved on this device.`; }
    catch {
      note.textContent = 'Could not save. Download your text before leaving this page.';
      say(note.textContent);
    }
  }

  // One sound at a time: a part stops the whole recording and any other part, and the other way round.
  const whole = el('audio', { controls: true, src: url, on: { play: stop }, attrs: { 'aria-label': 'Play the recording' } });
  const player = new Audio();
  let playing = null, clipUrl = '';
  player.onended = stop;
  function stop() {
    player.pause();
    URL.revokeObjectURL(clipUrl);
    if (playing) playing.textContent = 'Play this part';
    playing = null;
  }
  function play(t, name, note) {
    const same = playing === name;
    stop();
    if (same) return;
    whole.pause();
    playing = name;
    name.textContent = 'Stop';
    player.src = clipUrl = URL.createObjectURL(clip(wav, t.start, t.end));
    player.play().catch((e) => {
      if (playing !== name || e.name === 'AbortError') return;
      stop();
      note.textContent = 'This part could not be played.';
      say(note.textContent);
    });
  }
  cleanup = () => { stop(); URL.revokeObjectURL(url); };

  function part(t, i) {
    const which = `, part ${i + 1}`;
    const note = el('p', { className: 'quiet' });
    const name = el('span', {}, 'Play this part');
    const flag = el('p', { className: 'flag', hidden: !!t.checkedAt }, 'Very few words for this length. Listen to this part again.');
    const box = el('textarea', { id: `part-${i + 1}`, value: words(t), lang: item.language, spellcheck: !hausa,
      on: { input: edit } });
    const tick = el('input', { type: 'checkbox', checked: !!t.checkedAt, on: { change: mark } });
    let removed = '';

    function edit() {
      t.corrected = box.value;
      if (t.checkedAt) {
        delete t.checkedAt;
        tick.checked = flag.hidden = false;
        count.textContent = checked(item);
        removed = 'You changed this part, so its tick was removed. Tick it again when it matches the sound. ';
        say(removed);
      }
      keep(note, removed);
    }
    function mark() {
      removed = '';
      if (tick.checked) { t.corrected = box.value; t.checkedAt = new Date().toISOString(); } else delete t.checkedAt;
      flag.hidden = tick.checked;
      count.textContent = checked(item);
      say(checked(item));
      keep(note);
    }
    return el('section', { className: 'part' },
      el('h3', {}, `Part ${i + 1} `, el('span', { className: 'time' }, `${clock(t.start)} to ${clock(t.end)}`)),
      el('button', { type: 'button', on: { click: () => play(t, name, note) } }, name, unseen(which)),
      sparse(t) ? flag : null,
      el('label', { className: 'field', htmlFor: box.id }, `${LANG[item.language]} text`, unseen(which)), box,
      el('details', {}, el('summary', {}, 'What the model heard', unseen(which)),
        el('p', { className: 'original', lang: t.text ? item.language : 'en' }, t.text || '(no words heard)')),
      el('label', { className: 'check' }, tick, el('span', {}, 'Checked against the sound', unseen(which))),
      note);
  }

  function english() {
    const note = el('p', { className: 'quiet' });
    const box = el('textarea', { id: 'final', value: item.finalText, spellcheck: true, lang: 'en',
      attrs: { 'aria-describedby': 'final-draft final-note' },
      on: { input: () => { item.finalText = box.value; keep(note); } } });
    return el('section', {}, el('h2', {}, el('label', { htmlFor: 'final' }, 'English copy (optional)')),
      el('p', { className: 'draft', id: 'final-draft' }, 'Draft – check against the Hausa'),
      el('p', { className: 'note', id: 'final-note' },
        'The helpers that translate are not connected yet. For now, type the English yourself.'),
      box, note);
  }

  ready();
  show(item.title,
    el('p', { className: 'quiet' }, `${LANG[item.language]}, ${clock(item.seconds)}. ${when(item.createdAt)}`),
    whole,
    el('section', {}, el('h2', {}, 'Correct the text'),
      el('p', {}, 'Play each part, correct the words, then tick it. The model does not say how sure it is, '
        + 'so check every part.'),
      item.turns.some((t) => t.text) ? null : el('p', { className: 'note' }, 'No words were heard in this recording.'),
      count, ...item.turns.map(part)),
    hausa ? english() : item.finalText.trim() ? el('section', {}, el('h2', {}, 'Final text saved earlier'),
      el('p', { className: 'quiet' }, 'Typed before parts could be corrected. It cannot be changed here, and it stays in the download.'),
      el('p', { className: 'original', lang: 'en' }, item.finalText)) : null,
    download, remover(item));
}

function unfinished(me, item, error) {
  const line = el('p', {});
  const bar = el('progress', { max: item.pieces.length, attrs: { 'aria-label': 'Transcribing' } });
  const again = el('button', { type: 'button', className: 'main', on: { click: () => transcribe(item.id) } }, 'Continue');
  const problem = el('p', { className: 'error', attrs: { role: 'alert' } }, error);
  const draw = (done) => {
    const text = running.get(item.id);
    line.textContent = text ?? `${done} of ${item.pieces.length} parts are finished and saved.`;
    bar.value = done;
    again.hidden = !!text; again.style.display = text ? 'none' : '';
    if (text) { problem.textContent = ''; say(text); }
  };
  const onProgress = async ({ detail }) => {
    if (detail.id !== item.id) return;
    const now = await store.get(item.id);
    if (me !== screen || !now) return;
    if (finished(now)) { say('Transcript ready'); return route(); }
    draw(now.turns.length);
    if (detail.error) problem.textContent = detail.error;
  };
  addEventListener('progress', onProgress);
  cleanup = () => removeEventListener('progress', onProgress);
  show(item.title, line, bar, problem, again, remover(item));
  draw(item.turns.length);
}

function remover(item) {
  const box = el('section', { className: 'remove' });
  const ask = () => {
    const no = el('button', { type: 'button', on: { click: () => { idle(); box.querySelector('button').focus(); } } }, 'Keep it');
    box.replaceChildren(el('p', {}, 'Delete the sound and the text from this device? This cannot be undone.'),
      el('button', { type: 'button', className: 'stop', on: { click: async () => {
        await store.remove(item.id); say('Deleted'); location.hash = '#/';
      } } }, 'Delete'), no);
    no.focus();
  };
  const idle = () => box.replaceChildren(
    el('button', { type: 'button', className: 'danger', on: { click: ask } }, 'Delete this recording'));
  idle();
  return box;
}

function saveTxt(item) {
  const typed = item.finalText.trim(), hausa = item.language === 'ha';
  const text = [item.title, `Recorded in ${LANG[item.language]}, added ${when(item.createdAt)}`,
    `${checked(item)} against the sound`, '', `${LANG[item.language].toUpperCase()} TEXT`, '',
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
  const page = id ? recording(me, id) : location.hash === '#/new' ? fresh() : home(me);
  Promise.resolve(page).catch(() => {
    if (me === screen) show('That did not work', el('p', {}, 'Saved recordings could not be opened in this browser.'));
  });
}
addEventListener('hashchange', route);
route();
