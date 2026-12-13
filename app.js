/* Psicobio · Tests — app de estudio (sin dependencias). */
'use strict';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LET = ['A', 'B', 'C', 'D'];
const ICON = {
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  chevR: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  chevL: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  chevD: '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
  bulb: '<svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1.1 1.3 1.1 2.2h5c0-.9.5-1.7 1.1-2.2A6 6 0 0 0 12 3z"/></svg>',
  book: '<svg viewBox="0 0 24 24"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/></svg>',
  bookmark: '<svg viewBox="0 0 24 24"><path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z"/></svg>',
  zoom: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5M11 8v6M8 11h6"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l10-6.5z"/></svg>',
  shuffle: '<svg viewBox="0 0 24 24"><path d="M4 7h3c5 0 5 10 10 10h3M4 17h3c1.7 0 2.9-1.1 3.8-2.6M14 9.6C15 8.1 16 7 17 7h3M18 4l3 3-3 3M18 14l3 3-3 3"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="7"/><path d="M12 9v4l2.5 2M10 3h4"/></svg>',
  redo: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/></svg>',
  layers: '<svg viewBox="0 0 24 24"><path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/></svg>',
  alert: '<svg viewBox="0 0 24 24"><path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17.5v.01"/></svg>',
  inbox: '<svg viewBox="0 0 24 24"><path d="M4 13l2.5-8h11L20 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M4 13h5l1 2h4l1-2h5"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
  flag: '<svg viewBox="0 0 24 24"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>',
};

/* ───────── datos ───────── */
let DB = { temas: [], q: [] }, EX = {}, BYID = new Map();

async function loadData() {
  const [d, e] = await Promise.all([
    fetch('data/questions.json').then(r => r.json()),
    fetch('data/explicaciones.json').then(r => r.ok ? r.json() : {}).catch(() => ({})),
  ]);
  DB = d; EX = e || {};
  DB.q.forEach(q => BYID.set(q.id, q));
  DB.temaMap = new Map(DB.temas.map(t => [t.n, t]));
}
const tema = n => DB.temaMap.get(n) || { n, t: 'Tema ' + n, short: 'Tema ' + n, c: '#888' };

/* ───────── estado persistente ───────── */
const KEY = 'psicobio.v1';
const S = (() => {
  let st;
  try { st = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { st = {}; }
  st.h ??= {};      // historial por pregunta: {n, ok, last, lastOk}
  st.marks ??= [];  // marcadas
  st.exams ??= [];  // historial de simulacros
  st.prefs ??= { order: 'pending', exam: { n: 30, temas: [], timer: true, officialOnly: false } };
  return st;
})();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
function record(qid, ok) {
  const h = S.h[qid] ??= { n: 0, ok: 0 };
  h.n++; if (ok) h.ok++; h.last = Date.now(); h.lastOk = ok; save();
}
const isMarked = id => S.marks.includes(id);
function toggleMark(id) { S.marks = isMarked(id) ? S.marks.filter(x => x !== id) : [...S.marks, id]; save(); return isMarked(id); }
const mastered = id => { const h = S.h[id]; return h && h.lastOk && h.ok >= 1; };

/* ───────── utilidades ───────── */
function shuffle(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2200); }
const convShort = c => ({ Febrero: 'Feb', Junio: 'Jun', Septiembre: 'Sep' }[c] || c);
function sourceLabel(q) { return `${convShort(q.c)} ${q.y}`; }
function md(s) { // mini‑markdown para explicaciones
  return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>')
    .split(/\n{2,}/).map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
}
function setTitle(t = '') { $('#topTitle').textContent = t; $('#topbar').classList.toggle('has-title', !!t); }
function setTab(name) { $$('#tabbar a').forEach(a => a.classList.toggle('on', a.dataset.tab === name)); }
function focusMode(on) { document.body.classList.toggle('focus-mode', !!on); }
function backTo(hash) { const b = $('#backBtn'); if (hash) { b.hidden = false; b.onclick = () => location.hash = hash; } else b.hidden = true; }

