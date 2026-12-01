// Presentation mode: the slides follow the layout of the owner's Canva deck (assets/deck/deck.json);
// paragraphs and titles are read from the site's own pages at runtime, so the text lives in one place.
(() => {
const ROOT = new URL('..', document.currentScript.src).href;
const SALT = '141b1352da29c49da1e0ec1b6266dddc';
const HASH = 'e965a650b9d23879cfe67c8142ae32427b9fc0c7feeaba092626e385d5b0ec31';
const ITER = 600000;
const W = 1920, H = 1080;

const el = (tag, cls, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
};
const text = (n) => (n ? n.innerHTML.replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim() : '');

/* ---------- lock ---------- */
async function check(pw) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
  const salt = Uint8Array.from(SALT.match(/../g), (h) => parseInt(h, 16));
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITER }, key, 256);
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('') === HASH;
}
function ask() {
  const d = el('dialog', 'pm-lock', '<form><h2>Presentation mode</h2><input type="password" autocomplete="off" aria-label="Password" placeholder="Password" required><p class="pm-err" aria-live="polite"></p><div class="pm-lock-btns"><button type="button" class="pm-cancel">Cancel</button><button class="pm-go">Enter</button></div></form>');
  document.body.append(d);
  const input = d.querySelector('input'), err = d.querySelector('.pm-err'), go = d.querySelector('.pm-go');
  d.querySelector('.pm-cancel').onclick = () => d.close();
  d.addEventListener('close', () => d.remove());
  d.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    go.disabled = true;
    const ok = await check(input.value).catch(() => false);
    go.disabled = false;
    if (!ok) { err.textContent = 'Wrong password'; input.select(); return; }
    d.close();
    start();
  });
  d.showModal();
}

/* ---------- loading pages ---------- */
const cache = new Map();
function load(url) {
  if (!cache.has(url)) cache.set(url, fetch(url).then((r) => r.text()).then((html) => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    for (const a of ['src', 'href', 'poster'])
      for (const n of doc.querySelectorAll(`[${a}]`)) {
        const v = n.getAttribute(a);
        if (!v.startsWith('#')) n.setAttribute(a, new URL(v, url).href);
      }
    doc.querySelectorAll('.reveal').forEach((n) => n.classList.remove('reveal'));
    // media load only when their slide is shown
    doc.querySelectorAll('video, iframe').forEach((n) => {
      n.dataset.src = n.getAttribute('src'); n.removeAttribute('src'); n.removeAttribute('autoplay');
      if (n.tagName === 'VIDEO') n.preload = 'none';
    });
    doc.querySelectorAll('img').forEach((n) => { n.loading = 'lazy'; });
    doc.querySelectorAll('a[href]').forEach((n) => { n.target = '_blank'; n.rel = 'noopener'; });
    return doc;
  }));
  return cache.get(url);
}

