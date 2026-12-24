// Presentation mode: a short talk, written in assets/deck/talk.html.
(() => {
const ROOT = new URL('..', document.currentScript.src).href;
const SALT = 'ca1adf9fded166996cf7c21eb0b1a59c';
const HASH = 'd83d750681c9323e1e5ae21363b632e71b8471066e4adf3dbc50db9285cee488';
const ITER = 600000;
const W = 1920, H = 1080;

const el = (tag, cls, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
};

/* ---------- lock ---------- */
async function check(pw) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
  const salt = Uint8Array.from(SALT.match(/../g), (h) => parseInt(h, 16));
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITER }, key, 256);
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('') === HASH;
}
// a remembered browser keeps the date it runs out and the hash it was for, never the password;
// a new password changes the hash, so every remembered browser has to ask again
const KEEP = 'pm-keep', DAYS = 30;
const kept = () => { try { const k = JSON.parse(localStorage.getItem(KEEP)); return !!k && k.hash === HASH && k.until > Date.now(); } catch { return false; } };
const keep = () => { try { localStorage.setItem(KEEP, JSON.stringify({ hash: HASH, until: Date.now() + DAYS * 864e5 })); } catch { /* storage is off */ } };
function ask() {
  if (kept()) return start();
  const d = el('dialog', 'pm-lock', '<form><h2>Presentation mode</h2><div class="pm-pass"><input type="password" autocomplete="off" aria-label="Password" placeholder="Password" required><button type="button" class="pm-eye" aria-label="Show password" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path class="pm-slash" d="M4 4l16 16"/></svg></button></div><p class="pm-err" aria-live="polite"></p><label class="pm-keep"><input type="checkbox">Remember this computer for ' + DAYS + ' days</label><div class="pm-lock-btns"><button type="button" class="pm-cancel">Cancel</button><button class="pm-go">Enter</button></div></form>');
  document.body.append(d);
  const input = d.querySelector('.pm-pass input'), box = d.querySelector('.pm-keep input'), eye = d.querySelector('.pm-eye'), err = d.querySelector('.pm-err'), go = d.querySelector('.pm-go');
  eye.onclick = () => {
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    eye.setAttribute('aria-pressed', String(show));
    eye.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    input.focus();
  };
  d.querySelector('.pm-cancel').onclick = () => d.close();
  d.addEventListener('close', () => d.remove());
  d.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    go.disabled = true;
    const ok = await check(input.value).catch(() => false);
    go.disabled = false;
    if (!ok) { err.textContent = 'Wrong password'; input.select(); return; }
    if (box.checked) keep();
    d.close();
    start();
  });
  d.showModal();
}

