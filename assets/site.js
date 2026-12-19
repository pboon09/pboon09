document.documentElement.classList.add('js');
// if anything below fails or the observer never fires, show all content anyway
const showAll = () => document.querySelectorAll('.reveal').forEach((el) => el.classList.add('in'));
setTimeout(() => { if (!document.querySelector('.reveal.in')) showAll(); }, 2500);
if (!('IntersectionObserver' in window)) showAll();

const reveal = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); }
}, { rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('.reveal').forEach((el) => reveal.observe(el));

const links = [...document.querySelectorAll('header.top nav a')];
// the menu marks the section under the middle of the screen; a link also lights up for the sections it groups (data-also)
const spied = [...document.querySelectorAll('main section[id]')];
const markMenu = () => {
  let id = '';
  spied.forEach((s) => { if (s.getBoundingClientRect().top <= innerHeight * 0.45) id = s.id; });
  links.forEach((a) => a.classList.toggle('active', !!id && (a.hash === '#' + id || (a.dataset.also || '').split(' ').includes(id))));
};
if (spied.length) { addEventListener('scroll', markMenu, { passive: true }); addEventListener('resize', markMenu); markMenu(); }

const bar = document.querySelector('.progress');
const onScroll = () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
};
addEventListener('scroll', onScroll, { passive: true });
onScroll();

const header = document.querySelector('header.top');
const btn = document.querySelector('.menu-btn');
btn.addEventListener('click', () => {
  const open = header.classList.toggle('open');
  btn.setAttribute('aria-expanded', open);
});
links.forEach((a) => a.addEventListener('click', () => {
  header.classList.remove('open');
  btn.setAttribute('aria-expanded', false);
}));

const zoomable = document.querySelectorAll('img.zoom');
if (zoomable.length) {
  const box = document.createElement('div');
  box.className = 'lightbox';
  box.setAttribute('role', 'dialog');
  box.innerHTML = '<img alt="">';
  document.body.append(box);
  const big = box.querySelector('img');
  const close = () => { box.classList.remove('on', 'zoomed'); document.body.style.overflow = ''; };
  const fit = () => {
    const r = (big.naturalWidth || 1) / (big.naturalHeight || 1);
    const isSvg = /\.svg(\?|$)/.test(big.src);
    const cap = isSvg ? Infinity : big.naturalWidth;
    big.style.width = Math.min(innerWidth - 48, (innerHeight - 48) * r, cap) + 'px';
    big.style.height = 'auto';
  };
  big.addEventListener('load', () => { if (!box.classList.contains('zoomed')) fit(); });
  addEventListener('resize', () => { if (box.classList.contains('on') && !box.classList.contains('zoomed')) fit(); });
  zoomable.forEach((img) => img.addEventListener('click', () => {
    big.src = img.src;
    big.alt = img.alt;
    box.classList.remove('zoomed');
    if (big.complete && big.naturalWidth) fit();
    box.classList.add('on');
    document.body.style.overflow = 'hidden';
  }));
  let drag = null;
  big.addEventListener('click', (e) => {
    e.stopPropagation();
    if (drag && drag.moved) return;
    const r = big.getBoundingClientRect();
    const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
    box.classList.toggle('zoomed');
    if (!box.classList.contains('zoomed')) fit(); else {
      const isSvg = /\.svg(\?|$)/.test(big.src);
      big.style.width = (isSvg ? 2400 : Math.min(2400, Math.max(big.naturalWidth * 2, innerWidth))) + 'px';
      big.style.height = 'auto';
    }
    if (box.classList.contains('zoomed')) {
      // keep the clicked point under the cursor after zooming in
      box.scrollLeft = fx * big.offsetWidth - e.clientX;
      box.scrollTop = fy * big.offsetHeight - e.clientY;
    }
  });
  big.addEventListener('mousedown', (e) => {
    if (!box.classList.contains('zoomed')) return;
    drag = { x: e.clientX, y: e.clientY, sl: box.scrollLeft, st: box.scrollTop, moved: false };
    e.preventDefault();
  });
  addEventListener('mousemove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
    box.scrollLeft = drag.sl - dx;
    box.scrollTop = drag.st - dy;
  });
  addEventListener('mouseup', () => setTimeout(() => { drag = null; }, 0));
  box.addEventListener('click', close);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
}