/* ---------- slides ---------- */
const px = (v) => v + 'px';
const place = (n, f) => { Object.assign(n.style, { left: px(f[0]), top: px(f[1]), width: px(f[2]) }); return n; };
const firstSentences = (html, n) => {
  let tag = false, seen = 0;
  for (let i = 0; i < html.length; i++) {
    if (html[i] === '<') tag = true; else if (html[i] === '>') tag = false;
    else if (!tag && html[i] === '.' && (i + 1 === html.length || /[\s<]/.test(html[i + 1])) && ++seen === n) return html.slice(0, i + 1);
  }
  return html;
};
// the website text a box asks for, as paragraphs
async function words(src) {
  const doc = await load(ROOT + src.url);
  let nodes = src.sel === ':overview' ? [...doc.querySelector('main .d-sec').querySelectorAll(':scope > p')] : [...doc.querySelectorAll(src.sel)];
  if (src.pick) nodes = src.pick.map((k) => nodes[k]).filter(Boolean);
  return nodes.map((n) => {
    const p = el('p');
    p.innerHTML = n.tagName === 'H3' ? `<b>${text(n)}</b>` : n.innerHTML;
    p.querySelectorAll('a').forEach((a) => a.replaceWith(...a.childNodes));
    if (src.sent) p.innerHTML = firstSentences(p.innerHTML, src.sent);
    return p;
  });
}
function media(e) {
  const box = place(el('div', 'pm-el pm-frame'), e.f);
  box.style.height = px(e.f[3]);
  const m = el(e.k === 'v' ? 'video' : 'img');
  if (e.k === 'v') { m.dataset.src = ROOT + e.src; m.muted = true; m.loop = true; m.playsInline = true; m.preload = 'none'; } else { m.src = ROOT + e.src; m.loading = 'lazy'; m.alt = ''; }
  const i = e.i || e.f;
  Object.assign(m.style, { left: px(i[0] - e.f[0]), top: px(i[1] - e.f[1]), width: px(i[2]), height: px(i[3]) });
  // the extractor reads a horizontal mirror as a half turn; Canva only mirrors here
  if (e.r === 180) m.style.transform = 'scaleX(-1)'; else if (e.r) m.style.transform = `rotate(${e.r}deg)`;
  box.append(m);
  if (e.f[2] > 180 && e.f[3] > 120) box.classList.add('pm-zoom');
  return box;
}
function frame(sp, n) {
  const s = el('section', 'pm-slide' + (sp.label ? '' : ' pm-short'));
  s.append(el('i', 'pm-ch pm-ch-light'), el('i', 'pm-ch pm-ch-dark'), el('i', 'pm-ch pm-ch-band'));
  if (sp.logos) { const l = media({ k: 'i', ...sp.logos }); l.classList.remove('pm-zoom'); s.append(l); }
  if (sp.label) { const t = el('p', 'pm-label' + (sp.label.length > 34 ? ' long xlong' : sp.label.length > 16 ? ' long' : '')); t.textContent = sp.label; s.append(t); }
  const num = el('p', 'pm-count'); num.textContent = n; s.append(num);
  return s;
}
const TITLE = { f: [107.3, 117.1, 1704, 65], fs: 46.7 };
function title(s, box, value) {
  const h = place(el('h2', 'pm-el pm-h'), box.f);
  h.style.fontSize = px(box.fs);
  h.textContent = value;
  s.append(h);
  s.dataset.title = value;
}
async function canvaSlide(sp, n) {
  const s = frame(sp, n);
  s.dataset.title = sp.label || '';
  for (const e of sp.els || []) {
    if (e.k === 'i' || e.k === 'v') s.append(media(e));
    else if (e.k === 'b') { const b = place(el('i', 'pm-el'), e.f); b.style.height = px(e.f[3]); b.style.background = e.c; s.append(b); }
    else {
      const t = place(el('p', 'pm-el pm-t' + (e.font === 'head' ? ' pm-head' : '') + (e.bold ? ' pm-b' : '') + (e.one ? ' pm-one pm-' + e.ta : '')), e.f);
      Object.assign(t.style, { fontSize: px(e.fs), lineHeight: px(e.lh), textAlign: e.ta, letterSpacing: px(e.ls || 0), color: e.c || '' });
      for (const r of e.runs) { const sp2 = el(r.b ? 'b' : 'span'); sp2.textContent = r.t; t.append(sp2); }
      s.append(t);
    }
  }
  if (sp.title) {
    let value = sp.title.text;
    if (sp.title.src) { const d = await load(ROOT + sp.title.src.url); value = text(d.querySelector(sp.title.src.sel)) || value; s.dataset.url = ROOT + sp.title.src.url; }
    title(s, sp.title, value);
  }
  for (const r of sp.regions || []) {
    const box = place(el('div', 'pm-el pm-region' + (r.src.url === 'index.html' ? ' pm-plain' : '')), r.f);
    box.style.height = px(r.f[3]);
    box.append(...await words(r.src));
    s.append(box);
    if (!s.dataset.url && r.src.url !== 'index.html') s.dataset.url = ROOT + r.src.url;
  }
  if (sp.kind === 'intro') {
    const doc = await load(ROOT + 'index.html');
    const hero = doc.getElementById('about'), edu = doc.querySelector('.edu');
    const name = place(el('h1', 'pm-el pm-head'), sp.name.f);
    name.style.fontSize = px(sp.name.fs);
    name.textContent = text(hero.querySelector('h1'));
    const box = place(el('div', 'pm-el pm-region pm-facts'), sp.facts);
    box.style.height = px(sp.facts[3]);
    const uni = el('p'); uni.innerHTML = `<b>${text(edu.querySelector('h3'))}</b>`;
    const list = el('ul');
    edu.querySelector('.extra').innerHTML.split(/<br\s*\/?>/).forEach((line) => { const li = el('li'); li.innerHTML = line; list.append(li); });
    box.append(uni, list, ...[...hero.querySelectorAll('.lead, .lead ~ p')].slice(0, 3).map((p) => { const c = el('p'); c.innerHTML = p.innerHTML; return c; }));
    s.append(name, box);
    s.dataset.title = name.textContent;
  }
  if (sp.kind === 'end') s.dataset.title = 'Thank you';
  return s;
}
// a page the Canva deck has no slide for: same frame, website text on the left, a collage of the marked figures on the right
async function pageSlide(sp, n) {
  const url = ROOT + sp.page;
  const doc = await load(url);
  const s = frame(sp, n);
  s.classList.add('pm-page');
  s.dataset.url = url;
  title(s, TITLE, text(doc.querySelector('.band h1')));
  const box = place(el('div', 'pm-el pm-region'), [108, 215, 620, 0]);
  box.style.height = px(720);
  box.append(...await words({ url: sp.page, sel: ':overview' }));
  const wall = place(el('div', 'pm-el pm-wall'), [790, 215, 1022, 0]);
  wall.style.height = px(720);
  const picks = [...doc.querySelectorAll('main figure[data-slide]')].sort((a, b) => a.dataset.slide - b.dataset.slide);
  for (const node of picks) {
    const f = el('figure', 'pm-fig pm-zoom');
    const m = node.querySelector('video, img').cloneNode(true);
    for (const a of ['style', 'width', 'height', 'class', 'controls']) m.removeAttribute(a);
    if (node.dataset.r) f.dataset.r = node.dataset.r;
    f.append(m);
    const cap = node.querySelector('figcaption');
    if (cap && text(cap)) { const c = el('figcaption'); c.textContent = text(cap).replace(/^Fig\. \d+\w?\.\s*/, ''); f.append(c); }
    wall.append(f);
  }
  s.append(box, wall);
  return s;
}
async function build() {
  const deckSpec = await (await fetch(ROOT + 'assets/deck/deck.json')).json();
  const out = [];
  for (const sp of deckSpec.slides) out.push(await (sp.kind === 'page' ? pageSlide(sp, out.length + 1) : canvaSlide(sp, out.length + 1)));
  return out;
}

