/* ---------- Moving starry night ---------- */
(() => {
  const c = document.getElementById('sky'), ctx = c.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w, h, dpr, stars = [], shoots = [], mx = 0, my = 0, ox = 0, oy = 0;
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
  const LAYERS = [ {n:.00010, s:.25, r:.7}, {n:.00006, s:.5, r:1.1}, {n:.00003, s:.9, r:1.7} ];

  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    c.width = w * dpr; c.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    stars = [];
    LAYERS.forEach(L => {
      const count = Math.round(w * h * L.n);
      for (let i = 0; i < count; i++) stars.push({
        x: Math.random() * w, y: Math.random() * h, speed: L.s, r: L.r * (0.6 + Math.random() * .7),
        ph: Math.random() * 6.28, tw: .5 + Math.random() * 1.5,
        hue: [210, 260, 45, 320][Math.floor(Math.random() * 4)]
      });
    });
  }

  function shoot() {
    shoots.push({ x: Math.random() * w * .8 + w * .2, y: Math.random() * h * .4, vx: -7 - Math.random() * 4, vy: 3 + Math.random() * 2, life: 1 });
  }

  let last = 0, next = 3000;
  function frame(t) {
    if (document.hidden) { last = t; requestAnimationFrame(frame); return; }
    const dt = Math.min(t - last, 50); last = t;
    ctx.clearRect(0, 0, w, h);
    ox += (mx - ox) * .04; oy += (my - oy) * .04;
    for (const s of stars) {
      if (!reduce) {            // slow drift to the left, slightly down (like a rotating sky)
        s.x -= s.speed * dt * 0.012; s.y += s.speed * dt * 0.003;
        if (s.x < -2) s.x = w + 2; if (s.y > h + 2) s.y = -2;
      }
      const a = .45 + .55 * Math.abs(Math.sin(t / 1000 * s.tw + s.ph));
      ctx.globalAlpha = a;
      ctx.fillStyle = `hsl(${s.hue} 90% 88%)`;
      const px = s.x - ox * s.speed * 40, py = s.y - oy * s.speed * 40;
      ctx.beginPath(); ctx.arc(px, py, s.r, 0, 6.283); ctx.fill();
      if (s.r > 1.6) { ctx.globalAlpha = a * .25; ctx.beginPath(); ctx.arc(px, py, s.r * 3, 0, 6.283); ctx.fill(); }
    }
    if (!reduce) {
      next -= dt; if (next < 0) { shoot(); next = 4000 + Math.random() * 6000; }
      shoots = shoots.filter(m => m.life > 0);
      for (const m of shoots) {
        const g = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 9, m.y - m.vy * 9);
        g.addColorStop(0, `rgba(255,255,255,${m.life})`); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.globalAlpha = 1; ctx.strokeStyle = g; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x - m.vx * 9, m.y - m.vy * 9); ctx.stroke();
        m.x += m.vx; m.y += m.vy; m.life -= .014;
      }
    }
    requestAnimationFrame(frame);
  }
  addEventListener('resize', resize); resize(); requestAnimationFrame(frame);
})();

/* ---------- Site logic ---------- */
const URL_ = (window.DREAMERS_CONFIG || {}).SCRIPT_URL || '';
const $ = s => document.querySelector(s);
document.getElementById('yr').textContent = new Date().getFullYear();
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));

/* Members gallery */
let members = [];
const cardHtml = m => `
    <article class="card">
      <div class="ph" data-i="${members.indexOf(m)}" style="background-image:url('${esc(m.photos[0] || '')}')" role="button" tabindex="0" aria-label="View ${esc(m.name)}'s profile">
        ${m.photos.length > 1 ? `<span class="count">+${m.photos.length - 1}</span>` : ''}
      </div>
      <div class="body">
        <h3>${esc(m.name)}</h3>
      </div>
    </article>`;