const tocLinks = [...document.querySelectorAll('.toc a')];
if (tocLinks.length) {
  const targets = tocLinks.map((a) => document.querySelector(a.hash));
  const fill = document.querySelector('.toc-bar span');
  // pick the last section whose top has passed 35% of the viewport; one source of truth, no observer races
  const update = () => {
    const line = innerHeight * 0.35;
    let current = 0;
    targets.forEach((s, k) => { if (s && s.getBoundingClientRect().top <= line) current = k; });
    const max = document.documentElement.scrollHeight - innerHeight;
    if (max > 0 && scrollY >= max - 2) current = targets.length - 1;
    tocLinks.forEach((a, k) => {
      a.classList.toggle('active', k === current);
      a.classList.toggle('done', k < current);
    });
    fill.style.width = (max > 0 ? Math.min(100, scrollY / max * 100) : 0) + '%';
  };
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
}

const flip = document.querySelector('.photo-flip');
if (flip) flip.addEventListener('click', () => flip.setAttribute('aria-pressed', flip.getAttribute('aria-pressed') !== 'true'));

const assets = new URL('.', document.currentScript.src).href;
const pbtn = document.createElement('button');
pbtn.type = 'button';
pbtn.className = 'present-btn';
pbtn.title = 'Presentation mode';
pbtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h18v12H3zM12 16v4M8 20h8" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><path d="m10.5 7.5 4 2.5-4 2.5z" fill="currentColor"/></svg>Present';
// The Present button is switched off for now; remove the two slashes on the next line to bring it back.
// if (document.getElementById('about')) header.querySelector('.wrap').append(pbtn);
let pmLoad = null;
pbtn.addEventListener('click', () => {
  pmLoad = pmLoad || Promise.all(['link', 'script'].map((tag) => new Promise((ok, fail) => {
    const n = document.createElement(tag);
    if (tag === 'link') { n.rel = 'stylesheet'; n.href = assets + 'present.css?v=r6'; } else n.src = assets + 'present.js?v=r7';
    n.onload = ok; n.onerror = fail;
    document.head.append(n);
  })));
  pmLoad.then(() => window.pmStart());
});

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const noHover = matchMedia('(hover: none)').matches;

// the reel row is doubled so the loop has no seam; the clips autoplay muted, and the browser pauses the ones off screen
const track = document.querySelector('.reel-track');
if (track && !still) [...track.children].forEach((a) => { const c = a.cloneNode(true); c.tabIndex = -1; c.setAttribute('aria-hidden', 'true'); track.append(c); });
if (track && still) track.querySelectorAll('video').forEach((v) => { v.removeAttribute('autoplay'); v.pause(); });

if (!still) document.querySelectorAll('.proj[data-video]').forEach((card) => {
  const thumb = card.querySelector('.thumb');
  let v = null;
  const play = () => {
    if (!v) { v = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, src: card.dataset.video }); thumb.append(v); }
    v.play().then(() => v.classList.add('on')).catch(() => {});
  };
  const stop = () => { if (v) { v.classList.remove('on'); v.pause(); } };
  // a touch screen has no hover, so a card there keeps its picture and never plays by itself
  if (noHover) return;
  card.addEventListener('mouseenter', play);
  card.addEventListener('mouseleave', stop);
  card.addEventListener('focus', play);
  card.addEventListener('blur', stop);
});

// Process: the step titles become a list, and one step shows at a time
document.querySelectorAll('ol.process').forEach((ol) => {
  const steps = [...ol.children];
  if (steps.length < 2) return;
  const wrap = document.createElement('div');
  wrap.className = 'stepper';
  const navEl = document.createElement('div');
  navEl.className = 'step-nav';
  ol.before(wrap);
  wrap.append(navEl, ol);
  const btns = steps.map((li, k) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `<b>${String(k + 1).padStart(2, '0')}</b><span></span>`;
    b.lastChild.textContent = li.querySelector('h3').textContent;
    // hidden steps do not advance a CSS counter, so each step carries its own number
    li.dataset.n = String(k + 1).padStart(2, '0');
    b.addEventListener('click', () => show(k));
    navEl.append(b);
    return b;
  });
  const show = (k) => steps.forEach((li, j) => { li.classList.toggle('on', j === k); btns[j].classList.toggle('on', j === k); });
  show(0);
});

