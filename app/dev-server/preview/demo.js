// Plays the real app by itself for the demo film (record-demo.mjs films it). Everything on the phone is the app at work:
// the speech model writes the draft, and the English is what DeepSeek answered on 22 Dec 2026, looked up by the helper in sample mode.
// demo-phone.js plays the phone's part (microphone, access code), so this only runs when record-demo.mjs has put it in.
// marks: times the film maker needs, for the sound and for shortening the waits.
const $ = (q) => document.querySelector(q), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const marks = window.marks = [], mark = (kind, more = {}) => marks.push({ kind, at: Date.now() / 1000, ...more });
const app = $('#app'), hold = $('.hold'), finger = $('.finger'), doc = () => app.contentDocument;
const find = (q, text) => [...doc().querySelectorAll(q)].find((n) => !text || n.textContent.includes(text));
async function until(test, limit = 240000) {
  for (const end = Date.now() + limit; Date.now() < end; await wait(60)) { const got = test(); if (got) return got; }
  throw new Error(`Waited too long for ${test}`);
}
async function tell(big, small = '', step = 0) {
  $('.words').classList.add('off'); await wait(300);
  $('.step').textContent = step ? `Step ${step} of 7` : ''; $('.big').textContent = big; $('.small').textContent = small;
  $('.words').classList.remove('off'); await wait(300);
}
let scale = 1.12, dy = 0;
function look(to = 1.12, y = 0) { scale = to; dy = y; hold.style.transform = `translateY(${y}px) scale(${to})`; return wait(900); }   // y moves the phone up or down
hold.style.transform = 'scale(1.12)';
// Where something inside the phone is on the stage
function spot(n) { const b = n.getBoundingClientRect(), f = app.getBoundingClientRect(); return [f.left + (b.left + b.width / 2) * scale, f.top + (b.top + b.height / 2) * scale]; }
async function tap(n, act = () => n.click()) {
  const [x, y] = spot(n); finger.style.translate = `${x}px ${y}px`; finger.classList.add('on'); await wait(850);
  finger.classList.add('down'); await wait(160); act(); finger.classList.remove('down'); await wait(350); finger.classList.remove('on');
}
async function glide(n, gap = 130, ms = 1000) {   // scrolls the app so that n stands under its bar
  const w = app.contentWindow, from = w.scrollY, to = Math.max(0, from + n.getBoundingClientRect().top - gap), t0 = performance.now();
  for (let k = 0; k < 1;) { k = Math.min(1, (performance.now() - t0) / ms); w.scrollTo(0, from + (to - from) * (k < .5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2)); await new Promise(requestAnimationFrame); }
}
// Types only the words that differ, as a person would.
async function correct(box, right, pace) {
  const a = box.value.split(' '), b = right.split(' '), n = a.length, m = b.length;
  const L = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const set = (v, at) => { box.value = v; box.setSelectionRange(at, at); box.dispatchEvent(new Event('input', { bubbles: true })); };
  box.focus({ preventScroll: true });
  for (let i = 0, j = 0, done = []; i < n || j < m;) {
    if (i < n && j < m && a[i] === b[j]) { done.push(b[j]); i++; j++; continue; }
    const from = i, start = j;
    while ((i < n || j < m) && !(i < n && j < m && a[i] === b[j])) { if (j >= m || (i < n && L[i + 1][j] >= L[i][j + 1])) i++; else j++; }
    const before = done.length ? `${done.join(' ')} ` : '', old = a.slice(from, i).join(' '), rest = a.slice(i).join(' '), now = b.slice(start, j).join(' ');
    box.setSelectionRange(before.length, before.length + old.length); await wait(pace * 7);
    for (let k = 1; k <= now.length; k++) { set(`${before}${now.slice(0, k)}${rest && ' '}${rest}`, before.length + k); await wait(pace); }
    if (!now) set(before + rest, before.length);
    done.push(...b.slice(start, j)); await wait(pace * 3);
  }
}
const RIGHT = ['Bayan gina madatsan ruwan a 1963, ambaliyar ruwa da ke zuwa akai-akai kuma yada kasa zuwa kogi ya tsaya.',
  'Babu wani ma\'anar duniya wanda kayan masana\'antu sune kayan tarihi. Wasu hukumomin haraji sun ayyana kayan da suka girmi shekaru 100 a matsayin kayan tarihi.'];

