// CCL v3 · galería y resumen. Necesita i18n_v3.js y ccl_core.js.
// Los datos salen del Apps Script (doGet ?action=gallery / ?action=peers).
// En local, o con ?demo=1, se usan datos INVENTADOS y se avisa en pantalla.
'use strict';

const DEMO = /[?&]demo=1\b/.test(location.search);
const typeName = k => (WORK_TYPES.find(w => w.key === k) || { t: k }).t;
const groupName = k => (GROUP.find(g => g.key === k) || { t: '' }).t;
const monthName = ym => {
  const [y, m] = String(ym).split('-').map(Number);
  return y && m ? new Date(y, m - 1, 1).toLocaleDateString(t('locale'), { month: 'long', year: 'numeric' }) : '';
};
const dayName = d => d ? new Date(d + 'T12:00:00').toLocaleDateString(t('locale'), { day: 'numeric', month: 'long', year: 'numeric' }) : '';

// Datos de ejemplo (deterministas), solo para ver la página sin backend.
function demoRand(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
function demoPoints(n, mx, my, seed) {
  const r = demoRand(seed), g = () => (r() + r() + r() - 1.5) * 1.1, c = v => Math.round(Math.max(0, Math.min(4, v)) * 10) / 10;
  return Array.from({ length: n }, () => [c(mx + g()), c(my + g())]);
}
function demoPeers() {
  const cfg = { written: [64, 1.6, 1.3], maker: [48, 1.0, 2.0], digital: [12, 2.0, 1.2], other: [5, 1.4, 1.5] }, types = {};
  Object.keys(cfg).forEach((k, i) => { const [n, mx, my] = cfg[k]; types[k] = { n, pts: n >= PEER_MIN ? demoPoints(n, mx, my, 97 + i) : [] }; });
  return { min: PEER_MIN, types, demo: true };
}
function demoGallery() {
  const r = demoRand(7), keys = ['written', 'maker', 'digital', 'other'];
  const lv = () => Math.floor(r() * 5);
  const labels = Array.from({ length: 9 }, (_, i) => {
    const wt = keys[i % 4], na = wt === 'written' ? ['C', 'P'] : wt === 'digital' ? ['P'] : [];
    const ai = PHASES.map(p => p.code + (na.includes(p.code) ? '–' : lv())).join(' ');
    const hu = DIMS.map(d => d.code + lv()).join(' ');
    const o = { id: 'CCL-2026-DEMO' + (i + 10), date: '2026-12', worktype: wt, group: i % 3 ? 'solo' : 'group', code: `AI: ${ai} | EXP: ${hu} – v3` };
    if (i === 1) { o.title = 'Ejemplo con título revisado'; o.desc = 'Solo aparece si la persona marcó la casilla y se revisó.'; o.url = 'https://example.org'; }
    return o;
  });
  return { opened: '2026-12-01', labels, total: labels.length, legacy: { n: 136, phaseAbove0: { R: 70, I: 61, D: 52, C: 40, P: 22, O: 88, M: 19, F: 25 } }, demo: true };
}
function load(action, demo) {
  if (DEMO) return Promise.resolve(demo());
  return gsGet(action).then(d => {
    const ok = d && (action === 'gallery' ? Array.isArray(d.labels) : d.types);
    if (ok) return d;
    return IS_LOCAL ? demo() : null;   // en local, el despliegue actual aún no tiene estas acciones
  });
}
const demoNote = d => d && d.demo ? `<p class="pending" style="margin-top:12px">${t('demo.note')}</p>` : '';

// Estado de etiqueta a partir de un registro de la galería.
function stateFrom(rec) {
  const p = parseCode(rec.code);
  if (p.err) return null;
  return { workType: rec.worktype, group: rec.group, na: p.na, ai: p.ai, hu: p.hu, id: rec.id, finalText: '' };
}

// ── GALERÍA (§9) ─────────────────────────────────────────────────
let GAL = null, galFilter = 'all';
function initGallery() {
  const el = document.getElementById('main');
  el.innerHTML = `<div class="kicker">${t('gal.kicker')}</div><h1>${t('gal.h1')}</h1><p class="hint">${t('gal.loading')}</p>`;
  load('gallery', demoGallery).then(d => { GAL = d; renderGallery(); });
}
function renderGallery() {
  const el = document.getElementById('main'), d = GAL;
  if (!d) { el.innerHTML = `<div class="kicker">${t('gal.kicker')}</div><h1>${t('gal.h1')}</h1><p class="hint">${t('gal.error')}</p>`; return; }
  const legacy = d.legacy || { n: 0, phaseAbove0: {} };
  const top = Object.entries(legacy.phaseAbove0 || {}).sort((a, b) => b[1] - a[1]).slice(0, 3)
    .map(([c, n]) => `${phaseName(PHASES.find(p => p.code === c), 'maker').main} (${n})`);
  const shown = d.labels.filter(l => galFilter === 'all' || l.worktype === galFilter);
  el.innerHTML = `
  <div class="kicker">${t('gal.kicker')}</div>
  <h1>${t('gal.h1')}</h1>
  <p class="lead">${d.opened ? t('gal.opened', { date: dayName(d.opened) }) : t('gal.notOpened')} ${t('gal.before', { n: numFmt(legacy.n) })}</p>
  ${legacy.n ? `<div class="aside"><p><b>${t('gal.oldTitle')}</b> ${t('gal.oldTop', { list: list(top) })}</p>
    <p>${t('gal.oldWarn')}</p></div>` : ''}
  <p class="hint" style="margin-top:22px">${t('gal.anon')}</p>
  <div class="chips" style="margin-top:14px">
    ${[['all', t('gal.all')]].concat(WORK_TYPES.map(w => [w.key, w.t])).map(([k, x]) => `<button class="chip ${galFilter === k ? 'sel' : ''}" onclick="galFilter='${k}';renderGallery()">${esc(x)}</button>`).join('')}
  </div>
  <div class="gal">
    ${shown.length ? shown.map((l, i) => galCard(l, i)).join('') : `<p class="hint">${t('gal.none')}</p>`}
  </div>
  ${demoNote(d)}`;
}
function galCard(l, i) {
  const st = stateFrom(l);
  if (!st) return '';
  const meta = [typeName(l.worktype), groupName(l.group), monthName(l.date)].filter(Boolean).join(' · ');
  return `<article class="gal-item">
    ${l.title ? `<h3 class="gal-title">${esc(l.title)}</h3>` : ''}
    ${l.name ? `<div class="gal-meta">${esc(l.name)}</div>` : ''}
    <div class="gal-meta">${esc(meta)}</div>
    ${l.desc ? `<p class="gal-desc">${esc(l.desc)}</p>` : ''}
    ${l.url ? `<p class="gal-desc"><a href="${esc(l.url)}" target="_blank" rel="noopener nofollow">${esc(l.url.replace(/^https?:\/\//, ''))}</a></p>` : ''}
    ${badge(st)}
    <button class="link" style="margin-top:8px" onclick="toggleFull(${i}, this)">${t('gal.seeFull')}</button>
    <div class="label-card gal-full" id="full-${i}" hidden>${labelBlock(st, l.title || t('gal.label'), { showFoot: true })}</div>
  </article>`;
}
function toggleFull(i, btn) {
  const f = document.getElementById('full-' + i);
  f.hidden = !f.hidden; btn.textContent = f.hidden ? t('gal.seeFull') : t('gal.hide');
}

// ── RESUMEN: cómo se reparten las etiquetas (§8, desde el 26/11) ──
function initSummary() {
  const el = document.getElementById('main');
  const head = `<div class="kicker">${t('sum.kicker')}</div><h1>${t('sum.h1')}</h1>`;
  el.innerHTML = head + `<p class="hint">${t('gal.loading')}</p>`;
  load('peers', demoPeers).then(d => {
    if (!d) { el.innerHTML = head + `<p class="hint">${t('sum.error')}</p>`; return; }
    el.innerHTML = head + `
    <p class="lead">${t('sum.lead')}</p>
    <p class="hint">${t('sum.hint', { min: d.min || PEER_MIN })}</p>
    ${WORK_TYPES.map(w => sumBlock(w, (d.types || {})[w.key] || { n: 0, pts: [] }, d.min || PEER_MIN)).join('')}
    ${demoNote(d)}`;
  });
}
function sumBlock(w, tp, min) {
  return `<section class="sec">
    <div class="sec-k">${esc(w.t)}<br>${numFmt(tp.n)} ${tp.n === 1 ? t('sum.one') : t('sum.many')}</div>
    <div>${tp.pts.length ? `
      <div class="plane-box big">
        <div class="plane big" role="img" aria-label="${esc(t('sum.aria', { n: tp.n, type: typeLc(w.t) }))}">
          ${tp.pts.map(([x, y]) => `<div class="peer" style="left:${x / 4 * 100}%; top:${100 - y / 4 * 100}%"></div>`).join('')}
        </div>
        <div class="axis-x">${t('label.axisX')}</div>
        <div class="axis-y">${t('label.axisY')}</div>
      </div>` : `<p class="hint">${t('label.cloudMin', { min, type: esc(typeLc(w.t)) })}</p>`}
    </div>
  </section>`;
}

function loadCounter() {
  gsGet('count').then(d => {
    const el = document.getElementById('cclCount');
    if (el && d && d.count !== undefined) el.textContent = t('foot.count', { n: numFmt(parseInt(d.count)) });
  });
}