// Results: each h3 of a long section becomes a tab
document.querySelectorAll('.d-sec').forEach((sec) => {
  const heads = [...sec.children].filter((c) => c.tagName === 'H3');
  if (heads.length < 2) return;
  const bar = document.createElement('div');
  bar.className = 'tabs';
  heads[0].before(bar);
  const panels = heads.map((h) => {
    const p = document.createElement('div');
    p.className = 'tab-panel';
    let n = h.nextSibling;
    h.before(p);
    p.append(h);
    while (n && !(n.nodeType === 1 && n.tagName === 'H3')) { const next = n.nextSibling; p.append(n); n = next; }
    return p;
  });
  const btns = heads.map((h, k) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = h.textContent;
    b.addEventListener('click', () => show(k));
    bar.append(b);
    h.hidden = true;
    return b;
  });
  bar.style.setProperty('--cols', heads.length <= 5 ? heads.length : Math.ceil(heads.length / Math.ceil(heads.length / 4)));
  const show = (k) => panels.forEach((p, j) => { p.classList.toggle('on', j === k); btns[j].classList.toggle('on', j === k); });
  show(0);
});

// the page lands on its anchor at once; smooth scrolling starts only after that
addEventListener('load', () => setTimeout(() => document.documentElement.classList.add('smooth'), 300));

// the back button rides in the sticky section bar, and returns to the exact place the visitor came from
const back = document.querySelector('.band .back');
const tocEl = document.querySelector('.toc');
if (back && tocEl) {
  // an arrow and the name of the page it returns to
  back.innerHTML = '<span class="back-ico"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span></span>';
  back.lastChild.textContent = /index\.html/.test(back.getAttribute('href')) ? 'Home' : 'OTTO';
  tocEl.prepend(back);
  // each jump to a section (#figures and so on) adds a history step, so count them
  // and go back past all of them, landing on the page the visitor came from in one click
  const steps = () => (history.state && history.state.inPage) || 0;
  if (!history.state || history.state.inPage === undefined) history.replaceState({ ...(history.state || {}), inPage: 0 }, '');
  let current = steps();
  let jumping = false; // set by a click on a link to a section, the only thing that adds a step
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (a && a.getAttribute('href').length > 1 && a.hash !== location.hash) jumping = true;
  }, true);
  addEventListener('hashchange', () => {
    if (jumping) {
      jumping = false;
      current += 1;
      history.replaceState({ ...(history.state || {}), inPage: current }, '');
    } else {
      current = steps(); // the browser's own back or forward
    }
  });
  back.addEventListener('click', (e) => {
    const from = document.referrer.split('#')[0].replace(/index\.html$/, '');
    if (from && from === back.href.split('#')[0].replace(/index\.html$/, '') && history.length > 1) { e.preventDefault(); history.go(-(steps() + 1)); }
  });
  // keep the current section's tab fully in view when the bar is wider than the screen;
  // positions are measured against the row itself, since offsetLeft counts from the sticky bar and overshoots
  const row = tocEl.querySelector('ol');
  let shown = null;
  const keepTab = () => {
    const a = row.querySelector('a.active');
    if (!a || a === shown || row.scrollWidth <= row.clientWidth) return;
    shown = a;
    const pad = parseFloat(getComputedStyle(row).paddingLeft) || 0;
    const left = a.getBoundingClientRect().left - row.getBoundingClientRect().left + row.scrollLeft;
    row.scrollTo({ left: Math.max(0, left - pad - 8) });
  };
  addEventListener('scroll', keepTab, { passive: true });
  addEventListener('resize', () => { shown = null; keepTab(); });
  keepTab();
}