/* Cover-flow carousel: 3 cards visible, drifts on its own when idle */
let car = null, suppressClick = false;
function stopCar() { if (car) { cancelAnimationFrame(car.raf); car.off(); car = null; } }
function render(list) {
  const grid = $('#grid'); stopCar();
  $('#gridMsg').textContent = list.length ? '' : 'No dreamers match your search.';
  $('#carCtl').hidden = list.length < 2;
  const orbit = list === members && !!(boardRows && boardRows.length);   // ranking on: one big card on a slowly turning ring
  grid.className = 'carousel' + (orbit ? ' orbit' : '');
  grid.innerHTML = orbit
    ? '<div class="ring"><div class="stars"></div><div class="spin">' + list.map(cardHtml).join('') + '</div></div>'
    : '<div class="ring">' + list.map(cardHtml).join('') + '</div>';
  const ring = grid.firstChild, cards = [...grid.querySelectorAll('.card')], n = cards.length;
  $('#carCtl').firstElementChild.nextElementSibling.textContent = orbit ? 'Drag to spin, tap a Dreamer, or use the arrows' : 'Drag, tap a side card, or use the arrows';
  if (!n) { grid.style.height = ''; return; }
  const W = grid.clientWidth || 320;
  const cw = Math.round(Math.min(orbit ? 240 : 210, W * (orbit ? 0.56 : 0.42))), step = orbit ? cw * 1.3 : cw * 0.85;
  grid.style.setProperty('--cw', cw + 'px');
  const ch = cards[0].offsetHeight, R = Math.round(cw * 1.45), ang = 360 / n;
  grid.style.height = (ch + (orbit ? 90 : 44)) + 'px';
  let spinEl = null, starsEl = null;
  if (orbit) {
    ring.style.top = '45px'; ring.style.transform = 'translateZ(' + (-R) + 'px)';
    spinEl = ring.querySelector('.spin'); starsEl = ring.querySelector('.stars');
    cards.forEach((c, i) => { c.style.transform = 'rotateY(' + (i * ang) + 'deg) translateZ(' + R + 'px)'; });
    let h = 11; const rnd = () => (h = (h * 16807) % 2147483647) / 2147483647;
    starsEl.innerHTML = Array.from({ length: 80 }, () => {
      const th = rnd() * 360, r = R * (0.1 + rnd() * 1.25), y = (rnd() - 0.5) * (ch + 70), sz = 1.5 + rnd() * 3;
      return '<i style="width:' + sz + 'px;height:' + sz + 'px;transform:rotateY(' + th + 'deg) translateZ(' + r + 'px) translateY(' + y + 'px);animation-delay:' + (-rnd() * 5).toFixed(2) + 's;animation-duration:' + (2 + rnd() * 4).toFixed(2) + 's"></i>';
    }).join('');
    starsEl.style.top = (ch / 2) + 'px';
  }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, half = n / 2;
  const s = car = { pos: 0, target: null, drag: false, hover: false, idle: 3000, ds: [], raf: 0, last: performance.now(), off: () => {} };

  const paint = () => {
    if (orbit) {
      spinEl.style.transform = 'rotateY(' + (-s.pos * ang) + 'deg)';
      starsEl.style.transform = 'rotateY(' + (s.pos * ang * 0.45 + performance.now() * 0.0035) + 'deg)';
      cards.forEach((c, i) => {
        let d = (((i - s.pos) % n) + n) % n; if (n > 1 && d >= half) d -= n;
        s.ds[i] = d;
        const co = Math.cos(d * ang * Math.PI / 180);
        if (co <= 0.02) { c.style.visibility = 'hidden'; c.style.pointerEvents = 'none'; return; }
        c.style.visibility = 'visible';
        c.style.opacity = Math.pow(co, 2.4).toFixed(2);
        c.style.pointerEvents = co > 0.55 ? 'auto' : 'none';
      });
      return;
    }
    cards.forEach((c, i) => {
      let d = (((i - s.pos) % n) + n) % n; if (n > 1 && d >= half) d -= n;
      s.ds[i] = d;
      const ad = Math.abs(d);
      if (ad >= 1.6) { c.style.visibility = 'hidden'; c.style.pointerEvents = 'none'; return; }
      c.style.visibility = 'visible';
      const k = Math.max(-1, Math.min(1, d));
      c.style.transform = 'translateX(' + (d * step) + 'px) translateZ(' + (-ad * cw * 0.55) + 'px) rotateY(' + (-k * 38) + 'deg)';
      c.style.opacity = (ad <= 1 ? 1 - ad * 0.3 : Math.max(0, 0.7 - (ad - 1) * 1.15)).toFixed(2);
      c.style.zIndex = Math.round(100 - ad * 20);
      c.style.pointerEvents = ad < 1.3 ? 'auto' : 'none';
    });
  };
  const tick = t => {
    const dt = Math.min(t - s.last, 50); s.last = t;
    if (s.target !== null) {
      s.pos += (s.target - s.pos) * 0.12;
      if (Math.abs(s.target - s.pos) < 0.002) { s.pos = s.target; s.target = null; }
      s.idle = 0;
    } else if (s.drag) s.idle = 0;
    else {
      s.idle += dt;
      if (s.idle > (orbit ? 800 : 1000) && !reduce && n > 1 && !document.hidden) s.pos += dt * (orbit ? 0.00017 : 0.00035) * (s.hover ? 0.25 : 1);
    }
    paint(); s.raf = requestAnimationFrame(tick);
  };

  let sx = 0, sp = 0, moved = false;
  const down = e => { if (e.button > 0 || n < 2) return; s.drag = true; sx = e.clientX; sp = s.pos; moved = false; s.target = null; };
  const move = e => { if (!s.drag) return; const dx = e.clientX - sx; if (Math.abs(dx) > 6) moved = true; s.pos = sp - dx / step; };
  const up = () => { if (!s.drag) return; s.drag = false; if (moved) { suppressClick = true; setTimeout(() => suppressClick = false, 0); s.target = Math.round(s.pos); } };
  const enter = e => { if (e.pointerType === 'mouse') s.hover = true; }, leave = () => { s.hover = false; };
  grid.addEventListener('pointerdown', down); grid.addEventListener('pointerenter', enter); grid.addEventListener('pointerleave', leave);
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  s.off = () => { grid.removeEventListener('pointerdown', down); grid.removeEventListener('pointerenter', enter); grid.removeEventListener('pointerleave', leave);
    removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
  paint(); s.raf = requestAnimationFrame(tick);
}
$('#grid').addEventListener('click', e => {
  if (suppressClick) { e.stopPropagation(); e.preventDefault(); return; }
  const c = e.target.closest('.card');
  if (c && car) {
    const d = car.ds[[...c.parentNode.children].indexOf(c)];
    if (Math.abs(d) > 0.35) { e.stopPropagation(); e.preventDefault(); car.target = car.pos + d; }   // side card: bring to front
  }
}, true);
const spin = dir => { if (car) car.target = Math.round(car.pos) + dir; };
$('#carPrev').addEventListener('click', () => spin(-1));
$('#carNext').addEventListener('click', () => spin(1));
function manualMembers() {
  return ((window.DREAMERS_CONFIG || {}).MEMBERS || []).filter(m => m && m.name).map(m => ({
    name: m.name, character: m.character || '', details: m.details || '', facebook: m.facebook || '', personality: m.personality || '', email: m.email || '', reach: m.reach || '', link: m.link || '',
    photos: [m.photo].concat(m.photos || []).filter(Boolean)
  }));
}
function showRoster() {
  const msg = $('#gridMsg');
  if (!members.length) { msg.textContent = URL_ ? 'No approved members yet. Be the first Dreamer!' : 'Demo mode: connect the Google Sheet backend (see README) to show approved members here.'; return; }
  msg.textContent = '';
  $('#count').textContent = '· ' + members.length;
  $('#search').hidden = !!(boardRows && boardRows.length);
  render(members);
}
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
let boardRows = null, totalAll = 0, boardDemo = false, allList = [];   // boardRows null = ranking not available yet
const CFG = window.DREAMERS_CONFIG || {};
const RANKING_ON = !!CFG.RANKING_ACTIVE;   // switch lives in config.js
// Dry-run sample points (only used when the sheet has no points yet and RANKING_DEMO is true)
function demoRanking(all) {
  return all.map(m => {
    let h = 7; for (const c of m.name) h = (h * 31 + c.charCodeAt(0)) % 9973;
    const o = { name: m.name, chat: 4 + h % 21, shares: h % 6, activities: h % 4, polls: h % 5, reactions: h % 9 };
    o.total = o.chat + o.shares * 2 + o.activities * 10 + o.polls + o.reactions;
    return o;
  });
}
function applyRanking(all, ranking) {
  boardRows = null; boardDemo = false;
  if (!RANKING_ON) return all;
  if (!(Array.isArray(ranking) && ranking.some(r => r.total > 0))) {
    if (!CFG.RANKING_DEMO) { boardRows = []; return all; }   // nobody has points yet: show everyone
    ranking = demoRanking(all); boardDemo = true;
  }
  const by = new Map(ranking.map(r => [norm(r.name), r]));
  const scored = all.map(m => ({ m, r: by.get(norm(m.name)) })).filter(x => x.r && x.r.total > 0);
  boardRows = [];
  if (!scored.length) return all;
  scored.sort((a, b) => b.r.total - a.r.total || b.r.activities - a.r.activities || a.m.name.localeCompare(b.m.name));
  const top = scored.slice(0, 7);
  boardRows = top.map(x => ({ name: x.m.name, photo: x.m.photos[0] || '', total: x.r.total, act: x.r.activities, sh: x.r.shares, chat: x.r.chat, polls: x.r.polls, rx: x.r.reactions }));
  return top.map(x => x.m);
}
function renderBoard(totalCount) {
  const ol = $('#board'), msg = $('#boardMsg');
  if (!ol) return;
  $('#ranking').hidden = !RANKING_ON;
  if (!RANKING_ON) return;
  const ranked = boardRows && boardRows.length;
  const medal = ['🥇', '🥈', '🥉'], max = ranked ? boardRows[0].total : 1;
  const parts = r => [r.act && r.act + ' activit' + (r.act > 1 ? 'ies' : 'y'), r.sh && r.sh + ' share' + (r.sh > 1 ? 's' : ''), r.chat && r.chat + ' chat day' + (r.chat > 1 ? 's' : ''), r.polls && r.polls + ' poll' + (r.polls > 1 ? 's' : ''), r.rx && r.rx + ' reaction' + (r.rx > 1 ? 's' : '')].filter(Boolean).join(' · ');
  ol.innerHTML = ranked ? boardRows.map((r, i) => `<li class="r${i + 1}"><span class="rk">${medal[i] || i + 1}</span><span class="av" style="background-image:url('${esc(r.photo)}')"></span><span class="mid"><span class="nm">${esc(r.name)}</span><span class="bd">${esc(parts(r))}</span><span class="bar"><i style="width:${Math.max(6, Math.round(r.total / max * 100))}%"></i></span></span><span class="pt">${r.total} pts</span></li>`).join('') : '';
  msg.textContent = ranked ? (boardDemo ? 'Preview mode: these are sample points while we test the ranking. Real points will replace them.' : '') : 'Rankings will appear here once points are recorded.';
  $('#memSub').textContent = ranked ? (boardDemo ? 'Preview: the 7 most active Dreamers (sample points).' : 'The 7 most active Dreamers right now.') : 'Approved members of Digos Cosplayers.';
  if (ranked) $('#count').textContent = '· Top ' + boardRows.length + ' of ' + totalCount;
}
async function loadMembers() {
  const msg = $('#gridMsg');
  const manual = manualMembers();
  const KEY = 'dreamers_sheet_v2';
  const build = d => {
    const have = new Set(manual.map(m => norm(m.name)));
    const av = new Map(Object.entries(CFG.AVATARS || {}).map(([k, v]) => [norm(k), v]));
    const pick = m => {
      const v = av.get(norm(m.name)); if (!v) return m;
      const ph = (m.photos || []).slice();
      if (typeof v === 'number') { if (v >= 1 && v <= ph.length) ph.unshift(ph.splice(v - 1, 1)[0]); }
      else ph.unshift(v);
      return Object.assign({}, m, { photos: ph });
    };
    const pr = new Map(Object.entries(CFG.PROFILES || {}).map(([k, v]) => [norm(k), v]));
    const withProfile = m => {
      const p = pr.get(norm(m.name)); if (!p) return m;
      return Object.assign({}, m, { personality: p.personality || m.personality, email: p.email || m.email, reach: p.reach || m.reach, link: p.link || m.link || '', photos: p.replacePhotos && (p.photos || []).length ? p.photos.slice() : (m.photos || []).concat(p.photos || []) });
    };
    const all = manual.concat(((d && d.members) || []).filter(m => m && m.name && !have.has(norm(m.name))).map(pick).map(withProfile));
    allList = all;
    members = applyRanking(all, d && d.ranking);
    const ab = $('#allBtn'); ab.hidden = !all.length; ab.textContent = 'View all Dreamers (' + all.length + ')';
    totalAll = all.length; renderBoard(totalAll);
  };
  if (!URL_) { build(null); showRoster(); return; }
  let cached = null;
  try { cached = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
  let shown = '';
  if (cached && cached.members) { build(cached); shown = JSON.stringify(members); showRoster(); renderBoard(totalAll); }
  else msg.textContent = 'Loading dreamers…';
  try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 8000);
    const r = await fetch(URL_ + '?action=members', { signal: ctl.signal });
    clearTimeout(t);
    const data = await r.json();
    if (!data.ok) throw new Error(data.error || 'Failed');
    try { localStorage.setItem(KEY, JSON.stringify({ members: data.members, ranking: data.ranking || null })); } catch (e) {}
    build(data);
    if (JSON.stringify(members) !== shown) showRoster();
    renderBoard(totalAll);
    checkNewDreamers();
  } catch (e) {
    if (!shown) { build(null); showRoster(); }
  }
}
loadMembers();
$('#search').addEventListener('input', e => {
  const q = e.target.value.trim().toLowerCase();
  render(members.filter(m => (m.name + ' ' + m.character).toLowerCase().includes(q)));
});

