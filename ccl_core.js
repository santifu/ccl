// CCL v3 · núcleo común: datos del esquema, etiqueta y código. Necesita i18n_v3.js y lang/xx.js.
// Lo usan el generador (script_v3.js), la galería y el resumen.
// Referencia: revision_conceptual/03_que_es_el_CCL.md (esquema v3).
'use strict';

// ── CONEXIÓN CON EL APPS SCRIPT ──────────────────────────────────
// En local (localhost / 127.0.0.1) NUNCA se envía nada a la hoja real.
// Para probar el registro contra una hoja de pruebas, crea config.js
// (ver config.example.js) con: const CCL_TEST_URL = 'https://…/exec';
const IS_LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === 'file:';
const GS_PROD_URL = 'https://script.google.com/macros/s/AKfycbziUeI2JKskuJDuRorVzBgl7dG3b7iqFWzCGWkWkCIVIlafnTw7Ji0mpvclj4-NvqwCBQ/exec';
const GS_URL = (typeof CCL_TEST_URL !== 'undefined' && CCL_TEST_URL) ? CCL_TEST_URL : (IS_LOCAL ? '' : GS_PROD_URL);

// Lee del Apps Script (solo lectura). Devuelve null si no hay conexión o el
// despliegue aún no tiene esa acción.
function gsGet(action) {
  const url = GS_URL || GS_PROD_URL;   // leer la hoja real es inofensivo
  return fetch(url + (action ? '?action=' + action : ''))
    .then(r => r.json()).catch(() => null);
}

const SCHEMA = '3.0';
const FINAL_MAX = 600;

// ── DATOS DEL ESQUEMA ────────────────────────────────────────────
// Los códigos y la estructura viven aquí; los textos, en lang/xx.js (27/11).
// Fases (§5): nombres originales para making, digital y otro; en trabajo escrito,
// nombre adaptado + el original entre paréntesis. P «proceso de fabricación» fuera de escrito (26/11).
const PHASES = ['R', 'I', 'D', 'C', 'P', 'O', 'M', 'F'].map(code => Object.assign({ code }, t('phases')[code]));
function phaseName(p, type) {
  if (type === 'written' && p.written !== p.name) return { main: p.written, orig: p.name };
  if (type !== 'written' && p.other) return { main: p.other, orig: '' };
  return { main: p.name, orig: '' };
}
function phaseLabel(p, type) { const n = phaseName(p, type); return n.orig ? `${n.main} (${n.orig})` : n.main; }

const WORK_NA = { written: ['C', 'P'], maker: [], digital: ['P'], other: [] };
const WORK_TYPES = Object.keys(WORK_NA).map(key => Object.assign({ key, na: WORK_NA[key] }, t('workTypes')[key]));
const GROUP = ['solo', 'group'].map(key => ({ key, t: t('group')[key] }));
// En grupo, la etiqueta es del grupo (26/11); R cuenta solo a personas de fuera del grupo.
const R_GROUP_Q = t('rGroupQ');
const R_NOTE = t('rNote');
const GROUP_NOTE = t('groupNote');

// Escala de la IA (§5): la misma en todas las fases.
const AI_LEVELS = t('aiLevels');
// Dimensiones (§6): «¿Cuánto pesó esto en tu trabajo?»
const DIMS = ['E', 'L', 'R', 'B', 'K', 'J'].map(code => Object.assign({ code }, t('dims')[code]));
// Ejemplo de K según el tipo de trabajo; «otro» usa el de making.
const K_EXAMPLE = t('kExample');
// Ideas para el texto final (§4, §7).
const FINAL_IDEAS = t('finalIdeas');

const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' ' + t('and') + ' ' + a[a.length - 1];
const fmt = n => n.toFixed(1).replace('.', t('decimal'));
const numFmt = n => Number(n).toLocaleString(t('locale'));
// El tipo de trabajo dentro de una frase va en minúscula, salvo en alemán (los sustantivos llevan mayúscula).
const typeLc = s => CCL_LANG === 'de' ? s : s.toLowerCase();