// line icons, drawn for this site on a 24 by 24 grid
const ICON = {
  robot: '<rect x="5" y="8" width="14" height="10" rx="2"/><path d="M12 8V4M9 13h.01M15 13h.01M9 21v-3M15 21v-3M2 12v3M22 12v3"/><circle cx="12" cy="3.2" r="1.2"/>',
  motor: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>',
  chip: '<rect x="7" y="7" width="10" height="10" rx="1.5"/><path d="M10 7V3.5M14 7V3.5M10 20.5V17M14 20.5V17M7 10H3.5M7 14H3.5M20.5 10H17M20.5 14H17"/>',
  sensor: '<circle cx="12" cy="12" r="1.6"/><path d="M8.2 15.8a5.4 5.4 0 0 1 0-7.6M15.8 8.2a5.4 5.4 0 0 1 0 7.6M5.3 18.7a9.5 9.5 0 0 1 0-13.4M18.7 5.3a9.5 9.5 0 0 1 0 13.4"/>',
  power: '<path d="M13 2.5 5 13.5h6l-1 8 8-11h-6z"/>',
  code: '<path d="m8.5 7-5 5 5 5M15.5 7l5 5-5 5M13.5 4.5l-3 15"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6.5V12l3.5 2.2"/>',
  pin: '<path d="M12 21.5s7-6.2 7-11.5a7 7 0 0 0-14 0c0 5.3 7 11.5 7 11.5z"/><circle cx="12" cy="10" r="2.5"/>',
  user: '<circle cx="12" cy="8" r="3.8"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>',
  link: '<path d="M3.5 8.5h14M14 5l3.5 3.5L14 12M20.5 15.5h-14M10 12l-3.5 3.5L10 19"/>',
  box: '<path d="M12 2.8 20.5 7v10L12 21.2 3.5 17V7z"/><path d="M3.5 7 12 11.2 20.5 7M12 11.2v10"/>',
  axes: '<path d="M12 12V3.5M12 12l7.5 4.3M12 12l-7.5 4.3M9.5 6 12 3.5 14.5 6M19.2 13.2l.3 3.1-3 .9M4.8 13.2l-.3 3.1 3 .9"/>',
  cube: '<rect x="4.5" y="4.5" width="15" height="15" rx="2"/><path d="M9 9h6v6H9z"/>',
};
const OSS_ICON = [[/micro-ros|nucleo/i, 'chip'], [/pkg|generator/i, 'box'], [/serial/i, 'link'], [/bno|imu/i, 'axes']];
document.querySelectorAll('.oss li').forEach((li) => {
  const name = li.querySelector('a').textContent;
  const span = document.createElement('span');
  span.className = 'ico';
  span.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[(OSS_ICON.find(([re]) => re.test(name)) || [0, 'code'])[1]]}</svg>`;
  li.prepend(span);
});

// two lists that sit side by side keep their rows level, so the rules between items line up
const level = () => {
  const a = [...document.querySelectorAll('#honors .tl')], b = [...document.querySelectorAll('#leadership .tl')];
  [...a, ...b].forEach((li) => { li.style.minHeight = ''; });
  if (!a.length || !b.length || a[0].getBoundingClientRect().top !== b[0].getBoundingClientRect().top) return;
  a.forEach((li, k) => { if (b[k]) { const h = Math.max(li.offsetHeight, b[k].offsetHeight) + 'px'; li.style.minHeight = h; b[k].style.minHeight = h; } });
};
if (document.getElementById('honors')) { addEventListener('load', level); addEventListener('resize', level); if (document.fonts) document.fonts.ready.then(level); }

// a result table keeps its cells on one line; one that would then be wider than the page may wrap
const fitTables = () => document.querySelectorAll('table.sys.data').forEach((t) => {
  if (!t.offsetParent) return;
  t.classList.remove('wrap');
  if (t.scrollWidth > t.parentElement.clientWidth + 1) t.classList.add('wrap');
});
addEventListener('load', fitTables);
addEventListener('resize', fitTables);
document.addEventListener('click', (e) => { if (e.target.closest('.tabs button')) fitTables(); });

// the back of the photo is a terminal that types its command and prints its message every time it turns into view.
// A second after the page opens the photo turns over by itself once, and turns back a few seconds after printing;
// a click flips it at any time, and then it is left alone.
const term = document.querySelector('.term');
if (term && flip && !still) {
  const [cmd, out, prompt] = term.querySelectorAll('.term-body > span');
  const cmdHTML = cmd.innerHTML, cmdText = cmd.textContent.slice(2), lines = out.innerHTML.split('\n');
  let run = 0, touched = false;
  const blank = () => { cmd.innerHTML = '<b>$</b> <span class="t-cursor"></span>'; out.innerHTML = ''; prompt.style.display = 'none'; };
  const play = (done) => {
    const id = ++run; // a newer flip cancels whatever is still typing
    blank();
    let i = 0;
    const type = () => {
      if (id !== run) return;
      cmd.innerHTML = '<b>$</b> ' + cmdText.slice(0, ++i) + '<span class="t-cursor"></span>';
      if (i < cmdText.length) return setTimeout(type, 25 + Math.random() * 35);
      setTimeout(() => {
        if (id !== run) return;
        cmd.innerHTML = cmdHTML;
        let k = 0;
        const print = () => {
          if (id !== run) return;
          out.innerHTML = lines.slice(0, ++k).join('\n') + (k < lines.length ? '\n' : '');
          if (k < lines.length) setTimeout(print, 70);
          else { prompt.style.display = ''; if (done) done(); }
        };
        print();
      }, 300);
    };
    setTimeout(type, 650);
  };
  blank();
  flip.addEventListener('click', () => {
    touched = true;
    if (flip.getAttribute('aria-pressed') === 'true') play();
    else run++; // stop typing on the hidden side
  });
  // only when the photo is on screen at load, so a visitor who lands lower down is not surprised by it
  addEventListener('load', () => setTimeout(() => {
    const r = flip.getBoundingClientRect();
    if (touched || r.bottom < 0 || r.top > innerHeight) return;
    flip.setAttribute('aria-pressed', 'true');
    play(() => setTimeout(() => { if (!touched) flip.setAttribute('aria-pressed', 'false'); }, 6000));
  }, 1200));
}
// cards lean a few degrees toward the pointer (mouse only, and not when motion is reduced)
if (!still && !noHover) document.querySelectorAll('.proj, .oss-shot').forEach((card) => {
  const face = card.classList.contains('oss-shot') ? card : card.querySelector('.thumb');
  if (!face) return;
  card.addEventListener('mousemove', (e) => {
    const r = face.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) { card.classList.remove('tilting'); face.style.removeProperty('--rx'); face.style.removeProperty('--ry'); return; }
    card.classList.add('tilting');
    face.style.setProperty('--ry', ((x - 0.5) * 6).toFixed(2) + 'deg');
    face.style.setProperty('--rx', ((0.5 - y) * 6).toFixed(2) + 'deg');
    face.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
    face.style.setProperty('--my', (y * 100).toFixed(1) + '%');
  });
  card.addEventListener('mouseleave', () => { card.classList.remove('tilting'); face.style.removeProperty('--rx'); face.style.removeProperty('--ry'); });
});

// a round button returns to the top once the visitor is a screen down
const toTop = document.createElement('button');
toTop.type = 'button';
toTop.className = 'to-top';
toTop.setAttribute('aria-label', 'Back to top');
toTop.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
toTop.addEventListener('click', () => scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }));
document.body.append(toTop);
const showTop = () => toTop.classList.toggle('on', scrollY > innerHeight * 0.9);
addEventListener('scroll', showTop, { passive: true });
showTop();

// Contact: the time and date in Bangkok right now, green while I am available (7 am to midnight)
const lt = document.querySelector('.local-time');
if (lt) {
  const clock = lt.querySelector('.lt-clock'), day = lt.querySelector('.lt-day');
  const tick = () => {
    const now = new Date();
    const part = (o) => new Intl.DateTimeFormat('en-GB', Object.assign({ timeZone: 'Asia/Bangkok' }, o)).format(now);
    clock.textContent = part({ hour: '2-digit', minute: '2-digit', hour12: false });
    day.textContent = part({ weekday: 'long' }) + ' ' + part({ day: '2-digit', month: '2-digit', year: 'numeric' });
    const h = +part({ hour: '2-digit', hourCycle: 'h23' });
    lt.classList.toggle('awake', h >= 7);  // green from 7 am to midnight
  };
  tick();
  setInterval(tick, 15000);
}

// hero name types itself out once on load; every letter keeps its place, so nothing below moves
const nameH1 = document.querySelector('.hero h1, #about h1');
if (nameH1 && !still) {
  const letters = [];
  nameH1.querySelectorAll('span').forEach((s) => {
    const txt = s.textContent;
    s.textContent = '';
    for (const ch of txt) { const i = document.createElement('i'); i.className = 'nl'; i.textContent = ch; s.appendChild(i); letters.push(i); }
  });
  nameH1.classList.add('typing');
  let k = 0;
  const step = () => {
    if (k) letters[k - 1].classList.remove('caret');
    if (k >= letters.length) { letters[k - 1].classList.add('caret'); setTimeout(() => { letters[k - 1].classList.remove('caret'); nameH1.classList.remove('typing'); }, 1600); return; }
    letters[k].classList.add('on', 'caret');
    k++;
    // a short pause between the two words, like a real typist
    setTimeout(step, k === nameH1.querySelector('span').textContent.length ? 260 : 70);
  };
  setTimeout(step, 350);
}
// a portrait video keeps the screen upright in full screen on phones
document.addEventListener('fullscreenchange', () => {
  const v = document.fullscreenElement;
  const o = screen.orientation;
  if (!o || !o.lock) return;
  if (v && v.tagName === 'VIDEO' && v.videoHeight > v.videoWidth) o.lock('portrait').catch(() => {});
  else if (!v && o.unlock) o.unlock();
});

// Contact: a parade of robots crosses the free space beside the text, each moving its own way.
// Hearts pop up over them now and then, and one jumps for joy under the mouse.
(() => {
  const pd = document.querySelector('.parade');
  if (!pd) return;
  const box = pd.parentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const eyes = (pts) => pts.map(([x, y]) => `<circle class="dk pb-eye" cx="${x}" cy="${y}" r="2"/>`).join('');
  const wheel = (x, y, r) => `<g transform="translate(${x} ${y})"><g class="pb-wheel"><circle class="dk" r="${r}"/><path d="M${-r * .6} 0H${r * .6}M0 ${-r * .6}V${r * .6}" stroke="#9a8f84" stroke-width="2" stroke-linecap="round"/><circle class="or" r="${r * .28}"/></g></g>`;
  const ROBOTS = [
    { name: 'otto', speed: 42, h: 74, at: 0.1, lane: 0, vb: '0 0 60 80', art:
      `<g class="pb-hop"><path class="ln" d="M30 26 L39 45 L30 64"/><circle class="or" cx="39" cy="45" r="3.5"/>
       <rect class="or" x="12" y="2" width="36" height="25" rx="8"/><rect class="wh" x="18" y="8" width="24" height="10" rx="5"/>${eyes([[25, 13], [35, 13]])}
       ${wheel(30, 68, 11)}</g>` },
    { name: 'quad', speed: 34, h: 56, at: 0.62, lane: 1, vb: '0 0 96 62', art:
      `<g class="pb-bob">${[[24, 'a'], [32, 'b'], [62, 'b'], [70, 'a']].map(([x, k]) => `<path class="ln pb-leg ${k}" d="M${x} 30 L${x + 5} 44 L${x} 58" style="stroke-width:4.5"/>`).join('')}
       <rect class="or" x="14" y="16" width="64" height="18" rx="7"/><rect class="dk" x="30" y="11" width="18" height="6" rx="2"/>
       <rect class="or" x="72" y="6" width="22" height="16" rx="6"/><rect class="wh" x="78" y="10" width="13" height="7" rx="3.5"/>${eyes([[82, 13.5], [88, 13.5]])}</g>` },
    { name: 'car', speed: 105, h: 34, at: 0.35, lane: 0, vb: '0 0 100 40', art:
      `<g class="pb-speed"><path d="M-6 16H-22M-4 24H-26M-6 32H-18" stroke="#9a8f84" stroke-width="2" stroke-linecap="round"/></g>
       <path class="or" d="M6 30 L10 18 Q14 14 26 14 L60 14 Q70 14 78 19 L94 24 Q98 26 96 30 Z"/><rect class="dk" x="40" y="5" width="16" height="10" rx="3"/>
       <g transform="translate(48 8)"><g class="pb-lidar"><circle class="dk" r="4.5"/><circle class="or" cx="2.4" r="1.6"/></g></g>
       <rect class="wh" x="64" y="17" width="12" height="6" rx="3"/>${eyes([[68, 20], [73, 20]])}${wheel(24, 32, 8)}${wheel(80, 32, 8)}` },
    { name: 'drone', speed: 52, h: 56, at: 0.8, lane: 0, vb: '-124 0 214 62', fly: true, art:
      `<g class="pb-hover"><path d="M36 29 L-10 33 M54 29 L-10 55" stroke="#6b5b4b" stroke-width="1.2" fill="none"/><g class="pb-flag"><rect x="-118" y="31" width="108" height="26" rx="3" fill="#fff" stroke="#d9cfc1" stroke-width="1.5"/><image href="assets/logo.png" x="-113" y="34" width="98" height="20.4" preserveAspectRatio="xMidYMid meet"/></g><path d="M10 14H80" stroke="#2b2521" stroke-width="4" stroke-linecap="round"/>
       <rect class="dk" x="8" y="6" width="4" height="9" rx="2"/><rect class="dk" x="78" y="6" width="4" height="9" rx="2"/>
       <ellipse class="gy pb-rotor" cx="10" cy="5" rx="12" ry="2.5"/><ellipse class="gy pb-rotor" cx="80" cy="5" rx="12" ry="2.5" style="animation-delay:-.06s"/>
       <rect class="or" x="28" y="10" width="34" height="18" rx="8"/><rect class="wh" x="35" y="14" width="20" height="8" rx="4"/>${eyes([[41, 18], [49, 18]])}
       <path d="M36 28 L32 36 M54 28 L58 36" stroke="#2b2521" stroke-width="3" stroke-linecap="round"/></g>` },
    { name: 'arm', speed: 28, h: 62, at: 0.92, lane: 1, vb: '0 0 84 80', art:
      `<g class="pb-reach"><path class="ln" d="M30 52 L44 30"/><g class="pb-wave"><path class="ln" d="M44 30 L64 22"/>
       <path d="M64 22 L72 16 M64 22 L72 28" stroke="#2b2521" stroke-width="4" stroke-linecap="round"/><circle class="or" cx="64" cy="22" r="3.5"/></g>
       <circle class="or" cx="44" cy="30" r="4"/></g><rect class="dk" x="24" y="46" width="14" height="8" rx="3"/>
       <rect class="or" x="8" y="52" width="60" height="18" rx="6"/><rect class="wh" x="44" y="56" width="18" height="8" rx="4"/>${eyes([[49, 60], [57, 60]])}
       ${wheel(20, 72, 7)}${wheel(56, 72, 7)}` },
    { name: 'human', speed: 22, h: 80, at: 0.2, lane: 1, vb: '0 0 50 88', art:
      `<g class="pb-bob2"><path class="ln pb-arm2 a" d="M25 26 L27 38 L25 48" style="stroke:#9a8f84;stroke-width:4.5"/>
       <path class="ln pb-step b" d="M25 50 L27 66 L25 82 L31 82" style="stroke:#9a8f84"/><path class="ln pb-step a" d="M25 50 L27 66 L25 82 L31 82"/>
       <rect class="or" x="14" y="22" width="22" height="30" rx="7"/><rect class="dk" x="22" y="18" width="6" height="5"/>
       <rect class="or" x="13" y="1" width="24" height="18" rx="7"/><rect class="wh" x="19" y="6" width="16" height="8" rx="4"/>${eyes([[24, 10], [30, 10]])}
       <path class="ln pb-arm2 b" d="M25 26 L27 38 L25 48" style="stroke-width:4.5"/></g>` },
    { name: 'hexa', speed: 30, h: 46, at: 0.05, lane: 2, vb: '0 0 96 50', art:
      `<g class="pb-bob">${[[26, 'b', 1], [46, 'a', 1], [66, 'b', 1], [22, 'a', 0], [42, 'b', 0], [62, 'a', 0]].map(([x, k, far]) =>
        `<path class="ln pb-leg ${k}" d="M${x} 22 L${x + 9} 12 L${x + 14} 46" style="stroke-width:4;${far ? 'stroke:#9a8f84' : ''}"/>`).join('')}
       <rect class="or" x="14" y="14" width="64" height="16" rx="8"/><rect class="or" x="72" y="8" width="20" height="16" rx="6"/>
       <rect class="wh" x="77" y="12" width="12" height="7" rx="3.5"/>${eyes([[81, 15.5], [86, 15.5]])}</g>` },
    { name: 'rover', speed: 18, h: 58, at: 0.5, lane: 2, vb: '0 0 84 60', art:
      `<g class="pb-pan"><path class="ln" d="M58 20 V8" style="stroke-width:3.5"/><rect class="or" x="46" y="-4" width="26" height="14" rx="5"/>
       <rect class="wh" x="51" y="-1" width="17" height="8" rx="4"/>${eyes([[56, 3], [63, 3]])}</g>
       <rect class="or" x="12" y="20" width="58" height="20" rx="6"/><path d="M20 26H44" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>
       <rect class="dk" x="4" y="38" width="74" height="20" rx="10"/><rect class="pb-tread" x="6" y="40" width="70" height="16" rx="8" fill="none" stroke="#9a8f84" stroke-width="2" stroke-dasharray="4 4"/>
       ${wheel(16, 48, 6)}${wheel(41, 48, 6)}${wheel(66, 48, 6)}` },
    { name: 'launch', speed: 36, h: 62, at: 0.7, lane: 0, vb: '0 0 80 66', art:
      `<circle class="dk pb-ball" cx="60" cy="14" r="4"/>
       <g class="pb-recoil"><rect class="dk" x="38" y="16" width="30" height="11" rx="4" transform="rotate(-35 40 26)"/></g>
       <rect class="or" x="8" y="26" width="56" height="26" rx="8"/><rect class="wh" x="14" y="31" width="20" height="9" rx="4.5"/>${eyes([[20, 35.5], [28, 35.5]])}
       <rect class="dk" x="42" y="32" width="14" height="5" rx="2.5"/>${wheel(20, 56, 8)}${wheel(52, 56, 8)}` },
  ];
  // three lanes, each farther back smaller and fainter, with its own ground line
  const LANE = [{ b: 9, s: 1, o: 1 }, { b: 38, s: .84, o: .92 }, { b: 64, s: .7, o: .82 }];
  LANE.forEach((l, i) => { const g = document.createElement('div'); g.className = 'pb-ground'; g.style.bottom = (l.b - 1) + 'px'; g.style.opacity = 1 - i * .25; pd.append(g); });
  const bots = ROBOTS.map((r) => {
    const [, , vw, vh] = r.vb.split(' ').map(Number);
    // two copies one parade-width apart: as one leaves on the right, the other comes in on the left
    const el = document.createElement('div');
    el.className = 'pb-track';
    const h = Math.round(r.h * LANE[r.lane].s);
    el.style.zIndex = 3 - r.lane; el.style.opacity = LANE[r.lane].o;
    const one = `<div class="pb pb-${r.name}"><div class="pb-joy"><svg viewBox="${r.vb}" width="${(h * vw / vh).toFixed(0)}" height="${h}">${r.art}</svg></div></div>`;
    el.innerHTML = one + one;
    const copies = [...el.children];
    copies.forEach((k) => k.addEventListener('mouseenter', () => heart(k)));
    pd.append(el);
    return { ...r, el, copies, w: h * vw / vh, anim: null };
  });
  const HEART = '<path d="M8 14.5 1.6 8.3A3.9 3.9 0 0 1 8 3.6a3.9 3.9 0 0 1 6.4 4.7Z"/>';
  const heart = (el) => {
    const b = el.getBoundingClientRect(), p = pd.getBoundingClientRect();
    const mid = b.left + b.width / 2;
    if (mid < p.left || mid > p.right) return;
    const h = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    h.setAttribute('viewBox', '0 0 16 16'); h.setAttribute('class', 'pb-heart'); h.innerHTML = HEART;
    h.style.left = (b.left - p.left + b.width / 2 - 8) + 'px'; h.style.top = (b.top - p.top - 14) + 'px';
    pd.append(h);
    h.animate([{ transform: 'translateY(0) scale(.4)', opacity: 0 }, { transform: 'translateY(-8px) scale(1.15)', opacity: 1, offset: .25 },
               { transform: 'translateY(-34px) scale(.9)', opacity: 0 }], { duration: 1400, easing: 'ease-out' }).onfinish = () => h.remove();
  };
  let W = 0, H = 0;
  const start = () => {
    bots.forEach((b, i) => {
      if (b.anim) b.anim.cancel();
      b.el.style.bottom = (b.fly ? Math.round(H * 0.64) : LANE[b.lane].b) + 'px';
      b.copies[1].style.left = -W + 'px';
      if (still) { b.el.style.transform = `translateX(${(W - b.w) * (i + .5) / bots.length}px)`; return; }
      b.anim = b.el.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${W}px)` }],
        { duration: W / b.speed * 1000, iterations: Infinity, iterationStart: b.at });
    });
  };
  const place = () => {
    let right = 0;
    for (const el of box.querySelectorAll('.contact-lead, .contact-note, .local-time, .btns')) {
      const r = document.createRange(); r.selectNodeContents(el);
      for (const q of r.getClientRects()) right = Math.max(right, q.right);
    }
    const left = right - box.getBoundingClientRect().left + 40, free = box.clientWidth - left;
    if (free < 240) { pd.style.display = 'none'; W = 0; return; }
    pd.style.display = 'block'; pd.style.left = left + 'px'; pd.style.width = free + 'px';
    const h = box.clientHeight + 24; pd.style.height = h + 'px';
    if (Math.abs(free - W) > 2 || Math.abs(h - H) > 2) { W = free; H = h; start(); }
  };
  new ResizeObserver(place).observe(box);
  if (document.fonts) document.fonts.ready.then(place);
  // the parade stops while the contact box is off screen
  new IntersectionObserver(([e]) => bots.forEach((b) => b.anim && (e.isIntersecting ? b.anim.play() : b.anim.pause()))).observe(box);
  if (!still) setInterval(() => { if (W) bots[Math.floor(Math.random() * bots.length)].copies.forEach(heart); }, 1800);
})();