/* ───────── router ───────── */
let cleanup = null;
const routes = {
  '': viewHome, 'temas': viewTemas, 'tema': viewTema, 'practica': viewPractice,
  'examen': viewExamSetup, 'simulacro': viewExamRun, 'resultado': viewExamResult,
  'repaso': viewReview, 'buscar': viewSearch, 'ajustes': viewSettings,
};
function route() {
  if (cleanup) { cleanup(); cleanup = null; }
  const [path, qs] = location.hash.replace(/^#\/?/, '').split('?');
  const [name, ...rest] = path.split('/');
  const params = Object.fromEntries(new URLSearchParams(qs || ''));
  const fn = routes[name] || viewHome;
  focusMode(false); backTo(null); setTitle('');
  const v = $('#view');
  v.innerHTML = '';
  fn(v, rest, params);
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);
window.addEventListener('scroll', () => $('#topbar').classList.toggle('scrolled', scrollY > 4), { passive: true });

/* ───────── INICIO ───────── */
function viewHome(v) {
  setTab('home');
  const total = DB.q.length;
  const seen = DB.q.filter(q => S.h[q.id]).length;
  const dom = DB.q.filter(q => mastered(q.id)).length;
  const pct = total ? Math.round(dom / total * 100) : 0;
  const wrong = DB.q.filter(q => S.h[q.id] && !S.h[q.id].lastOk).length;
  const last = S.exams[S.exams.length - 1];
  const hour = new Date().getHours();
  const hi = hour < 6 ? 'Buenas noches' : hour < 14 ? 'Buenos días' : hour < 21 ? 'Buenas tardes' : 'Buenas noches';
  v.innerHTML = `
  <section class="hero">
    <div>
      <div class="eyebrow">Fundamentos de Psicobiología</div>
      <h1 class="h-display" style="margin-top:8px">${hi}, Yoli</h1>
      <p class="lede">${total.toLocaleString('es')} preguntas de examen, ordenadas por tema y con su explicación.</p>
    </div>
    <div class="ring" style="--p:${pct}" title="Preguntas dominadas"><div><b>${pct}%</b><small>dominado</small></div></div>
  </section>
  <div class="stats">
    <div class="card stat"><b>${seen.toLocaleString('es')}</b><span>vistas</span></div>
    <div class="card stat"><b>${dom.toLocaleString('es')}</b><span>acertadas</span></div>
    <div class="card stat"><b>${last ? last.score.toFixed(1).replace('.', ',') : '—'}</b><span>último simulacro</span></div>
  </div>
  <div class="actions">
    <a class="card action feature" href="#/examen"><span class="ico">${ICON.clock}</span><div><h3>Simulacro de examen</h3><p>Preguntas al azar, nota con penalización</p></div><span class="chev">${ICON.chevR}</span></a>
    <a class="card action" href="#/temas"><span class="ico">${ICON.layers}</span><div><h3>Estudiar por temas</h3><p>Los 14 temas del manual</p></div><span class="chev">${ICON.chevR}</span></a>
    <a class="card action" href="#/practica?modo=mix" style="--tint:var(--ok-soft);--tint-ink:var(--ok)"><span class="ico">${ICON.shuffle}</span><div><h3>Práctica libre</h3><p>Prioriza las que aún no has visto</p></div><span class="chev">${ICON.chevR}</span></a>
    <a class="card action" href="#/repaso" style="--tint:var(--bad-soft);--tint-ink:var(--bad)"><span class="ico">${ICON.redo}</span><div><h3>Repasar falladas</h3><p>${wrong ? wrong + ' pendientes de repaso' : 'Aquí aparecerán tus fallos'}</p></div><span class="chev">${ICON.chevR}</span></a>
  </div>
  <p class="footer-note">Hecho con cariño para Yoli · <a href="#/ajustes">Ajustes y copia de seguridad</a></p>`;
}

/* ───────── TEMAS ───────── */
function temaStats(n) {
  const qs = DB.q.filter(q => q.t === n);
  const dom = qs.filter(q => mastered(q.id)).length;
  const seen = qs.filter(q => S.h[q.id]).length;
  return { total: qs.length, dom, seen, pct: qs.length ? Math.round(dom / qs.length * 100) : 0 };
}
function temaRow(t) {
  const s = temaStats(t.n);
  return `<a class="card tema" href="#/tema/${t.n}" style="--c:${t.c}">
    <span class="num">${t.n}</span>
    <div><h3>${esc(t.t)}</h3><div class="meta"><span>${s.total} preguntas</span><div class="progress"><i style="width:${s.pct}%"></i></div></div></div>
    <span class="pct">${s.pct}%</span></a>`;
}
function viewTemas(v) {
  setTab('temas'); setTitle('Temas');
  const p1 = DB.temas.filter(t => t.parcial === 1), p2 = DB.temas.filter(t => t.parcial === 2);
  v.innerHTML = `
  <h1 class="h-display" style="margin-top:14px">Temas</h1>
  <p class="lede">Cada tema corresponde a un capítulo del manual.</p>
  <div class="parcial-head"><h2 style="font-size:20px">Primer parcial</h2><span class="muted small">Temas 1–7</span></div>
  <div class="temas">${p1.map(temaRow).join('')}</div>
  <div class="parcial-head"><h2 style="font-size:20px">Segundo parcial</h2><span class="muted small">Temas 8–14</span></div>
  <div class="temas">${p2.map(temaRow).join('')}</div>`;
}

function viewTema(v, [n]) {
  n = +n; const t = tema(n); const s = temaStats(n);
  setTab('temas'); setTitle(t.short); backTo('#/temas');
  const qs = DB.q.filter(q => q.t === n);
  const secs = {};
  qs.forEach(q => { if (q.ref?.sec) secs[q.ref.sec] = (secs[q.ref.sec] || 0) + 1; });
  const secList = Object.entries(secs).sort((a, b) => b[1] - a[1]).slice(0, 18);
  const orderSeg = S.prefs.order;
  v.innerHTML = `
  <div style="--c:${t.c};margin-top:14px">
    <div class="eyebrow" style="color:${t.c}">Tema ${n} · ${t.parcial === 1 ? 'Primer' : 'Segundo'} parcial</div>
    <h1 class="h-display" style="margin-top:8px">${esc(t.t)}</h1>
    <p class="lede">${s.total} preguntas · ${s.seen} vistas · ${s.dom} acertadas</p>
    <div class="progress mt" style="--c:${t.c}"><i style="width:${s.pct}%"></i></div>
  </div>
  <h2 class="h-section">¿Cómo quieres practicar?</h2>
  <div class="card sheet">
    <div class="field-label">Orden</div>
    <div class="seg" id="ord">
      <button data-o="pending" class="${orderSeg === 'pending' ? 'on' : ''}">No vistas primero</button>
      <button data-o="random" class="${orderSeg === 'random' ? 'on' : ''}">Aleatorio</button>
      <button data-o="year" class="${orderSeg === 'year' ? 'on' : ''}">Por año</button>
    </div>
  </div>
  ${secList.length ? `<h2 class="h-section">Por concepto</h2><div class="concepts">${secList.map(([k, c]) => `<button data-sec="${esc(k)}">${esc(k)} <span class="muted">· ${c}</span></button>`).join('')}</div>` : ''}
  <div class="sticky-cta"><a class="btn primary" id="go">${ICON.play} Empezar con el tema ${n}</a></div>`;
  $('#ord', v).onclick = e => { const b = e.target.closest('button'); if (!b) return; S.prefs.order = b.dataset.o; save(); $$('#ord button', v).forEach(x => x.classList.toggle('on', x === b)); };
  $('#go', v).onclick = () => location.hash = `#/practica?t=${n}&o=${S.prefs.order}`;
  $$('[data-sec]', v).forEach(b => b.onclick = () => location.hash = `#/practica?t=${n}&sec=${encodeURIComponent(b.dataset.sec)}&o=${S.prefs.order}`);
}

/* ───────── PRÁCTICA ───────── */
function orderQs(qs, o) {
  if (o === 'random') return shuffle(qs);
  if (o === 'year') return [...qs].sort((a, b) => a.y - b.y || a.id.localeCompare(b.id));
  // pendientes primero: no vistas → falladas → resto, cada grupo barajado
  const nv = [], wr = [], ok = [];
  qs.forEach(q => { const h = S.h[q.id]; (!h ? nv : !h.lastOk ? wr : ok).push(q); });
  return [...shuffle(nv), ...shuffle(wr), ...shuffle(ok)];
}
function viewPractice(v, _, p) {
  let qs = DB.q, title = 'Práctica';
  if (p.t) { qs = qs.filter(q => q.t === +p.t); title = tema(+p.t).short; backTo(`#/tema/${p.t}`); }
  if (p.sec) { qs = qs.filter(q => q.ref?.sec === p.sec); title = p.sec; }
  if (p.ids) { const ids = p.ids.split(','); qs = ids.map(id => BYID.get(id)).filter(Boolean); title = p.title || 'Selección'; }
  if (p.modo === 'falladas') { qs = DB.q.filter(q => S.h[q.id] && !S.h[q.id].lastOk); title = 'Falladas'; backTo('#/repaso'); }
  if (p.modo === 'marcadas') { qs = DB.q.filter(q => isMarked(q.id)); title = 'Marcadas'; backTo('#/repaso'); }
  if (!p.ids) qs = orderQs(qs, p.o || (p.modo ? 'random' : 'pending'));
  setTab(p.modo === 'falladas' || p.modo === 'marcadas' ? 'repaso' : 'temas');
  if (!qs.length) { v.innerHTML = `<div class="empty">${ICON.inbox}<p>No hay preguntas aquí todavía.</p></div>`; return; }
  focusMode(true); setTitle(title);
  const session = { qs, i: +(p.i || 0), picks: {}, revealed: {} };
  const render = () => renderQuestion(v, session, { mode: 'practice' });
  render();
  const onKey = e => keyNav(e, session, render, v);
  document.addEventListener('keydown', onKey);
  const sw = swipe(v, dir => { const ni = session.i + dir; if (ni >= 0 && ni < qs.length) { session.i = ni; render(); } });
  cleanup = () => { document.removeEventListener('keydown', onKey); sw(); $('.qnav')?.remove(); };
}

function figureHTML(q) {
  if (!q.img) return q.fig ? `<div class="fig-missing">${ICON.alert}<span>Esta pregunta se apoya en una figura del examen original que no se pudo recuperar.</span></div>` : '';
  return `<figure class="fig" data-zoom="img/${esc(q.img)}"><img src="img/${esc(q.img)}" alt="Figura de la pregunta" loading="lazy"><figcaption>${ICON.zoom} Ampliar</figcaption></figure>`;
}
function metaChips(q) {
  const t = tema(q.t);
  const src = q.s === 'oficial' ? '<span class="chip ok">Clave oficial</span>' : q.s === 'revisar' ? '<span class="chip warn">Revisada con el libro</span>' : '';
  return `<span class="chip" style="--c:${t.c}"><i class="dot"></i>Tema ${q.t}</span><span class="chip">${sourceLabel(q)}</span>${q.ap > 1 ? `<span class="chip brand">Sale ${q.ap} veces</span>` : ''}${src}`;
}
function explainHTML(q) {
  const ex = EX[q.id] || q.ex;
  const ref = q.ref;
  const refHTML = ref ? `<div class="bookref">${ICON.book}<div><b>Manual · Capítulo ${ref.cap}${ref.pg ? `, página ${ref.pg}` : ''}</b><span>${esc(ref.sec || tema(q.t).t)}</span></div></div>` : '';
  const srcNote = q.s === 'oficial' ? 'Respuesta según la plantilla oficial publicada por el equipo docente.' : 'Este examen no tiene plantilla oficial: la respuesta está razonada con el manual.';
  return `<details class="explain" id="exp"><summary><span class="ico">${ICON.bulb}</span>¿Por qué es la ${LET[q.a] || ''}?<span class="chev">${ICON.chevD}</span></summary>
    <div class="explain-body">${ex ? md(ex) : `<p class="pending">La explicación detallada de esta pregunta se está redactando. Mientras tanto, la referencia al manual te lleva a la página exacta.</p>`}${refHTML}<div class="src-note">${ICON.flag}${srcNote}</div></div></details>`;
}

function renderQuestion(v, session, { mode }) {
  const q = session.qs[session.i];
  const t = tema(q.t);
  const pick = session.picks[q.id];
  const shown = mode === 'practice' ? session.revealed[q.id] : mode === 'review';
  const n = session.qs.length;
  const optsHTML = q.o.map((o, k) => {
    let cls = 'opt', res = '';
    if (shown) {
      if (k === q.a) { cls += ' correct'; res = ICON.check; }
      else if (k === pick) { cls += ' wrong'; res = ICON.x; }
    } else if (k === pick) cls += ' sel';
    return `<button class="${cls}" data-k="${k}" ${shown ? 'aria-disabled="true"' : ''}><span class="k">${LET[k]}</span><span class="t">${esc(o)}</span><span class="res">${res}</span></button>`;
  }).join('');
  let verdict = '';
  if (shown && mode === 'practice') {
    if (pick == null) verdict = `<div class="verdict neutral">${ICON.bulb} La correcta es la ${LET[q.a]}</div>`;
    else if (pick === q.a) verdict = `<div class="verdict ok">${ICON.check} ¡Correcto! <span>${encourage()}</span></div>`;
    else verdict = `<div class="verdict bad">${ICON.x} No es esa · <span>la correcta es la ${LET[q.a]}</span></div>`;
  }
  if (mode === 'review') {
    verdict = pick == null ? `<div class="verdict neutral">Sin responder · la correcta es la ${LET[q.a]}</div>` : pick === q.a ? `<div class="verdict ok">${ICON.check} Acertaste</div>` : `<div class="verdict bad">${ICON.x} Marcaste la ${LET[pick]} · <span>la correcta es la ${LET[q.a]}</span></div>`;
  }
  v.innerHTML = `
  <div class="qhead"><span class="qcount">${session.i + 1} / ${n}</span><div class="qbar"><i style="width:${(session.i + 1) / n * 100}%"></i></div>${mode === 'exam' ? `<span class="timer" id="timer">${ICON.clock}<span></span></span>` : ''}</div>
  <article class="card qcard" style="--c:${t.c}">
    <div class="qmeta">${metaChips(q)}</div>
    <button class="icon-btn mark-btn ${isMarked(q.id) ? 'on' : ''}" id="markBtn" aria-label="Marcar para repasar" title="Marcar para repasar">${ICON.bookmark}</button>
    <h2 class="qtext">${esc(q.q)}</h2>
    ${figureHTML(q)}
    <div class="opts ${shown ? 'revealed' : ''}" id="opts">${optsHTML}</div>
    ${verdict}
    ${shown ? explainHTML(q) : ''}
  </article>
  ${mode === 'exam' ? `<div class="card sheet mt"><div class="field-label">Navegación</div><div class="grid-nav" id="gridnav">${session.qs.map((x, i) => `<button data-i="${i}" class="${session.picks[x.id] != null ? 'answered' : ''} ${i === session.i ? 'current' : ''}">${i + 1}</button>`).join('')}</div></div>` : ''}
  ${mode === 'review' ? `<div class="card sheet mt"><div class="field-label">Preguntas del simulacro</div><div class="grid-nav" id="gridnav">${session.qs.map((x, i) => { const pk = session.picks[x.id]; return `<button data-i="${i}" class="${pk == null ? '' : pk === x.a ? 'ok' : 'bad'} ${i === session.i ? 'current' : ''}">${i + 1}</button>`; }).join('')}</div></div>` : ''}
  <p class="kbd-hint"><kbd>A</kbd>–<kbd>D</kbd> elegir · <kbd>Enter</kbd> comprobar · <kbd>E</kbd> explicación · <kbd>←</kbd><kbd>→</kbd> moverse</p>`;

  // barra inferior
  $('.qnav')?.remove();
  const nav = document.createElement('div');
  nav.className = 'qnav';
  let mainBtn;
  if (mode === 'practice') mainBtn = shown ? `<button class="btn primary" id="mainBtn">${session.i + 1 < n ? 'Siguiente' : 'Terminar'}</button>`
    : pick != null ? `<button class="btn primary" id="mainBtn">Comprobar</button>` : `<button class="btn soft" id="mainBtn">Desvelar respuesta</button>`;
  else if (mode === 'exam') mainBtn = session.i + 1 < n ? `<button class="btn primary" id="mainBtn">Siguiente</button>` : `<button class="btn primary" id="mainBtn">Entregar examen</button>`;
  else mainBtn = `<button class="btn primary" id="mainBtn">${session.i + 1 < n ? 'Siguiente' : 'Volver al resultado'}</button>`;
  nav.innerHTML = `<div class="qnav-inner"><button class="btn sq" id="prevBtn" aria-label="Anterior" ${session.i === 0 ? 'disabled' : ''}>${ICON.chevL}</button>${mainBtn}<button class="btn sq" id="nextBtn" aria-label="Siguiente" ${session.i + 1 >= n ? 'disabled' : ''}>${ICON.chevR}</button></div>`;
  document.body.appendChild(nav);

  const go = d => { session.i = Math.max(0, Math.min(n - 1, session.i + d)); renderQuestion(v, session, { mode }); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  $('#prevBtn').onclick = () => go(-1);
  $('#nextBtn').onclick = () => go(1);
  $('#markBtn', v).onclick = e => { const on = toggleMark(q.id); e.currentTarget.classList.toggle('on', on); toast(on ? 'Marcada para repasar' : 'Quitada de marcadas'); };
  $$('[data-zoom]', v).forEach(f => f.onclick = () => openLightbox(f.dataset.zoom));
  $$('#gridnav button', v).forEach(b => b.onclick = () => { session.i = +b.dataset.i; renderQuestion(v, session, { mode }); });

  if (!shown) $$('#opts .opt', v).forEach(b => b.onclick = () => {
    const k = +b.dataset.k;
    session.picks[q.id] = session.picks[q.id] === k && mode === 'exam' ? undefined : k;
    if (mode === 'exam') { session.onPick?.(); }
    renderQuestion(v, session, { mode });
  });
  $('#mainBtn').onclick = () => {
    if (mode === 'practice') {
      if (!shown) { session.revealed[q.id] = true; if (pick != null) record(q.id, pick === q.a); renderQuestion(v, session, { mode }); if (pick == null) setTimeout(() => $('#exp')?.setAttribute('open', ''), 50); }
      else if (session.i + 1 < n) go(1);
      else finishPractice(session);
    } else if (mode === 'exam') { session.i + 1 < n ? go(1) : session.finish(); }
    else { session.i + 1 < n ? go(1) : history.back(); }
  };
  const exp = $('#exp', v);
  if (exp && shown && mode === 'practice' && pick !== q.a && pick != null) exp.open = true;
  session.afterRender?.();
}
const encourage = (() => { const m = ['Muy bien.', 'Eso es.', 'Perfecto.', 'Bien visto.', '¡Así se hace!', 'Exacto.']; return () => m[Math.random() * m.length | 0]; })();
function finishPractice(s) {
  const done = s.qs.filter(q => s.revealed[q.id] && s.picks[q.id] != null);
  const ok = done.filter(q => s.picks[q.id] === q.a).length;
  toast(done.length ? `Sesión terminada: ${ok}/${done.length} aciertos` : 'Sesión terminada');
  history.back();
}
function keyNav(e, session, render, v) {
  if (e.target.matches('input,textarea')) return;
  const k = e.key.toUpperCase();
  if (['A', 'B', 'C', 'D', '1', '2', '3', '4'].includes(k)) { const i = isNaN(+k) ? LET.indexOf(k) : +k - 1; $$('#opts .opt', v)[i]?.click(); }
  else if (e.key === 'Enter') $('#mainBtn')?.click();
  else if (e.key === 'ArrowRight') $('#nextBtn')?.click();
  else if (e.key === 'ArrowLeft') $('#prevBtn')?.click();
  else if (k === 'E') { const d = $('#exp', v); if (d) d.open = !d.open; }
}
function swipe(el, cb) {
  let x0 = null, y0 = 0, t0 = 0;
  const s = e => { if (e.touches.length !== 1 || e.target.closest('.fig')) return; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now(); };
  const en = e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8 && Date.now() - t0 < 600) cb(dx < 0 ? 1 : -1); x0 = null; };
  el.addEventListener('touchstart', s, { passive: true }); el.addEventListener('touchend', en, { passive: true });
  return () => { el.removeEventListener('touchstart', s); el.removeEventListener('touchend', en); };
}

