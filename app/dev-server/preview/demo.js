// Plays the real app by itself for the demo film (record-demo.mjs films it). Everything on the phone is the app at work:
// the speech model writes the draft, and the English is what DeepSeek answered on 22 Dec 2026, looked up by the helper in sample mode.
// marks: times the film maker needs, for the sound and for shortening the waits.
const $ = (q) => document.querySelector(q), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const marks = window.marks = [], mark = (kind, more = {}) => marks.push({ kind, at: Date.now() / 1000, ...more });
const app = $('#app'), hold = $('.hold'), finger = $('.finger'), doc = () => app.contentDocument;
const find = (q, text) => [...doc().querySelectorAll(q)].find((n) => !text || n.textContent.includes(text));
async function until(test, limit = 240000) {
  for (const end = Date.now() + limit; Date.now() < end; await wait(60)) { const got = test(); if (got) return got; }
  throw new Error(`Waited too long for ${test}`);
}
async function tell(big, small = '') {
  $('.words').classList.add('off'); await wait(300);
  $('.big').textContent = big; $('.small').textContent = small;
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

async function play() {
  const card = $('.card'), store = await import('/js/store.js');
  const say = (h, p, c = '') => { card.querySelector('h1').textContent = h; card.querySelector('p').textContent = p; card.querySelector('.credit').textContent = c; };
  say('Saurara', 'Hausa conversations, turned into English text you can use.');
  await until(() => doc()?.querySelector('.dock')); doc().documentElement.style.scrollbarWidth = 'none';
  setInterval(() => { const p = doc().body; $('.gesture').className = `gesture${p.className === 'dark' ? ' dark' : p.querySelector('.follow') ? ' white' : ''}`; }, 100);
  await wait(300); mark('start'); await wait(3800);
  await tell('Record a conversation, or upload one'); card.classList.add('off'); await wait(1500);

  await tap(find('.dock a', 'Upload')); await until(() => find('.choice', 'Hausa'));
  await tell('Everyone agrees first', 'Staff read the words aloud, in Hausa or English.');
  await tap(find('.choice', 'Hausa')); await wait(3200);
  const input = find('#file'), files = new app.contentWindow.DataTransfer();
  files.items.add(new app.contentWindow.File([await (await fetch('/samples/demo-ha.wav')).blob()], 'Water and history.wav', { type: 'audio/wav' }));
  await tap(find('label', 'choose file'), () => { input.files = files.files; input.dispatchEvent(new Event('change')); });
  await until(() => /^#\/r\//.test(app.contentWindow.location.hash)); const id = app.contentWindow.location.hash.slice(4);
  await tell('Saurara writes the first draft', 'The speech model runs on the device. No internet needed.'); await wait(1500);
  mark('fast'); await until(() => find('.part')); mark('slow', { into: 3 });
  await wait(700);

  const parts = () => [...doc().querySelectorAll('.part')], turns = (await store.get(id)).turns;
  window.drafts = turns.map((t) => t.text);
  await tell('Staff listen and correct', 'First drafts have mistakes. In our test, about one Hausa word in three was wrong.');
  await look(1.5, 230); await wait(1800);
  { const b = parts()[0].querySelector('.play'); await tap(b, () => { b.click(); mark('sound', { from: turns[0].start }); }); } await wait(4200);
  await correct(parts()[0].querySelector('textarea'), RIGHT[0], 85); await wait(1200);
  mark('quiet'); await tap(parts()[0].querySelector('.check input')); await wait(1200);
  await tell('Tick each part when it is right', 'The first draft is always kept.');
  { const b = parts()[1].querySelector('.play'); await tap(b, () => { b.click(); mark('sound', { from: turns[1].start }); }); } await wait(1200);
  await correct(parts()[1].querySelector('textarea'), RIGHT[1], 45); await wait(500);
  mark('quiet'); await tap(parts()[1].querySelector('.check input')); await wait(700); await look();

  await tap(await until(() => find('.follow button', 'English'))); await until(() => find('.follow .main', 'Make English copy'));
  await tell('Then it writes the English', 'Only the text is sent out. The sound stays on the device.');
  await tap(find('.follow .main')); await until(() => find('.read')); await until(() => find('.count', 'Ready')); await wait(600);
  await look(1.5, 230); await wait(1500);
  await tell('Guesses are marked in yellow', 'Staff read the English, and change it if they need to.'); await wait(5200); await look();
  await tell('Download the text', 'One file holds the Hausa, the English, and what was checked.');
  await tap(find('.follow button', 'Download')); await wait(2600);

  await tell('Everything you get', 'All of it is listed inside the app, in plain words.'); await tap(find('.back')); await until(() => find('.help')); await tap(find('.help'));
  await tap(await until(() => find('.tabs a', 'Features'))); await until(() => find('.gives'));
  await look(1.35, 140); await wait(3200);
  for (const [n, big, small] of [[1, 'A first draft you can fix', 'Hear any part again, type over mistakes, tick what is right.'], [3, 'English you can check', 'Hausa becomes English, with guesses marked.'], [4, 'One file to keep and share', 'Name it, download it, or delete it for good.']]) {
    await Promise.all([glide(doc().querySelectorAll('.gives')[n]), tell(big, small)]); await wait(3400); }
  await Promise.all([look(1.35, -140), glide(doc().querySelector('.gives + h2'), 170), tell('And what it cannot do yet', 'We say this in the app too.')]); await wait(3400);
  await look(1.35, 140); await tell('What is inside'); await tap(await until(() => find('.tabs a', 'Inside'))); await until(() => find('.place'));
  await look(1.5, 230); await tell('The phone does the listening', 'It records, writes the first draft and keeps the sound.'); await wait(4200);
  await Promise.all([glide(find('.between'), 300), tell('Only the text goes out', 'And only after everyone agrees.')]); await wait(3400);
  await Promise.all([glide(find('.away'), 130), tell('Four AI helpers make the English', 'One cleans up, one looks for mistakes, one translates, one checks.')]); await wait(5000);
  await Promise.all([look(1.5, -230), glide(find('.states'), 170), tell('Where we are now', 'The phone app is built and the English helper is online. The first test on a real phone is next.')]); await wait(4600);
  await look(); await tap(find('.tabs a', 'About')); await until(() => find('.maker')); await tell('Saurara means “listen”', 'Made by JJMB Data Science Hub, Bauchi, Nigeria.'); await wait(1400); await glide(find('.maker')); await wait(3000);
  card.querySelector('.ear').style.display = 'none'; card.querySelector('img').hidden = false;
  say('Saurara', 'From Hausa conversation to English text, checked by your own people.',
    'Test version, filmed on a computer on 29 December 2026. Waiting time is shortened. The English was made earlier by DeepSeek and is replayed here. Sound: two FLEURS clips of people reading aloud, by Google, CC BY 4.0.');
  card.classList.remove('off'); await wait(6500); mark('end');
  await store.remove(id);
}
play().catch((e) => { window.failed = String(e.stack || e); });