/* Photo lightbox */
const lb = $('#lb'), lbImg = lb.querySelector('img'); let lbSet = [], lbI = 0;
function lbShow() { lbImg.src = lbSet[lbI]; lb.querySelectorAll('.lbn').forEach(b => b.hidden = lbSet.length < 2); }
function lbOpenSet(photos, i) { lbSet = photos.map(u => u.replace('sz=w800', 'sz=w1600')); lbI = i || 0; lb.hidden = false; lbShow(); }
function lbClose() { lb.hidden = true; lbImg.src = ''; }
$('#grid').addEventListener('click', e => { const p = e.target.closest('.ph'); if (p) pfOpen(members[+p.dataset.i], p); });
$('#grid').addEventListener('keydown', e => { if (e.key === 'Enter') { const p = e.target.closest('.ph'); if (p) pfOpen(members[+p.dataset.i], p); } });
lb.querySelector('.lbx').onclick = lbClose;
lb.querySelector('.prev').onclick = () => { lbI = (lbI + lbSet.length - 1) % lbSet.length; lbShow(); };
lb.querySelector('.next').onclick = () => { lbI = (lbI + 1) % lbSet.length; lbShow(); };
lb.addEventListener('click', e => { if (e.target === lb) lbClose(); });
/* Dreamer profile popup: main photo in the middle, the other photos circling around it */
const pf = $('#profile');
let pfM = null, pfC = 0, pfOpener = null;
const pfBg = u => `style="background-image:url('${esc(u)}')"`;
function pfRender() {
  const ph = pfM.photos, others = ph.map((u, i) => i).filter(i => i !== pfC).slice(0, 10), n = others.length;
  const stage = $('#pfStage');
  stage.className = 'stage' + (n ? '' : ' solo');
  stage.innerHTML = '<div class="orbit">' + others.map((pi, k) => {
    const a = k * 2 * Math.PI / n;
    return `<button type="button" class="it" data-p="${pi}" style="left:${(50 + 38 * Math.sin(a)).toFixed(2)}%;top:${(50 - 38 * Math.cos(a)).toFixed(2)}%" aria-label="Show photo ${pi + 1}"><i ${pfBg(ph[pi])}></i></button>`;
  }).join('') + `</div><button type="button" class="core" ${pfBg(ph[pfC] || '')} aria-label="View ${esc(pfM.name)} photo larger"></button>`;
  $('#pfCount').textContent = ph.length > 1 ? 'Tap a floating photo to bring it to the middle. Tap the middle photo to enlarge.' : '';
}
function pfOpen(m, opener) {
  pfM = m; pfC = 0; pfOpener = opener || null;
  $('#pfName').textContent = m.name;
  const pers = m.personality || (m.details ? (m.details.length > 240 ? m.details.slice(0, 237) + '…' : m.details) : '');
  $('#pfPers').textContent = pers; $('#pfPersBox').hidden = !pers;
  $('#pfChr').textContent = m.character || ''; $('#pfChrBox').hidden = !m.character;
  const link = /^https:\/\/(www\.|m\.)?(facebook|fb|instagram)\.com\//i.test(m.link || '') ? m.link : '';
  const email = /^[^\s@"<>]+@[^\s@"<>]+\.[^\s@"<>]+$/.test(m.email || '') ? m.email : '';
  $('#pfReach').innerHTML = (email ? `<p><a class="btn" href="mailto:${esc(email)}">✉ ${esc(email)}</a></p>` : '')
    + (m.reach ? `<p class="rtxt">${esc(m.reach)}</p>` : '')
    + (link ? `<p><a class="btn ghost" href="${esc(link)}" target="_blank" rel="noopener noreferrer">Facebook ↗</a></p>` : '')
    + (!email && !m.reach && !link ? `<p class="muted">Sponsors and partners: reach this Dreamer through Yume Sanctuary.</p><p><a class="btn ghost" href="${esc(CFG.FACEBOOK_URL || 'https://www.facebook.com/yumesanctuarydigos')}" target="_blank" rel="noopener noreferrer">Message Yume Sanctuary ↗</a></p>` : '');
  pfRender(); pf.hidden = false; document.body.style.overflow = 'hidden'; pf.scrollTop = 0; pf.querySelector('.modal-box').scrollTop = 0;
  pf.querySelector('[data-close]').focus();
}
function pfClose() { pf.hidden = true; if ($('#roster').hidden) document.body.style.overflow = ''; if (pfOpener && document.contains(pfOpener)) pfOpener.focus(); }
pf.addEventListener('click', e => {
  if (e.target === pf || e.target.closest('[data-close]')) return pfClose();
  const it = e.target.closest('.it'); if (it) { pfC = +it.dataset.p; return pfRender(); }
  if (e.target.closest('.core')) lbOpenSet(pfM.photos, pfC);
});
addEventListener('keydown', e => { if (e.key === 'Escape' && !pf.hidden && lb.hidden) pfClose(); });


addEventListener('keydown', e => {
  if (lb.hidden) return;
  if (e.key === 'Escape') lbClose();
  if (e.key === 'ArrowLeft') lb.querySelector('.prev').click();
  if (e.key === 'ArrowRight') lb.querySelector('.next').click();
});

/* Photo handling: resize in the browser so uploads stay small; add up to 10, removable */
const photosIn = $('#photos'), previews = $('#previews');
let photoData = [];
function shrink(file) {
  return new Promise((res, rej) => {
    const img = new Image(), u = URL.createObjectURL(file);
    img.onload = () => {
      const max = 1000, k = Math.min(1, max / Math.max(img.width, img.height));
      const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(u); res(cv.toDataURL('image/jpeg', .8));
    };
    img.onerror = () => { URL.revokeObjectURL(u); rej(new Error('Could not read ' + file.name)); };
    img.src = u;
  });
}
function drawPreviews() {
  previews.innerHTML = photoData.map((d, i) => `<span class="pv"><img src="${d}" alt="Photo ${i + 1}"><button type="button" data-i="${i}" aria-label="Remove photo ${i + 1}">×</button></span>`).join('');
}
previews.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { photoData.splice(+b.dataset.i, 1); drawPreviews(); } });
photosIn.addEventListener('change', async () => {
  const files = [...photosIn.files]; photosIn.value = '';
  try {
    for (const f of files) {
      if (photoData.length >= 10) { setMsg('Maximum of 10 photos.', ''); break; }
      if (!f.type.startsWith('image/')) continue;
      photoData.push(await shrink(f));
    }
    drawPreviews();
  } catch (e) { setMsg(e.message, 'err'); }
});