/* ---------- slides ---------- */
const mmss = (n) => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
async function talk() {
  const doc = new DOMParser().parseFromString(await (await fetch(ROOT + 'assets/deck/talk.html', { cache: 'no-cache' })).text(), 'text/html');
  return [...doc.querySelectorAll('.pm-slide')].map((s, k) => {
    s.querySelectorAll('[data-src]').forEach((m) => { m.dataset.src = ROOT + m.dataset.src; if (m.tagName === 'VIDEO') { m.muted = true; m.playsInline = true; } });
    const num = el('p', 'pm-count'); num.textContent = k + 1; s.append(num);
    return document.adoptNode(s);
  });
}
/* ---------- running the deck ---------- */
let deck = null;
async function start() {
  if (deck) return;
  const root = el('div', 'pm', '<div class="pm-stage"><p class="pm-loading">Loading</p></div>');
  document.body.append(root);
  document.documentElement.classList.add('pm-on');
  const stage = root.querySelector('.pm-stage');
  // every slide is one fixed 1920x1080 picture, scaled as a whole to fit the window
  const scale = () => {
    const k = Math.min(root.clientWidth / W, root.clientHeight / H) || 1;
    stage.style.transform = `translate(-50%, -50%) scale(${k})`;
    // the space left beside and above the slide, so the ribbon can reach the edges of the window
    stage.style.setProperty('--ex', Math.max(0, (root.clientWidth / k - W) / 2) + 'px');
    stage.style.setProperty('--ey', Math.max(0, (root.clientHeight / k - H) / 2) + 'px');
  };
  const sizes = new ResizeObserver(scale);
  sizes.observe(root);
  scale();
  let slides;
  try { slides = await talk(); } catch (e) { stage.querySelector('.pm-loading').textContent = 'Could not load the slides: ' + e.message; throw e; }
  const LAST = slides.length - 1;
  // the page behind the talk stops its own videos, so they do not slow down the ones on the slides
  const behind = [...document.querySelectorAll('video')].filter((v) => !v.paused || v.networkState === 2);
  behind.forEach((v) => { v.wasOn = !v.paused; v.pause(); if (v.networkState === 2 && v.getAttribute('src')) { v.dataset.held = v.getAttribute('src'); v.removeAttribute('src'); v.load(); } });
  // a slide video is downloaded whole before it plays, so it never stops halfway
  // a download that goes quiet for 3 seconds is started again
  const grab = async (src) => {
    const stop = new AbortController(), parts = [];
    let t;
    const wait = () => { clearTimeout(t); t = setTimeout(() => stop.abort(), 3000); };
    try {
      wait();
      const r = await fetch(src, { cache: 'no-cache', signal: stop.signal });
      if (!r.ok) throw new Error(r.status);
      const body = r.body.getReader();
      for (let x = await body.read(); !x.done; x = await body.read()) { wait(); parts.push(x.value); }
      return new Blob(parts, { type: 'video/mp4' });
    } finally { clearTimeout(t); }
  };
  const ready = (m) => m.got || (m.got = grab(m.dataset.src).catch(() => grab(m.dataset.src)).catch(() => grab(m.dataset.src))
    .then((b) => { m.src = URL.createObjectURL(b); }, () => { m.src = m.dataset.src; }));
  const play = (m) => { m.muted = true; m.loop = true; m.currentTime = 0; m.play().catch(() => {}); };
  stage.innerHTML = '';
  const clock = el('span', 'pm-clock', '00:00');
  clock.hidden = true;
  stage.append(...slides, clock);
  const over = el('div', 'pm-over');
  // the slide picker: one row of small pictures for each part of the talk
  let row;
  slides.forEach((s, j) => {
    if (s.dataset.part) { row = el('div', 'pm-part', '<h3></h3><div></div>'); row.firstChild.textContent = s.dataset.part; over.append(row); }
    const b = el('button', '', `<img alt="" fetchpriority="low" src="${ROOT}assets/deck/thumb/${j + 1}.jpg"><span><b>${j + 1}</b> </span>`);
    b.lastChild.append(s.dataset.title.replace(/^OTTO: /, '')); // the row is already named after the thesis
    b.onclick = () => { pick(false); go(j); };
    row.lastChild.append(b);
  });
  const note = el('div', 'pm-note'), jump = el('div', 'pm-jump');
  stage.append(over, jump);
  root.append(note);

  let i = 0, cur = null, t0 = 0, tick = 0;

  function go(n) {
    i = Math.max(0, Math.min(slides.length - 1, n));
    const s = slides[i];
    if (cur && cur !== s) { cur.classList.remove('on'); cur.querySelectorAll('video').forEach((m) => m.pause()); }
    cur = s;
    s.classList.add('on');
    root.style.background = stage.style.background = getComputedStyle(s).backgroundColor; // no visible edge around the slide
    // the next slide of the talk loads early, so its video is ready when it comes up
    const near = slides.slice(i, i + 2).flatMap((t) => [...t.querySelectorAll('[data-src]')]);
    near.forEach((m) => { if (m.tagName !== 'VIDEO' && !m.getAttribute('src')) m.src = m.dataset.src; }); // pictures first, so they never wait behind the videos
    near.forEach((m) => { if (m.tagName === 'VIDEO') ready(m); });
    s.querySelectorAll('video').forEach((m) => ready(m).then(() => { if (cur === s) play(m); }));
    const end = slides.slice(0, i + 1).reduce((a, x) => a + +(x.dataset.secs || 0), 0);
    note.innerHTML = '<b></b><span></span>';
    note.firstChild.textContent = `Slide ${i + 1} of ${LAST + 1}, ${s.dataset.secs} seconds, finish by ${mmss(end)}`;
    note.lastChild.textContent = s.dataset.note || '';
  }
  function pick(on) {
    over.classList.toggle('on', on);
    const all = [...over.querySelectorAll('button')];
    all.forEach((b, k) => b.classList.toggle('now', k === i));
    if (on) { over.scrollTop = 0; all[i].focus(); } else if (document.activeElement) document.activeElement.blur();
  }
  // the arrow keys move through the picker: left and right by one slide, up and down by one row
  function hop(dx, dy) {
    const all = [...over.querySelectorAll('button')], k = all.indexOf(document.activeElement);
    if (k < 0) return all[i].focus();
    if (dx) return all[Math.max(0, Math.min(all.length - 1, k + dx))].focus();
    const at = all.map((b) => b.getBoundingClientRect()), me = at[k];
    const far = (r) => Math.abs(r.top - me.top) * 100 + Math.abs(r.left - me.left);
    const to = all.filter((b, j) => (at[j].top - me.top) * dy > 4).sort((a, b) => far(at[all.indexOf(a)]) - far(at[all.indexOf(b)]))[0];
    if (to) to.focus();
  }
  // a typed slide number shows in the corner, and Enter opens that slide
  let num = '', numT = 0;
  function typed(v) {
    num = v; clearTimeout(numT);
    jump.classList.toggle('on', !!num);
    if (!num) return;
    const s = +num <= LAST + 1 && slides[num - 1];
    jump.innerHTML = '<b></b> <span></span>';
    jump.firstChild.textContent = num;
    jump.lastChild.textContent = s ? s.dataset.title : 'No such slide';
    numT = setTimeout(() => typed(''), 4000);
  }
  const step = (d) => go(i + d);
  function close() {
    removeEventListener('keydown', onKey, true); sizes.disconnect();
    clearInterval(tick); clearTimeout(numT); clearTimeout(still);
    slides.forEach((s) => s.querySelectorAll('video').forEach((m) => { if (m.src.startsWith('blob:')) URL.revokeObjectURL(m.src); }));
    root.remove();
    behind.forEach((v) => { if (v.dataset.held) { v.src = v.dataset.held; delete v.dataset.held; } if (v.wasOn) v.play().catch(() => {}); });
    document.documentElement.classList.remove('pm-on');
    deck = null;
  }
  function key(k) {
    if (/^\d$/.test(k)) { typed((num + k).replace(/^0+/, '').slice(-2)); return true; }
    if (num && k === 'Backspace') { typed(num.slice(0, -1)); return true; }
    if (num && k === 'Escape') { typed(''); return true; }
    if (num && k === 'Enter') { const n = +num; typed(''); if (n <= LAST + 1) { pick(false); go(n - 1); } return true; }
    if (over.classList.contains('on')) {
      if (k === 'o' || k === 'Escape') pick(false);
      else if (k === 'ArrowRight' || k === 'PageDown') hop(1);
      else if (k === 'ArrowLeft' || k === 'PageUp') hop(-1);
      else if (k === 'ArrowDown') hop(0, 1);
      else if (k === 'ArrowUp') hop(0, -1);
      else if ((k === 'Enter' || k === ' ') && over.contains(document.activeElement) && document.activeElement.click) document.activeElement.click();
      else return false;
      return true;
    }
    if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown' || k === ' ' || k === 'Enter') step(1);
    else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp' || k === 'Backspace') step(-1);
    // the start button of a presenter remote sends F5, which would reload the page and end the talk
    else if (k === 'F5') { if (document.fullscreenElement) document.exitFullscreen(); else if (root.requestFullscreen) root.requestFullscreen().catch(() => {}); }
    else if (k === 'Home') go(0);
    else if (k === 'End') go(LAST);
    else if (k === 'n') root.classList.toggle('pm-notes');
    else if (k === 'o') pick(true);
    else if (k === 'b' || k === '.') root.classList.toggle('pm-blank');
    else if (k === 't') {
      clock.hidden = !clock.hidden; t0 = Date.now(); clearInterval(tick);
      if (!clock.hidden) tick = setInterval(() => { clock.textContent = mmss(Math.floor((Date.now() - t0) / 1000)); }, 1000);
    } else if (k === 'Escape') close();
    else return false;
    return true;
  }
  const onKey = (e) => { if (!e.ctrlKey && !e.metaKey && !e.altKey && key(e.key.length === 1 ? e.key.toLowerCase() : e.key)) { e.preventDefault(); e.stopPropagation(); } };
  addEventListener('keydown', onKey, true);
  // a click moves on, so a pointer or a mouse can drive the talk
  stage.addEventListener('click', (e) => {
    if (over.contains(e.target)) return;
    if (e.target.closest('.pm-count')) return pick(true);
    if (!e.target.closest('button, a')) step(1);
  });
  stage.addEventListener('contextmenu', (e) => { e.preventDefault(); if (!over.contains(e.target)) step(-1); });
  // the mouse arrow, and the small grid beside the slide number, hide while the mouse is still
  let still = 0;
  const rest = () => root.classList.add('pm-still');
  root.addEventListener('mousemove', (e) => { if (!e.movementX && !e.movementY) return; root.classList.remove('pm-still'); clearTimeout(still); still = setTimeout(rest, 2500); });
  rest();
  let touch = null;
  root.addEventListener('touchstart', (e) => { touch = e.touches[0]; }, { passive: true });
  root.addEventListener('touchend', (e) => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.clientX;
    touch = null;
    if (Math.abs(dx) > 50) key(dx < 0 ? 'ArrowRight' : 'ArrowLeft');
  });
  deck = { slides, go, close, pos: () => i };
  window.pmDeck = deck;
  go(i);
  // the rest of the talk downloads in order while the first slides are shown
  (async () => { for (const s of slides) for (const m of s.querySelectorAll('video')) { if (!deck) return; await ready(m); } })();
}

window.pmStart = ask;
})();