/* ───────── SIMULACRO ───────── */
function viewExamSetup(v) {
  setTab('examen'); setTitle('Simulacro');
  const pr = S.prefs.exam;
  const sel = new Set(pr.temas);
  v.innerHTML = `
  <h1 class="h-display" style="margin-top:14px">Simulacro de examen</h1>
  <p class="lede">Como el examen real: sin ver las respuestas hasta entregar. Cada error resta un tercio de acierto.</p>
  <div class="card sheet mt-l">
    <div class="field-label">Número de preguntas <output id="nOut">${pr.n}</output></div>
    <input type="range" id="nRange" min="5" max="100" step="5" value="${pr.n}">
    <div class="presets" id="presets">${[10, 20, 30, 50].map(x => `<button data-n="${x}" class="${x === pr.n ? 'on' : ''}">${x}</button>`).join('')}</div>
  </div>
  <div class="card sheet">
    <div class="field-label">Temas <span class="muted small" id="selInfo"></span></div>
    <div class="seg" id="parc" style="margin-bottom:12px"><button data-p="0">Todos</button><button data-p="1">1.er parcial</button><button data-p="2">2.º parcial</button></div>
    <div class="tema-picks" id="picks">${DB.temas.map(t => `<button data-t="${t.n}" style="--c:${t.c}"><i>${t.n}</i>${esc(t.short)}</button>`).join('')}</div>
  </div>
  <div class="card list" style="margin-top:12px">
    <label class="toggle"><span><b>Cronómetro</b><br><span class="muted small">3 minutos por pregunta, como en la UNED</span></span><input type="checkbox" id="timerChk" ${pr.timer ? 'checked' : ''}></label>
    <label class="toggle"><span><b>Solo preguntas con clave oficial</b><br><span class="muted small">Excluye las razonadas sin plantilla</span></span><input type="checkbox" id="offChk" ${pr.officialOnly ? 'checked' : ''}></label>
  </div>
  ${S.exams.length ? `<h2 class="h-section">Tus últimos simulacros</h2><div class="card list">${S.exams.slice(-5).reverse().map(x => `<div class="toggle" style="cursor:default"><span>${new Date(x.ts).toLocaleDateString('es', { day: 'numeric', month: 'short' })} · ${x.n} preguntas</span><b style="font-family:var(--serif);font-size:18px">${x.score.toFixed(2).replace('.', ',')}</b></div>`).join('')}</div>` : ''}
  <div class="sticky-cta"><button class="btn primary" id="startBtn">${ICON.play} Empezar simulacro</button></div>`;
  const nR = $('#nRange', v), nO = $('#nOut', v);
  const pool = () => DB.q.filter(q => (!sel.size || sel.has(q.t)) && (!pr.officialOnly || q.s === 'oficial'));
  const refresh = () => {
    $$('#picks button', v).forEach(b => b.classList.toggle('on', sel.has(+b.dataset.t)));
    const p1 = DB.temas.filter(t => t.parcial === 1).map(t => t.n), p2 = DB.temas.filter(t => t.parcial === 2).map(t => t.n);
    const eq = a => a.length === sel.size && a.every(x => sel.has(x));
    $$('#parc button', v).forEach(b => b.classList.toggle('on', b.dataset.p === '0' ? !sel.size : eq(b.dataset.p === '1' ? p1 : p2)));
    const n = pool().length;
    $('#selInfo', v).textContent = `${n.toLocaleString('es')} disponibles`;
    $('#startBtn', v).disabled = n === 0;
    pr.temas = [...sel]; save();
  };
  const setN = x => { pr.n = +x; nR.value = x; nO.textContent = x; $$('#presets button', v).forEach(b => b.classList.toggle('on', +b.dataset.n === pr.n)); save(); };
  nR.oninput = () => setN(nR.value);
  $('#presets', v).onclick = e => { const b = e.target.closest('button'); if (b) setN(b.dataset.n); };
  $('#picks', v).onclick = e => { const b = e.target.closest('button'); if (!b) return; const t = +b.dataset.t; sel.has(t) ? sel.delete(t) : sel.add(t); refresh(); };
  $('#parc', v).onclick = e => { const b = e.target.closest('button'); if (!b) return; sel.clear(); if (b.dataset.p !== '0') DB.temas.filter(t => t.parcial === +b.dataset.p).forEach(t => sel.add(t.n)); refresh(); };
  $('#timerChk', v).onchange = e => { pr.timer = e.target.checked; save(); };
  $('#offChk', v).onchange = e => { pr.officialOnly = e.target.checked; refresh(); };
  $('#startBtn', v).onclick = () => {
    const qs = shuffle(pool()).slice(0, pr.n);
    sessionStorage.setItem('psb.exam', JSON.stringify({ ids: qs.map(q => q.id), picks: {}, start: Date.now(), limit: pr.timer ? qs.length * 180 : 0 }));
    location.hash = '#/simulacro';
  };
  refresh();
}
function viewExamRun(v) {
  let ex; try { ex = JSON.parse(sessionStorage.getItem('psb.exam')); } catch {}
  if (!ex || ex.done) { location.hash = '#/examen'; return; }
  setTab('examen'); setTitle('Simulacro en curso'); focusMode(true);
  const session = { qs: ex.ids.map(id => BYID.get(id)).filter(Boolean), i: ex.i || 0, picks: ex.picks };
  const persist = () => { ex.picks = session.picks; ex.i = session.i; sessionStorage.setItem('psb.exam', JSON.stringify(ex)); };
  session.onPick = persist;
  session.finish = () => {
    const unanswered = session.qs.filter(q => session.picks[q.id] == null).length;
    if (unanswered && !confirm(`Te quedan ${unanswered} sin responder. ¿Entregar igualmente?`)) return;
    finishExam(ex, session);
  };
  let tick;
  session.afterRender = () => {
    persist();
    if (!ex.limit) { $('#timer')?.remove(); return; }
    const upd = () => {
      const left = ex.limit - Math.floor((Date.now() - ex.start) / 1000);
      const el = $('#timer span'); if (!el) return;
      if (left <= 0) { clearInterval(tick); toast('Se acabó el tiempo'); finishExam(ex, session); return; }
      el.textContent = `${String(left / 60 | 0).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
      $('#timer').classList.toggle('low', left < 300);
    };
    clearInterval(tick); upd(); tick = setInterval(upd, 1000);
  };
  renderQuestion(v, session, { mode: 'exam' });
  const onKey = e => keyNav(e, session, null, v);
  document.addEventListener('keydown', onKey);
  const sw = swipe(v, d => { const ni = session.i + d; if (ni >= 0 && ni < session.qs.length) { session.i = ni; renderQuestion(v, session, { mode: 'exam' }); } });
  cleanup = () => { clearInterval(tick); document.removeEventListener('keydown', onKey); sw(); $('.qnav')?.remove(); };
}
function finishExam(ex, session) {
  let ok = 0, bad = 0;
  session.qs.forEach(q => { const p = session.picks[q.id]; if (p == null) return; const r = p === q.a; r ? ok++ : bad++; record(q.id, r); });
  const n = session.qs.length;
  const score = Math.max(0, (ok - bad / 3) / n * 10);
  ex.done = true; ex.result = { ok, bad, n, score, secs: Math.floor((Date.now() - ex.start) / 1000) };
  sessionStorage.setItem('psb.exam', JSON.stringify(ex));
  S.exams.push({ ts: Date.now(), n, ok, bad, score }); S.exams = S.exams.slice(-50); save();
  location.hash = '#/resultado';
}
function viewExamResult(v, _, p) {
  let ex; try { ex = JSON.parse(sessionStorage.getItem('psb.exam')); } catch {}
  if (!ex?.result) { location.hash = '#/examen'; return; }
  setTab('examen'); setTitle('Resultado');
  const qs = ex.ids.map(id => BYID.get(id)).filter(Boolean);
  if (p.ver != null) { // revisión de una pregunta
    focusMode(true); backTo('#/resultado');
    const session = { qs, i: +p.ver, picks: ex.picks };
    renderQuestion(v, session, { mode: 'review' });
    const onKey = e => keyNav(e, session, null, v);
    document.addEventListener('keydown', onKey);
    cleanup = () => { document.removeEventListener('keydown', onKey); $('.qnav')?.remove(); };
    return;
  }
  const r = ex.result, skip = r.n - r.ok - r.bad;
  const msg = r.score >= 9 ? '¡Sobresaliente!' : r.score >= 7 ? '¡Notable!' : r.score >= 5 ? 'Aprobado' : 'A seguir practicando';
  const wrongIds = qs.filter(q => ex.picks[q.id] != null && ex.picks[q.id] !== q.a).map(q => q.id);
  v.innerHTML = `
  <div class="card score mt" style="background:linear-gradient(180deg,var(--brand-soft),var(--surface) 70%)">
    <div class="eyebrow">${msg}</div>
    <div class="big" style="margin-top:12px">${r.score.toFixed(2).replace('.', ',')}<small> / 10</small></div>
    <div class="score-row"><div class="ok"><b>${r.ok}</b>aciertos</div><div class="bad"><b>${r.bad}</b>errores</div><div><b>${skip}</b>en blanco</div><div><b>${Math.round(r.secs / 60)}′</b>tiempo</div></div>
  </div>
  <div class="row wrap mt">
    <a class="btn primary" href="#/examen" style="flex:1">${ICON.redo} Otro simulacro</a>
    ${wrongIds.length ? `<a class="btn soft" style="flex:1" href="#/practica?ids=${wrongIds.join(',')}&title=Fallos del simulacro">Repasar mis ${wrongIds.length} fallos</a>` : ''}
  </div>
  <h2 class="h-section">Revisión</h2>
  <p class="muted small" style="margin-top:-6px">Toca una pregunta para ver la respuesta correcta y la explicación.</p>
  <div class="card list">${qs.map((q, i) => { const pk = ex.picks[q.id]; const st = pk == null ? 'skip' : pk === q.a ? 'ok' : 'bad'; return `<button class="review-item" data-i="${i}"><span class="n">${i + 1}</span><p>${esc(q.q)}</p><span class="badge ${st}">${st === 'ok' ? ICON.check : st === 'bad' ? ICON.x : '–'}</span></button>`; }).join('')}</div>`;
  $$('.review-item', v).forEach(b => b.onclick = () => location.hash = `#/resultado?ver=${b.dataset.i}`);
}

/* ───────── REPASO ───────── */
function viewReview(v) {
  setTab('repaso'); setTitle('Repaso');
  const wrong = DB.q.filter(q => S.h[q.id] && !S.h[q.id].lastOk);
  const marks = DB.q.filter(q => isMarked(q.id));
  const byT = {};
  wrong.forEach(q => byT[q.t] = (byT[q.t] || 0) + 1);
  v.innerHTML = `
  <h1 class="h-display" style="margin-top:14px">Repaso</h1>
  <p class="lede">Lo que más te conviene volver a mirar.</p>
  <div class="actions">
    <a class="card action" href="#/practica?modo=falladas" style="--tint:var(--bad-soft);--tint-ink:var(--bad)"><span class="ico">${ICON.redo}</span><div><h3>Falladas</h3><p>${wrong.length ? `${wrong.length} preguntas cuya última respuesta fue incorrecta` : 'Ninguna por ahora 🎉'}</p></div><span class="chev">${ICON.chevR}</span></a>
    <a class="card action" href="#/practica?modo=marcadas" style="--tint:var(--warn-soft);--tint-ink:var(--warn)"><span class="ico">${ICON.bookmark}</span><div><h3>Marcadas</h3><p>${marks.length ? `${marks.length} guardadas con el marcador` : 'Usa el marcador de cada pregunta'}</p></div><span class="chev">${ICON.chevR}</span></a>
  </div>
  ${Object.keys(byT).length ? `<h2 class="h-section">Fallos por tema</h2><div class="temas">${Object.entries(byT).sort((a, b) => b[1] - a[1]).map(([n, c]) => { const t = tema(+n); return `<a class="card tema" style="--c:${t.c}" href="#/practica?ids=${wrong.filter(q => q.t === +n).map(q => q.id).join(',')}&title=${encodeURIComponent('Fallos · ' + t.short)}"><span class="num">${n}</span><div><h3>${esc(t.t)}</h3><div class="meta">${c} por repasar</div></div><span class="chev muted">${ICON.chevR}</span></a>`; }).join('')}</div>` : ''}`;
}

/* ───────── BUSCAR ───────── */
function viewSearch(v) {
  setTab(''); setTitle('Buscar'); backTo('#/');
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  if (!DB._idx) DB._idx = DB.q.map(q => norm(q.q + ' ' + q.o.join(' ') + ' ' + (q.ref?.sec || '')));
  const secs = {}; DB.q.forEach(q => { if (q.ref?.sec) secs[q.ref.sec] = (secs[q.ref.sec] || 0) + 1; });
  const top = Object.entries(secs).sort((a, b) => b[1] - a[1]).slice(0, 24);
  v.innerHTML = `
  <div class="search">${ICON.search}<input id="sq" type="search" placeholder="Busca un concepto: sinapsis, heredabilidad, cerebelo…" autocomplete="off" enterkeyhint="search"></div>
  <div id="res"><h2 class="h-section" style="margin-top:8px">Conceptos frecuentes</h2><div class="concepts">${top.map(([k, c]) => `<button data-sec="${esc(k)}">${esc(k)} <span class="muted">· ${c}</span></button>`).join('')}</div></div>`;
  const inp = $('#sq', v); setTimeout(() => inp.focus(), 50);
  $$('[data-sec]', v).forEach(b => b.onclick = () => { inp.value = b.dataset.sec; run(); });
  let hits = [];
  const run = () => {
    const raw = inp.value.trim(); const terms = norm(raw).split(/\s+/).filter(x => x.length > 1);
    if (!terms.length) return;
    hits = DB.q.filter((q, i) => terms.every(t => DB._idx[i].includes(t)));
    const re = new RegExp('(' + raw.split(/\s+/).filter(x => x.length > 1).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi');
    $('#res', v).innerHTML = `<div class="row" style="margin:4px 2px 12px"><span class="muted small"><b>${hits.length}</b> preguntas</span><span class="spacer"></span>${hits.length ? `<a class="btn soft" style="min-height:40px" href="#/practica?ids=${hits.slice(0, 300).map(q => q.id).join(',')}&title=${encodeURIComponent(raw)}">${ICON.play} Practicar estas</a>` : ''}</div>
      <div class="card list">${hits.slice(0, 60).map(q => `<a class="result" href="#/practica?ids=${q.id}&title=${encodeURIComponent(raw)}"><div class="row wrap"><span class="chip" style="--c:${tema(q.t).c}"><i class="dot"></i>Tema ${q.t}</span><span class="chip">${sourceLabel(q)}</span></div><p>${esc(q.q).replace(re, '<mark>$1</mark>')}</p></a>`).join('') || `<div class="empty">${ICON.search}<p>Sin resultados</p></div>`}</div>`;
  };
  let tmr; inp.oninput = () => { clearTimeout(tmr); tmr = setTimeout(run, 180); };
}

/* ───────── AJUSTES ───────── */
function viewSettings(v) {
  setTab(''); setTitle('Ajustes'); backTo('#/');
  const n = Object.keys(S.h).length;
  v.innerHTML = `
  <h1 class="h-display" style="margin-top:14px">Ajustes</h1>
  <h2 class="h-section">Tu progreso</h2>
  <p class="muted" style="margin-top:-4px">Se guarda en este dispositivo. Para pasarlo del iPhone al Mac (o al revés), exporta aquí y abre el archivo en el otro con «Importar».</p>
  <div class="row wrap mt"><button class="btn primary" id="exp">Exportar progreso</button><label class="btn"><input type="file" id="imp" accept="application/json" hidden>Importar progreso</label></div>
  <p class="muted small mt">${n} preguntas con historial · ${S.marks.length} marcadas · ${S.exams.length} simulacros</p>
  <h2 class="h-section">Instalar en el iPhone</h2>
  <div class="card sheet"><p style="margin:0">En Safari, toca <b>Compartir</b> → <b>Añadir a pantalla de inicio</b>. Se abrirá a pantalla completa y funcionará sin conexión.</p></div>
  <h2 class="h-section">Empezar de cero</h2>
  <button class="btn" id="reset" style="color:var(--bad)">Borrar mi progreso</button>
  <p class="footer-note">Las preguntas proceden de exámenes de la UNED (Fundamentos de Psicobiología, 2010–2026). Las claves oficiales se indican como tales; el resto se ha razonado con el manual. Si ves un error, márcala y coméntalo.</p>`;
  $('#exp', v).onclick = () => {
    const blob = new Blob([JSON.stringify({ app: 'psicobio', v: 1, date: new Date().toISOString(), data: S })], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `psicobio-progreso-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  };
  $('#imp', v).onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const j = JSON.parse(await f.text()); const d = j.data || j;
      for (const [id, h] of Object.entries(d.h || {})) { const cur = S.h[id]; if (!cur || (h.last || 0) > (cur.last || 0)) S.h[id] = h; }
      S.marks = [...new Set([...S.marks, ...(d.marks || [])])];
      S.exams = [...S.exams, ...(d.exams || [])].sort((a, b) => a.ts - b.ts).filter((x, i, a) => !i || x.ts !== a[i - 1].ts);
      save(); toast('Progreso importado y combinado'); route();
    } catch { toast('Ese archivo no es una copia válida'); }
  };
  $('#reset', v).onclick = () => { if (confirm('¿Seguro? Se borrará todo tu historial en este dispositivo.')) { S.h = {}; S.marks = []; S.exams = []; save(); toast('Progreso borrado'); route(); } };
}

/* ───────── lightbox ───────── */
function openLightbox(src) {
  const lb = $('#lightbox'), img = $('img', lb); let z = 1;
  img.src = src; img.style.transform = ''; lb.hidden = false;
  const close = () => { lb.hidden = true; document.removeEventListener('keydown', k); };
  const k = e => e.key === 'Escape' && close();
  document.addEventListener('keydown', k);
  $('.lb-close', lb).onclick = close;
  lb.onclick = e => { if (e.target === lb || e.target.classList.contains('lb-stage')) close(); };
  lb.onwheel = e => { e.preventDefault(); z = Math.min(4, Math.max(1, z - e.deltaY * .002)); img.style.transform = `scale(${z})`; };
  img.ondblclick = () => { z = z > 1 ? 1 : 2; img.style.transform = `scale(${z})`; };
}

/* ───────── arranque ───────── */
(async function boot() {
  $('#view').innerHTML = '<div class="empty"><p>Cargando preguntas…</p></div>';
  try { await loadData(); } catch (e) { $('#view').innerHTML = `<div class="empty">${ICON.alert}<p>No se pudieron cargar las preguntas. Comprueba la conexión y recarga.</p></div>`; return; }
  route();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