// ── ETIQUETA (§8) ────────────────────────────────────────────────
// Eje horizontal: media de las fases que aplican.
// Eje vertical: media de las seis dimensiones, con los 0 (decidido el 22/11).
function point(st) {
  const app = PHASES.filter(p => !st.na[p.code]);
  const x = app.reduce((s, p) => s + st.ai[p.code], 0) / app.length;
  const y = DIMS.reduce((s, d) => s + st.hu[d.code], 0) / DIMS.length;
  return { x, y };
}
function lrow(code, name, v, na) {
  if (na) return `<div class="lrow na"><span class="c">${code}</span><span>${esc(name)}</span><span class="tag">${t('label.noApplies')}</span><span class="v">–</span></div>`;
  return `<div class="lrow"><span class="c">${code}</span><span>${esc(name)}</span><span>${v ? `<span class="b" style="display:block;width:${v * 25}%"></span>` : ''}</span><span class="v">${v}</span></div>`;
}
function labelBlock(st, title, opts) {
  const type = WORK_TYPES.find(w => w.key === st.workType);
  const grp = GROUP.find(g => g.key === st.group);
  const sub = [type && type.t, grp && grp.t].filter(Boolean).join(' · ');
  const { x, y } = point(st);
  const cloud = opts.cloud || null;   // { n, pts:[[x,y]…] } que da la página de resumen
  const ai = PHASES.map(p => lrow(p.code, phaseName(p, st.workType).main, st.ai[p.code], st.na[p.code])).join('');
  const hu = DIMS.map(d => lrow(d.code, d.name, st.hu[d.code], false)).join('');
  return `
    <div class="lab-head">
      <div><div class="label-title">${esc(title)}</div><div class="label-sub">${esc(sub)}</div></div>
      ${opts.showFoot ? `<span class="lab-id">${st.id}</span>` : ''}
    </div>
    <div class="lab-nums">
      <div><div class="lab-n ai">${fmt(x)}<span class="of">${t('label.of4')}</span></div><span class="mono">${t('label.aiFig')}<br>${t('label.aiFigSub')}</span></div>
      <div><div class="lab-n hu">${fmt(y)}<span class="of">${t('label.of4')}</span></div><span class="mono">${t('label.huFig')}<br>${t('label.huFigSub')}</span></div>
      <div class="plane-box">
        <div class="plane" role="img" aria-label="${t('label.aiFig')} ${fmt(x)} ${t('label.of4')}; ${t('label.huFig')} ${fmt(y)} ${t('label.of4')}">
          ${cloud ? cloud.pts.map(([px, py]) => `<div class="peer" style="left:${px / 4 * 100}%; top:${100 - py / 4 * 100}%"></div>`).join('') : ''}
          <div class="dot" style="left:${x / 4 * 100}%; top:${100 - y / 4 * 100}%"></div>
        </div>
        <div class="axis-x">${t('label.axisX')}</div>
        <div class="axis-y">${t('label.axisY')}</div>
      </div>
    </div>
    ${cloud ? `<div class="cloud-note">${cloud.pts.length
      ? t('label.cloudN', { n: cloud.n, type: esc(typeLc(type.t)) })
      : t('label.cloudMin', { min: PEER_MIN, type: esc(typeLc(type.t)) })}</div>` : ''}
    <div class="lab-block">
      <div class="lab-block-h"><span class="grot">${t('label.aiBlock')}</span><span class="mono" style="color:var(--muted)">0–4</span></div>
      ${ai}
    </div>
    <div class="lab-block hu-rows">
      <div class="lab-block-h"><span class="grot">${t('label.huBlock')}</span><span class="mono" style="color:var(--muted)">0–4</span></div>
      ${hu}
    </div>
    <div class="legend">${t('label.legend', { who: st.group === 'group' ? t('label.legendOutside') : t('label.legendOthers') })}${st.group === 'group' ? `<br>${GROUP_NOTE}` : ''}</div>
    ${opts.showFoot ? `<div class="label-foot"><span>${t('label.foot1')}</span><span>${t('label.foot2')}</span></div>` : ''}`;
}