/* ---------- collage: rows of media that fill a box, like a justified photo wall ---------- */
function pack(ratios, W, H, gap, cap) {
  const n = ratios.length;
  let best = null;
  const perms = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])));
  for (const order of perms(ratios.map((_, i) => i))) {
    for (let mask = 0; mask < 1 << (n - 1); mask++) {
      const rows = [[order[0]]];
      for (let i = 1; i < n; i++) (mask >> (i - 1)) & 1 ? rows.push([order[i]]) : rows[rows.length - 1].push(order[i]);
      const hs = rows.map((r) => (W - gap * (r.length - 1)) / r.reduce((a, i) => a + ratios[i], 0));
      const fixed = rows.length * cap + gap * (rows.length - 1);
      const k = Math.min(1, (H - fixed) / hs.reduce((a, b) => a + b, 0));
      if (k <= 0) continue;
      const areas = rows.flatMap((r, j) => r.map((i) => ratios[i] * (hs[j] * k) ** 2));
      // the smallest item counts extra, so no picture ends up as a stamp
      const score = areas.reduce((a, b) => a + b, 0) + n * Math.min(...areas);
      if (!best || score > best.score) best = { score, rows, hs: hs.map((h) => h * k) };
    }
  }
  const total = best.hs.reduce((a, b) => a + b, 0) + best.rows.length * cap + gap * (best.rows.length - 1);
  const at = [];
  let y = (H - total) / 2;
  best.rows.forEach((r, j) => {
    const h = best.hs[j];
    let x = (W - (r.reduce((a, i) => a + ratios[i] * h, 0) + gap * (r.length - 1))) / 2;
    for (const i of r) { at[i] = { x, y, w: ratios[i] * h, h }; x += ratios[i] * h + gap; }
    y += h + cap + gap;
  });
  return at;
}
function layout(s) {
  // a picture can finish loading after its slide was left; a hidden slide has no size to lay out
  if (!s.classList.contains('on')) return;
  const wall = s.querySelector('.pm-wall');
  if (wall && wall.children.length) {
    const figs = [...wall.children];
    const ratios = figs.map((f) => { const m = f.firstChild; return +f.dataset.r || m.naturalWidth / m.naturalHeight || m.videoWidth / m.videoHeight || 1.5; });
    const at = pack(ratios, wall.clientWidth, wall.clientHeight, 20, 44);
    figs.forEach((f, i) => { if (f.classList.contains('big')) return; Object.assign(f.style, { left: px(at[i].x), top: px(at[i].y), width: px(at[i].w) }); f.firstChild.style.height = px(at[i].h); });
  }
  s.querySelectorAll('.pm-region').forEach((box) => {
    box.style.setProperty('--k', 1);
    for (let k = 1; k > 0.5 && box.scrollHeight > box.clientHeight + 2; k -= 0.03) box.style.setProperty('--k', k);
  });
}