/* Small niceties */
const ta = document.querySelector('textarea[name=details]'), cnt = $('#cnt');
ta.addEventListener('input', () => cnt.textContent = ta.value.length + ' / 600');
const ph = document.querySelector('input[name=phone]');
ph.addEventListener('input', () => {
  const d = ph.value.replace(/\D/g, '');
  if (/^0\d{0,10}$/.test(d)) ph.value = d.replace(/^(\d{4})(\d{0,3})(\d{0,4}).*/, (_, a, b, c) => [a, b, c].filter(Boolean).join(' '));
});
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 }) : null;
document.querySelectorAll('.reveal').forEach(el => io ? io.observe(el) : el.classList.add('in'));
const links = [...document.querySelectorAll('.nav nav a[href^="#"]:not(.btn)')];
const so = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id)); }), { rootMargin: '-45% 0px -50% 0px' });
links.forEach(a => { const t = document.querySelector(a.getAttribute('href')); if (t) so.observe(t); });


const form = $('#form'), msgEl = $('#formMsg'), btn = $('#submit');
function setMsg(t, cls) { msgEl.textContent = t; msgEl.className = 'formmsg ' + (cls || ''); }

form.addEventListener('submit', async ev => {
  ev.preventDefault();
  const f = new FormData(form);
  if (f.get('website')) return;                                // honeypot
  if (!form.checkValidity()) { form.reportValidity(); return; }
  if (!photoData.length) return setMsg('Please add at least one photo as proof of a past cosplay.', 'err');
  if (!/^https?:\/\/(www\.|m\.|web\.)?(facebook|fb)\.com\//i.test(f.get('facebook'))) return setMsg('Please enter a valid Facebook link (facebook.com/…).', 'err');
  const em = String(f.get('email') || '').trim();
  if (f.get('share') && !em && !String(f.get('reach') || '').trim()) return setMsg('To show your contact info, please add an email or how sponsors can reach you.', 'err');
  const digits = String(f.get('phone')).replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 13) return setMsg('Please enter a valid phone number.', 'err');
  if (!URL_) return setMsg('Demo mode: backend not connected yet, nothing was saved. See README.md.', 'err');

  btn.disabled = true; setMsg('Sending your dream…', '');
  const payload = {
    name: f.get('name').trim(), character: f.get('character').trim(), details: f.get('details').trim(),
    facebook: f.get('facebook').trim(), phone: String(f.get('phone')).trim(), photos: photoData,
    personality: String(f.get('personality') || '').trim(), email: em, reach: String(f.get('reach') || '').trim(), share: f.get('share') ? 'yes' : 'no'
  };
  try {
    // text/plain avoids a CORS preflight, which Apps Script can't answer
    const r = await fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload) });
    const d = await r.json();
    if (!d.ok) throw new Error(d.error || 'Something went wrong');
    form.reset(); previews.innerHTML = ''; photoData = [];
    setMsg('Welcome, Dreamer! ✦ Your registration was received and is waiting for approval.', 'ok');
  } catch (e) { setMsg('Could not send: ' + e.message, 'err'); }
  btn.disabled = false;
});