// ── CÓDIGO DE LETRAS (decidido el 24/11, opción A) ───────────────
// Todos los valores; "–" para lo que no aplica. Inspirado en los códigos de las licencias Creative Commons.
function codeParts(st) {
  return {
    ai: PHASES.map(p => p.code + (st.na[p.code] ? '–' : st.ai[p.code])).join(' '),
    hu: DIMS.map(d => d.code + st.hu[d.code]).join(' ')
  };
}
// Formato como el de la v2 pero con todos los valores (decidido el 27/11): «AI: … | EXP: … – v3».
function codeStr(st) { const c = codeParts(st); return `AI: ${c.ai} | EXP: ${c.hu} – v3`; }
// El código se presenta como información (sin caja), con «Copiar» pegado si hay copyFn (27/11, hoja F).
function badge(st, copyFn) {
  const c = codeParts(st);
  return `<div class="code-block" role="group" aria-label="${esc(codeStr(st))}">
    <div class="lab">${copyFn ? t('code.yours') : ''}CCL v3 · ${st.id}</div>
    <div class="row">
      <div class="c">
        <div><span class="k">AI</span><span style="color:var(--orange)">${c.ai}</span></div>
        <div><span class="k">EXP</span><span style="color:var(--teal)">${c.hu}</span></div>
      </div>
      ${copyFn ? `<button class="btn ghost" onclick="${copyFn}">${t('code.copy')}</button>` : ''}
    </div>
  </div>`;
}

// ── LEER UN CÓDIGO (decidido el 25/11, §15) ─────────────────────
function parseCode(raw) {
  const src = (raw || '').replace(/CCL-\d{4}-[A-Z0-9]+/gi, '').replace(/[-‐-―−]/g, '–').replace(/\s+/g, ' ').trim();
  if (!src) return { err: t('parse.empty') };
  if (/v2(\.\d)?\b/i.test(src) || /\bHU:/i.test(src)) return { err: t('parse.v2') };   // las v2 llevan «HU:» y «– v2.0»
  // Acepta «AI: … | EXP: … – v3» y los primeros formatos («CCL v3 · IA/AI … · EXP …»).
  const body = src.replace(/^CCL v3\s*·?\s*/i, '').replace(/\s*–\s*v3\s*$/i, '');
  const m = body.match(/^(?:AI|IA):?\s+(.+?)\s*[·|]?\s*EXP:?\s+(.+)$/i);
  if (!m) return { err: t('parse.bad') };
  const pairs = s => Object.fromEntries([...s.matchAll(/\b([A-Z])\s*([0-4]|–)/g)].map(x => [x[1], x[2]]));
  const a = pairs(m[1]), h = pairs(m[2]);
  const missA = PHASES.filter(p => !(p.code in a)).map(p => p.code);
  const missH = DIMS.filter(d => !(d.code in h) || h[d.code] === '–').map(d => d.code);
  if (missA.length) return { err: t('parse.missA', { list: missA.join(', ') }) };
  if (missH.length) return { err: t('parse.missH', { list: missH.join(', ') }) };
  const na = {}, ai = {}, hu = {};
  PHASES.forEach(p => { if (a[p.code] === '–') { na[p.code] = true; ai[p.code] = 0; } else ai[p.code] = +a[p.code]; });
  DIMS.forEach(d => hu[d.code] = +h[d.code]);
  if (Object.keys(na).length === PHASES.length) return { err: t('parse.allNa') };
  return { na, ai, hu };
}

// La nube de comparación vive en la página de resumen (decidido el 26/11).
const PEER_MIN = 30;

// ── UTILIDADES ───────────────────────────────────────────────────
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c])); }
let tt;
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg; el.classList.add('on');
  clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), 3200);
}