/* ---------- running the deck ---------- */
let deck = null;
async function start() {
  if (deck) return;
  const root = el('div', 'pm', '<div class="pm-stage"><p class="pm-loading">Loading</p></div>');
  document.body.append(root);
  document.documentElement.classList.add('pm-on');
  root.requestFullscreen().catch(() => {});
  const stage = root.querySelector('.pm-stage');
  const scale = () => { stage.style.transform = `translate(-50%, -50%) scale(${Math.min(innerWidth / W, innerHeight / H)})`; };
  scale();
  if (!window.renderMathInElement) {
    const base = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/';
    const css = el('link'); css.rel = 'stylesheet'; css.href = base + 'katex.min.css'; document.head.append(css);
    const js = (src) => new Promise((ok) => { const n = el('script'); n.src = src; n.onload = n.onerror = ok; document.head.append(n); });
    await js(base + 'katex.min.js'); await js(base + 'contrib/auto-render.min.js');
  }
  let slides;
  try { slides = await build(); } catch (e) { stage.querySelector('.pm-loading').textContent = 'Could not load the slides: ' + e.message; throw e; }
  stage.innerHTML = '';
  const clock = el('span', 'pm-clock', '00:00');
  clock.hidden = true;
  stage.append(...slides, clock);
  const ctl = el('div', 'pm-ctl', '<button data-k="f" title="Full screen (F)">&#9974;</button>');
  const over = el('div', 'pm-over');
  slides.forEach((s, k) => { const b = el('button'); b.innerHTML = `<b>${k + 1}</b><span></span>`; b.lastChild.textContent = s.dataset.title; b.onclick = () => { over.classList.remove('on'); go(k); }; over.append(b); });
  root.append(ctl, over);

  let i = 0, cur = null, t0 = 0, tick = 0;

  function go(n) {
    i = Math.max(0, Math.min(slides.length - 1, n));
    const s = slides[i];
    if (cur && cur !== s) { cur.classList.remove('on'); cur.querySelectorAll('video').forEach((m) => m.pause()); cur.querySelectorAll('.big').forEach((m) => m.classList.remove('big')); }
    cur = s;
    s.classList.add('on');
    if (!s.dataset.ready) {
      s.dataset.ready = 1;
      if (window.renderMathInElement) renderMathInElement(s, { delimiters: [{ left: '\\(', right: '\\)', display: false }] });
      s.querySelectorAll('.pm-fig > :first-child').forEach((m) => m.addEventListener(m.tagName === 'VIDEO' ? 'loadedmetadata' : 'load', () => layout(s), { once: true }));
    }
    s.querySelectorAll('[data-src]').forEach((m) => { if (!m.getAttribute('src')) m.src = m.dataset.src; });
    s.querySelectorAll('video').forEach((m) => { m.muted = true; m.loop = true; m.play().catch(() => {}); });
    layout(s);
  }
  function close() {
    removeEventListener('keydown', onKey, true); removeEventListener('resize', scale);
    clearInterval(tick);
    if (document.fullscreenElement) document.exitFullscreen();
    root.remove();
    document.documentElement.classList.remove('pm-on');
    deck = null;
  }
  function key(k) {
    if (over.classList.contains('on') && k !== 'o' && k !== 'Escape') return false;
    const big = cur && cur.querySelector('.big');
    if (big && (k === 'Escape' || k.startsWith('Arrow'))) { big.classList.remove('big'); if (k === 'Escape') return true; }
    if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown' || k === ' ' || k === 'Enter') go(i + 1);
    else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp' || k === 'Backspace') go(i - 1);
    else if (k === 'Home') go(0);
    else if (k === 'End') go(slides.length - 1);
    else if (k === 'o') over.classList.toggle('on');
    else if (k === 'b' || k === '.') root.classList.toggle('pm-blank');
    else if (k === 'f') document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen().catch(() => {});
    else if (k === 't') {
      clock.hidden = !clock.hidden; t0 = Date.now(); clearInterval(tick);
      if (!clock.hidden) tick = setInterval(() => { const n = Math.floor((Date.now() - t0) / 1000); clock.textContent = String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'); }, 1000);
    } else if (k === 'Escape') over.classList.contains('on') ? over.classList.remove('on') : close();
    else return false;
    return true;
  }
  const onKey = (e) => { if (!e.ctrlKey && !e.metaKey && !e.altKey && key(e.key.length === 1 ? e.key.toLowerCase() : e.key)) { e.preventDefault(); e.stopPropagation(); } };
  addEventListener('keydown', onKey, true);
  addEventListener('resize', scale);
  ctl.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) key(b.dataset.k); });
  // a click on a picture enlarges it; a click anywhere else moves on, so a pointer or a mouse can drive the talk
  stage.addEventListener('click', (e) => {
    const z = e.target.closest('.pm-zoom');
    if (z) return z.classList.toggle('big');
    if (!e.target.closest('button, a')) go(i + 1);
  });
  stage.addEventListener('contextmenu', (e) => { e.preventDefault(); go(i - 1); });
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
}

window.pmStart = ask;
})();