/* Reach chart (from the pitch deck, public Facebook data as of Oct 19, 2026) */
(() => {
  const data = [['Announcement (Sep 10)', 159, 179], ['Day 1 recap (Oct 5)', 340, 130], ['Event preview (Oct 7)', 78, 28], ['Week wrap (Oct 11)', 160, 58]];
  const max = Math.max(...data.flatMap(d => [d[1], d[2]]));
  $('#reach').innerHTML = '<div class="lg"><i class="r"></i>Reactions <i class="s"></i>Shares</div>' + data.map(d => `
    <div class="row"><span>${d[0]}</span>
      <div class="bars"><div class="bar r" style="--w:${d[1] / max * 100}%"><em>${d[1]}</em></div>
      <div class="bar s" style="--w:${d[2] / max * 100}%"><em>${d[2]}</em></div></div></div>`).join('');
})();

/* Partner / Volunteer contact links (set in config.js) */
(() => {
  const C = window.DREAMERS_CONFIG || {};
  const href = what => C.EMAIL ? 'mailto:' + C.EMAIL + '?subject=' + encodeURIComponent(what + ' — Yume Sanctuary') : (C.FACEBOOK_URL || '#join');
  const ext = C.FACEBOOK_URL && !C.EMAIL;
  [['#btnPartner', 'Partner'], ['#btnVolunteer', 'Volunteer']].forEach(([id, w]) => {
    const a = $(id); a.href = href(w); if (ext) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
  });
  const line = $('#contactLine'), bits = [];
  if (C.FACEBOOK_URL) bits.push('<a href="' + esc(C.FACEBOOK_URL) + '" target="_blank" rel="noopener noreferrer">Facebook</a>');
  if (C.EMAIL) bits.push('<a href="mailto:' + esc(C.EMAIL) + '">' + esc(C.EMAIL) + '</a>');
  if (bits.length) { line.innerHTML = 'Reach us: ' + bits.join(' · '); line.hidden = false; }
})();