const quiet = () => mark('quiet');
async function play() {
  const card = $('.card'), paper = $('.paper'), drawer = $('.drawer'), store = await import('/js/store.js');
  const say = (h, p, c = '') => { card.querySelector('h1').textContent = h; card.querySelector('p').textContent = p; card.querySelector('.credit').textContent = c; };
  const plain = () => { doc().documentElement.style.scrollbarWidth = 'none';   // no keyboard ring: a real finger does not cause one, scripted taps do
    const s = new app.contentWindow.CSSStyleSheet(); s.replaceSync(':focus-visible:not(input, textarea) { outline: 0 !important; }'); doc().adoptedStyleSheets = [s]; };   // the app's own rules refuse a <style>
  say('Saurara', 'From a Hausa conversation to an English text file, in seven steps.');
  await until(() => doc()?.querySelector('.dock')); if (!app.contentWindow.film) throw new Error('demo-phone.js is missing: run record-demo.mjs');
  setInterval(() => { const d = doc(), p = d?.body; if (!p) return; const intro = d.getElementById('intro'), dark = intro ? Number(app.contentWindow.getComputedStyle(intro.querySelector('.name')).opacity) > .5 : p.className === 'dark';
    $('.gesture').className = `gesture${dark ? ' dark' : intro || p.querySelector('.follow') ? ' white' : ''}`; }, 30);
  await wait(300); mark('start'); await wait(2600);

  // The opening, held still until the title card is away.
  const old = doc(); app.contentWindow.location.reload();
  await until(() => doc() !== old && doc()?.querySelector('.dock') && doc().getElementById('intro')); plain();
  const moves = doc().getAnimations(); moves.forEach((m) => { m.pause(); m.currentTime = 0; });
  card.classList.add('off'); await wait(600); moves.forEach((m) => m.play()); await tell('Open Saurara', 'Made by JJMB Data Science Hub, Bauchi, Nigeria.');
  await until(() => !doc().getElementById('intro')); await wait(500);

  await tell('Tap Record', 'Already have a recording? Tap Upload voice instead.', 1); await wait(1700);
  await tap(find('.dock a', 'Record')); await until(() => find('.go', 'Hausa'));
  await tell('Ask permission', 'Choose the language, then hand over the phone. The person reads the rules and taps to agree.', 2);
  await tap(find('.go', 'Hausa')); await wait(3900);
  await Promise.all([glide(find('.yes'), 420), tell('A second question, only if they want to', 'May we keep the voice and the corrected text, to teach Saurara? They can say no to this and still go on.', 2)]);
  await wait(2600); await tap(find('.yes input')); await wait(900);

  await tell('Record the conversation', 'The bars move when the phone hears you. Built to go on with the screen off.', 3); await wait(500);
  await tap(find('button', 'Na yarda')); await until(() => find('.round.main')); mark('sound', { from: 0 }); await wait(6200);
  await tap(find('.round.hold'), () => { find('.round.hold').click(); quiet(); }); await until(() => find('h1', 'Paused'));
  await tell('Need a break? Tap Pause', 'The microphone is off until you tap Continue. It stays one recording.', 3); await wait(2100);
  const so = (await app.contentWindow.Capacitor.nativePromise('SherpaTranscribe', 'recordingState', {})).seconds;
  await tap(find('.round.hold'), () => { find('.round.hold').click(); mark('sound', { from: so }); });
  await tell('Carry on talking', 'This recording is shortened here.', 3); await wait(1900);
  quiet(); mark('fast'); await until(() => find('.clock').textContent === '0:52'); mark('slow', { into: 2.2 });
  await tell('Tap Stop when you finish', 'The recording is saved on the phone.', 3); await wait(500); await tap(find('.round.main'));
  await until(() => /^#\/r\//.test(app.contentWindow.location.hash)); const id = app.contentWindow.location.hash.slice(4);
  await tell('Wait for the Hausa draft', 'The phone writes down what it heard. No internet needed. The wait is shortened here.', 4); await wait(1500);
  mark('fast'); await until(() => find('.part')); mark('slow', { into: 2.5 }); await wait(700);

  const parts = () => [...doc().querySelectorAll('.part')], turns = (await store.get(id)).turns, player = () => app.contentWindow.film.player;
  const press = (n, name) => [...parts()[n].querySelectorAll('.tools button')].find((b) => b.textContent.includes(name));
  window.drafts = turns.map((t) => t.text);
  await tell('Listen and correct', 'This is your main job. In our test, about one Hausa word in three was wrong.', 5);
  await look(1.5, 230); await wait(900); await tap(parts()[0].querySelector('.line')); await wait(500);
  const start = (n, rate = 1) => tap(press(n, 'Play'), () => { press(n, 'Play').click(); mark('sound', { from: turns[n].start + player().currentTime, rate }); });
  await start(0); await wait(4200); await tap(press(0, 'Pause'), () => { press(0, 'Pause').click(); quiet(); });
  await correct(parts()[0].querySelector('textarea'), RIGHT[0], 62); await wait(500);
  await tell('Hard to hear? Slow it down', 'Go back 5 seconds, or play it slower.', 5);
  await tap(press(0, 'Normal speed')); await wait(500); await tap(press(0, 'Back 5 s')); await wait(300);
  await start(0, .75); await wait(3700); await tap(press(0, 'Pause'), () => { press(0, 'Pause').click(); quiet(); });
  await tell('Tick Checked when a part is right', 'The first draft is always kept.', 5); await tap(parts()[0].querySelector('.check input')); await wait(1100);
  await tap(parts()[1].querySelector('.line')); await wait(400);
  await start(1, .75); await wait(800);
  await correct(parts()[1].querySelector('textarea'), RIGHT[1], 36); await wait(400);
  quiet(); await tap(parts()[1].querySelector('.check input')); await wait(700); await look();

  await tap(await until(() => find('.follow button', 'English'))); await until(() => find('.follow .main', 'Make English copy'));
  await tell('Make the English', 'This needs internet. Only the text is sent.', 6); await wait(1900);
  await tap(find('.follow .main')); const code = await until(() => { const c = find('#code'); return c?.offsetParent && c; });
  await tell('The first time, enter your access code', 'We give one to each organisation. This one is made up.', 6); await look(1.5, 230);
  for (const c of 'DEMO-CODE-2026') { code.value += c; await wait(90); } await wait(600);
  await tap(find('.naming:not([hidden]) button', 'Continue')); await until(() => find('.read')); await until(() => find('.count', 'Ready'));
  await tell('Read the English', 'Yellow words are guesses, so check those first. Tap any sentence to change it.', 6); await wait(5600); await look();

  await tell('Finish', 'Download the corrected text.', 7); await wait(500);
  await tap(find('.follow button', 'Finish')); await tap(await until(() => find('button', 'Download corrected'))); const file = await until(() => app.contentWindow.film.file); await wait(400);
  paper.querySelector('.name').textContent = file.name; paper.querySelector('pre').textContent = file.text.replace(/^\ufeff/, '').replaceAll('\r\n', '\n');
  paper.hidden = false; hold.style.opacity = 0; await tell('This is what you get', 'One text file with the English, the Hausa, the times, and what was checked. It opens on any phone or computer.', 7); await wait(5800);
  paper.hidden = true; hold.style.opacity = 1;
  await tell('Or send it', 'By WhatsApp, email or another app on the phone. Only the text goes this way.', 7); await wait(500);
  await tap(find('button', 'Send corrected')); await until(() => app.contentWindow.film.sent); drawer.hidden = false; await wait(2300); drawer.hidden = true;
  await Promise.all([glide(find('button', 'Save the sound'), 330), tell('Keep a copy of the sound', 'You choose where. The rules told people that staff may do this.', 7)]); await wait(400);
  await tap(find('button', 'Save the sound')); await wait(1500);

  await tell('Help Saurara learn', 'Only checked parts, and only after the second yes. The upload is acted in this film: nothing was sent.'); await wait(900);
  await tap(find('a.button', 'Upload voice and corrected')); await until(() => find('.dock button', 'Send 2 parts')); await wait(2100);
  await tap(find('.dock button', 'Send 2 parts')); await until(() => find('h1', 'Shared for training')); await wait(1900);

  // Two more public recordings, so that there is something to look through.
  for (const x of await (await fetch('/samples/samples.json')).json()) await store.create({ ...x, title: x.language === 'ha' ? 'Travel and history' : 'Science talk', createdAt: new Date(Date.now() - 864e5 * (x.language === 'ha' ? 1 : 3)).toISOString() }, await (await fetch(`/samples/${x.id}.wav`)).blob());
  app.contentWindow.location.hash = '#/'; const box = await until(() => { const b = find('input[type=search]'); return b?.offsetParent && b; });
  await tell('Find it again', 'Search the names, the words and the English. Type plain letters: karama finds ƙarama.'); await tap(box, () => box.focus());
  for (const c of 'karama') { box.value += c; box.dispatchEvent(new Event('input', { bubbles: true })); await wait(170); } await wait(2300);
  box.blur(); await tap(find('.list a')); await until(() => find('.tools:not([hidden])')); await wait(2000);

  card.querySelector('.ear').style.display = 'none'; card.querySelector('img').hidden = false;
  say('Saurara', 'From Hausa conversation to English text, checked by your own people.',
    'Version 1.3, filmed on a computer with a drawn phone, 31 December 2026. The first test of 1.3 on a real phone is next. Waiting times are shortened. The recording plays two FLEURS clips of people reading aloud, by Google, CC BY 4.0. The English was made earlier by DeepSeek and is replayed here. Sending, saving the sound and uploading are acted.');
  card.classList.remove('off'); await wait(7000); mark('end');
  for (const x of await store.list()) await store.remove(x.id);
}
play().catch((e) => { window.failed = String(e.stack || e); });
