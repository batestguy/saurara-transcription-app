// Draws a phone around the app. The app inside is the real one and shares this browser's storage.
import * as store from '/js/store.js';

const $ = (q) => document.querySelector(q);
const phone = $('.phone'), space = $('.space'), app = $('#app'), said = $('#said');

function fit() {
  const scale = Math.min(1, (innerHeight - 32) / phone.offsetHeight, (innerWidth - 32) / phone.offsetWidth);
  phone.style.transform = `scale(${scale})`;
  space.style.width = `${phone.offsetWidth * scale}px`;
  space.style.height = `${phone.offsetHeight * scale}px`;
}
addEventListener('resize', fit);
fit();

const tick = () => { $('#time').textContent = new Date().toLocaleTimeString('en-GB', { timeStyle: 'short' }); };
setInterval(tick, 5000);
tick();

// The strip under the app takes the colour of whatever stands above it.
function ground() {
  const page = app.contentDocument.body;
  app.contentDocument.documentElement.style.scrollbarWidth = 'none';   // phones draw no scroll bar
  const now = () => { $('.gesture').className = `gesture${page.className === 'dark' ? ' dark' : page.querySelector('.follow') ? ' white' : ''}`; };
  new MutationObserver(now).observe(page, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  now();
}
app.addEventListener('load', ground);
if (app.contentDocument?.readyState === 'complete' && app.contentDocument.body.firstChild) ground();

$('#small').onclick = (e) => {
  e.target.setAttribute('aria-pressed', String(phone.classList.toggle('small')));
  fit();
};

$('#samples').onclick = async () => {
  try {
    const have = await store.list();
    for (const item of await (await fetch('/samples/samples.json')).json()) {
      if (have.some((i) => i.id === item.id)) await store.remove(item.id);   // back to how it was made
      await store.create({ ...item, createdAt: new Date().toISOString() }, await (await fetch(`/samples/${item.id}.wav`)).blob());
    }
    app.contentWindow.location.hash = '#/';
    app.contentWindow.dispatchEvent(new CustomEvent('progress', { detail: {} }));
    said.textContent = 'Added. Public read-aloud clips, with the real speech model and DeepSeek results of 22 December.';
  } catch {
    said.textContent = 'The samples are not on this computer. Run make_samples.py first.';
  }
};