/* Mobile menu */
(() => {
  const m = $('#menu'), n = $('#nav');
  const set = o => { n.classList.toggle('open', o); m.setAttribute('aria-expanded', o); };
  m.addEventListener('click', () => set(!n.classList.contains('open')));
  n.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
})();

/* Back to top */
(() => {
  const b = $('#toTop');
  addEventListener('scroll', () => { b.hidden = scrollY < 900; }, { passive: true });
  b.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));
})();

/* Count-up numbers */
(() => {
  const els = document.querySelectorAll('.stats b[data-n]');
  const plus = el => el.textContent.includes('+') ? '+' : '';
  const io2 = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; io2.unobserve(e.target);
    const el = e.target, end = +el.dataset.n, sfx = plus(el), t0 = performance.now();
    const tick = t => { const p = Math.min((t - t0) / 1200, 1); el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + (p === 1 ? sfx : ''); if (p < 1) requestAnimationFrame(tick); };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; requestAnimationFrame(tick);
  }), { threshold: .6 });
  els.forEach(el => io2.observe(el));
})();

/* Celebration burst after a successful registration */
function burst() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = form.getBoundingClientRect(), cx = r.left + r.width / 2, cy = Math.min(Math.max(r.bottom - 80, 80), innerHeight - 80);
  for (let i = 0; i < 28; i++) {
    const s = document.createElement('span'); s.className = 'spark'; s.textContent = ['✦', '✧', '★', '☾'][i % 4];
    const ang = Math.random() * 6.283, d = 80 + Math.random() * 170;
    s.style.cssText = 'left:' + cx + 'px;top:' + cy + 'px;--x:' + Math.cos(ang) * d + 'px;--y:' + Math.sin(ang) * d + 'px;color:' + ['#ffe9a8', '#f7b8ff', '#8ec5ff'][i % 3];
    document.body.appendChild(s); setTimeout(() => s.remove(), 1400);
  }
}
const _ok = $('#formMsg');
new MutationObserver(() => { if (_ok.classList.contains('ok')) burst(); }).observe(_ok, { attributes: true, attributeFilter: ['class'] });

/* Full roster popup: every Dreamer, A to Z. Tap one to open their profile. */
(() => {
  const m = $('#roster'); let opener = null, sorted = [];
  const close = () => { m.hidden = true; document.body.style.overflow = ''; if (opener) opener.focus(); };
  $('#allBtn').addEventListener('click', e => {
    opener = e.currentTarget;
    sorted = allList.slice().sort((x, y) => x.name.localeCompare(y.name, undefined, { sensitivity: 'base', numeric: true }));
    $('#rosterTitle').textContent = 'All Dreamers';
    $('#rosterSub').textContent = sorted.length + ' Dreamers in Digos City, A to Z. Tap a name to see their profile.';
    $('#rosterList').innerHTML = sorted.map((p, i) => `<li><button type="button" data-i="${i}"><span class="av" style="background-image:url('${esc(p.photos[0] || '')}')"></span><span class="nm">${esc(p.name)}</span><span class="go">›</span></button></li>`).join('');
    m.hidden = false; document.body.style.overflow = 'hidden'; m.scrollTop = 0; m.querySelector('.modal-box').scrollTop = 0; m.querySelector('[data-close]').focus();
  });
  m.addEventListener('click', e => {
    if (e.target === m || e.target.closest('[data-close]')) return close();
    const b = e.target.closest('#rosterList button'); if (b) pfOpen(sorted[+b.dataset.i], b);
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !m.hidden && pf.hidden && lb.hidden) close(); });
})();

/* Yume Sanctuary popup */
(() => {
  const m = $('#yume'); let opener = null;
  const open = el => { opener = el; m.hidden = false; document.body.style.overflow = 'hidden'; m.scrollTop = 0; m.querySelector('.modal-box').scrollTop = 0; m.querySelector('[data-close]').focus(); };
  const close = () => { m.hidden = true; document.body.style.overflow = ''; if (opener) opener.focus(); };
  document.querySelectorAll('[data-open="yume"]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); open(b); const n = $('#nav'); n.classList.remove('open'); $('#menu').setAttribute('aria-expanded', false); }));
  m.addEventListener('click', e => {
    if (e.target === m || e.target.closest('[data-close]')) return close();
    const l = e.target.closest('a[href^="#"]');
    if (l) { e.preventDefault(); close(); const t = document.querySelector(l.getAttribute('href')); if (t) t.scrollIntoView({ behavior: 'smooth' }); }
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !m.hidden) close(); });
  if (location.hash === '#about') open(null);
})();

/* Shooting star: announces a Dreamer who joined since this browser last looked */
/* Opening scene: a detailed shooting star falls to the centre, then the "new challenger" scene begins */
function runSky(cv, onEnd) {
  const ctx = cv.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  let W = innerWidth, H = innerHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const sc = Math.max(.75, Math.min(W, H) / 700);
  const rnd = (a, b) => a + Math.random() * (b - a);
  // background (nebula) pre-rendered once
  const bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height;
  const b = bg.getContext('2d'); b.scale(dpr, dpr);
  const g0 = b.createLinearGradient(0, 0, 0, H); g0.addColorStop(0, '#05030f'); g0.addColorStop(.6, '#0e0833'); g0.addColorStop(1, '#2a1262');
  b.fillStyle = g0; b.fillRect(0, 0, W, H);
  [[.2, .22, .5, '120,80,255', .22], [.82, .35, .45, '70,150,255', .16], [.6, .85, .55, '247,110,200', .16], [.1, .8, .4, '150,90,255', .14]].forEach(n => {
    const r = n[2] * Math.max(W, H), g = b.createRadialGradient(n[0] * W, n[1] * H, 0, n[0] * W, n[1] * H, r);
    g.addColorStop(0, 'rgba(' + n[3] + ',' + n[4] + ')'); g.addColorStop(1, 'rgba(' + n[3] + ',0)'); b.fillStyle = g; b.fillRect(0, 0, W, H);
  });
  const stars = [];
  const N = Math.round(Math.min(320, W * H / 5500));
  for (let i = 0; i < N; i++) stars.push({ x: Math.random() * W, y: Math.random() * H, r: rnd(.4, 1.7) * (Math.random() < .08 ? 1.6 : 1), p: Math.random() * 6.28, s: rnd(.8, 3), d: rnd(.2, 1), h: [210, 260, 45, 320, 200][i % 5] });
  const P0 = { x: -.1 * W, y: -.08 * H }, P1 = { x: .42 * W, y: .02 * H }, P2 = { x: .5 * W, y: .5 * H };
  const bez = u => { const a = (1 - u) * (1 - u), c = 2 * (1 - u) * u, d = u * u; return { x: a * P0.x + c * P1.x + d * P2.x, y: a * P0.y + c * P1.y + d * P2.y }; };
  const T0 = .3, DUR = 2.6, IMP = T0 + DUR;
  const pos = t => { const p = Math.min(1, Math.max(0, (t - T0) / DUR)); return bez(Math.pow(p, 1.55)); };
  const pal = a => a < .22 ? [255, 255, 255] : a < .5 ? [255, 226, 150] : a < .75 ? [247, 150, 220] : [120, 130, 255];
  const parts = [], sparks = [], meteors = [{ t: .7, x: .92, y: .12 }, { t: 1.25, x: .78, y: .05 }, { t: 1.9, x: .97, y: .3 }];
  let sparked = false, last = performance.now(), start = last, stopped = false;
  const col = (c, a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  function frame(now) {
    if (stopped) return;
    const t = (now - start) / 1000, dt = Math.min(.05, (now - last) / 1000); last = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.drawImage(bg, 0, 0, W, H);
    ctx.globalAlpha = Math.min(1, t / .5);
    ctx.globalCompositeOperation = 'lighter';
    // twinkling stars with gentle drift
    stars.forEach(s => {
      const tw = .45 + .55 * Math.sin(t * s.s + s.p), x = (s.x + t * 4 * s.d) % W;
      ctx.fillStyle = 'hsla(' + s.h + ',90%,88%,' + (tw * .9) + ')';
      ctx.beginPath(); ctx.arc(x, s.y, s.r, 0, 6.283); ctx.fill();
      if (s.r > 1.9) { ctx.strokeStyle = 'hsla(' + s.h + ',90%,90%,' + (tw * .5) + ')'; ctx.lineWidth = .6; ctx.beginPath(); ctx.moveTo(x - s.r * 4, s.y); ctx.lineTo(x + s.r * 4, s.y); ctx.moveTo(x, s.y - s.r * 4); ctx.lineTo(x, s.y + s.r * 4); ctx.stroke(); }
    });
    // small background meteors
    meteors.forEach(m => {
      const k = (t - m.t) / .55; if (k < 0 || k > 1) return;
      const x = m.x * W - k * W * .35, y = m.y * H + k * H * .2, L = 110 * sc;
      const g = ctx.createLinearGradient(x, y, x + L * .87, y - L * .5);
      g.addColorStop(0, 'rgba(255,255,255,' + (1 - k) + ')'); g.addColorStop(1, 'rgba(160,140,255,0)');
      ctx.strokeStyle = g; ctx.lineWidth = 1.6 * sc; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + L * .87, y - L * .5); ctx.stroke();
    });
    // the comet
    if (t > T0 && t < IMP + .02) {
      const hp = pos(t), R = 8 * sc;
      // tail sampled along the path in time (frame-rate independent)
      const NT = 90, step = .011, pts = [];
      for (let k = 0; k < NT; k++) { const tt = t - k * step; if (tt < T0) break; pts.push(pos(tt)); }
      ctx.lineCap = 'round';
      for (let k = pts.length - 2; k >= 0; k--) {
        const a = k / NT, w = R * 2.1 * Math.pow(1 - a, 1.25), al = Math.pow(1 - a, 1.4);
        ctx.strokeStyle = col(pal(a), al * .9); ctx.lineWidth = Math.max(.5, w);
        ctx.beginPath(); ctx.moveTo(pts[k + 1].x, pts[k + 1].y); ctx.lineTo(pts[k].x, pts[k].y); ctx.stroke();
      }
      // wavy ion tail
      ctx.lineWidth = 1.2 * sc; ctx.strokeStyle = 'rgba(120,170,255,.45)'; ctx.beginPath();
      pts.forEach((p, k) => { const a = k * 1.6, o = Math.sin(k * .22 - t * 9) * (2 + k * .12) * sc; k ? ctx.lineTo(p.x + o * .6, p.y - o * .6) : ctx.moveTo(p.x, p.y); });
      ctx.stroke();
      // dust and sparkles
      for (let n = 0; n < 4; n++) {
        const a = rnd(0, 6.283), c = pal(Math.random() * .7);
        parts.push({ x: hp.x + Math.cos(a) * R * .8, y: hp.y + Math.sin(a) * R * .8, vx: rnd(-40, 40) * sc - 30, vy: rnd(-40, 40) * sc - 20, l: 0, L: rnd(.7, 1.5), r: rnd(.8, 2.4) * sc, c: c, p: Math.random() * 6 });
      }
      // head: layered glow, flare and ring
      const glow = (r, c, a) => { const g = ctx.createRadialGradient(hp.x, hp.y, 0, hp.x, hp.y, r); g.addColorStop(0, col(c, a)); g.addColorStop(1, col(c, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(hp.x, hp.y, r, 0, 6.283); ctx.fill(); };
      glow(R * 9, [130, 90, 255], .38); glow(R * 4.2, [255, 200, 140], .55); glow(R * 2, [255, 245, 220], .9); glow(R * .9, [255, 255, 255], 1);
      ctx.save(); ctx.translate(hp.x, hp.y);
      [[R * 14, 1.4, 0], [R * 8, 1.2, 1.5708], [R * 6, .9, .785], [R * 6, .9, -.785]].forEach(f => {
        ctx.rotate(f[2]); const g = ctx.createLinearGradient(-f[0], 0, f[0], 0);
        g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,245,225,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.fillRect(-f[0], -f[1] * sc / 2, f[0] * 2, f[1] * sc); ctx.rotate(-f[2]);
      });
      ctx.strokeStyle = 'rgba(255,233,168,.45)'; ctx.lineWidth = 1.2 * sc; ctx.beginPath(); ctx.arc(0, 0, R * 2.6 + Math.sin(t * 8) * R * .2, 0, 6.283); ctx.stroke();
      ctx.restore();
    }
    // particles
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.l += dt; if (p.l > p.L) { parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 22 * dt;
      const f = 1 - p.l / p.L, tw = .6 + .4 * Math.sin(t * 25 + p.p);
      ctx.fillStyle = col(p.c, f * tw); ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (.4 + f), 0, 6.283); ctx.fill();
    }
    // impact: shockwaves, sparks, whiteout
    if (t >= IMP) {
      const cx = P2.x, cy = P2.y;
      if (!sparked) { sparked = true; for (let i = 0; i < 70; i++) { const a = rnd(0, 6.283), v = rnd(120, 520) * sc; sparks.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0, L: rnd(.5, 1.1), r: rnd(1, 3) * sc, c: pal(Math.random() * .6) }); } }
      const k = t - IMP;
      [0, .12].forEach(d => { const q = (k - d) / .7; if (q > 0 && q < 1) { ctx.strokeStyle = 'rgba(255,233,200,' + (1 - q) * .8 + ')'; ctx.lineWidth = (6 - q * 5) * sc; ctx.beginPath(); ctx.arc(cx, cy, q * Math.max(W, H) * .55, 0, 6.283); ctx.stroke(); } });
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i]; s.l += dt; if (s.l > s.L) { sparks.splice(i, 1); continue; }
        s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= .985; s.vy *= .985;
        const f = 1 - s.l / s.L; ctx.fillStyle = col(s.c, f); ctx.beginPath(); ctx.arc(s.x, s.y, s.r * f + .5, 0, 6.283); ctx.fill();
      }
      const w = Math.min(1, k / .3); ctx.globalAlpha = w; ctx.fillStyle = '#fff'; ctx.globalCompositeOperation = 'source-over'; ctx.fillRect(0, 0, W, H);
    }
    if (t >= IMP + .45) { stopped = true; onEnd(); return; }
    next(frame);
  }
  const next = fn => (window.requestAnimationFrame ? requestAnimationFrame(fn) : setTimeout(() => fn(performance.now()), 16));
  next(frame);
  return () => { stopped = true; };
}
function starWelcome(people) {
  if (document.querySelector('.intro')) return;
  const list = people.slice(0, 3).map(p => typeof p === 'string' ? { name: p } : p);
  const el = document.createElement('div');
  el.className = 'intro'; el.setAttribute('role', 'status');
  el.style.setProperty('--n', list.length);
  el.innerHTML = '<canvas class="sky"></canvas><div class="lines"></div><div class="vig"></div>' +
    '<div class="t1"><span>A NEW DREAMER</span></div><div class="t2"><span>APPROACHES!</span></div>' +
    '<div class="cards"></div><div class="tag">JOINED THE DREAMERS!</div><div class="flash"></div>';
  const cards = el.querySelector('.cards');
  list.forEach((p, k) => {
    const c = document.createElement('div'); c.className = 'card'; c.style.setProperty('--k', k);
    const ph = document.createElement('div'); ph.className = 'ph2';
    if (p.photo) { const im = document.createElement('img'); im.alt = ''; im.src = p.photo; ph.appendChild(im); } else ph.classList.add('noimg');
    const nm = document.createElement('b'); nm.textContent = p.name;
    c.appendChild(ph); c.appendChild(nm); cards.appendChild(c);
  });
  const html = document.documentElement, prev = html.style.overflow;
  html.style.overflow = 'hidden'; document.body.style.overflow = 'hidden';
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.style.setProperty('--o', calm ? '0s' : '3.4s');
  document.body.appendChild(el);
  const cv = el.querySelector('canvas.sky');
  if (calm) cv.remove(); else runSky(cv, () => { cv.classList.add('gone'); setTimeout(() => cv.remove(), 450); });
  let closed = false;
  const close = () => {
    if (closed) return; closed = true;
    el.classList.add('out');
    setTimeout(() => { el.remove(); html.style.overflow = prev; document.body.style.overflow = ''; }, 700);
  };
  setTimeout(close, calm ? 8000 : 10800);
}
function checkNewDreamers() {
  const SEEN = 'dreamers_welcomed_v1', DAYS3 = 3 * 24 * 3600 * 1000;
  const demo = new URLSearchParams(location.search).get('newdreamer');
  if (demo !== null) {
    const latest = (allList || []).slice().sort((x, y) => (y.joined || 0) - (x.joined || 0))[0];
    const hit = demo && demo !== '1' ? (allList || []).find(m => norm(m.name) === norm(demo)) : latest;
    starWelcome([hit ? { name: hit.name, photo: (hit.photos || [])[0] } : { name: demo && demo !== '1' ? demo : 'New Dreamer' }]); return;
  }
  if (!allList || !allList.length) return;
  let seen = [];
  try { seen = JSON.parse(localStorage.getItem(SEEN) || '[]') || []; } catch (e) {}
  const done = new Set(seen);
  // only Dreamers who joined within the last 3 days, and only once per browser
  const fresh = allList.filter(m => m.joined && Date.now() - m.joined < DAYS3 && Date.now() >= m.joined && !done.has(norm(m.name)));
  if (!fresh.length) return;
  fresh.forEach(m => done.add(norm(m.name)));
  try { localStorage.setItem(SEEN, JSON.stringify(Array.from(done))); } catch (e) {}
  starWelcome(fresh.map(m => ({ name: m.name, photo: (m.photos || [])[0] })));
}
