// CCL v3 · generador. Necesita ccl_core.js.
'use strict';

// ── ESTADO ───────────────────────────────────────────────────────
const S = freshState();
function freshState() {
  return {
    workType: null, group: null, na: {},
    ai: Object.fromEntries(PHASES.map(p => [p.code, null])),   // null = sin elegir (26/11)
    hu: Object.fromEntries(DIMS.map(d => [d.code, 0])),
    finalText: '', idea: null,
    fromCode: false, codeRaw: '', codeErr: '', registered: false,
    title: '', desc: '', web: '', name: '', consent: false,   // datos del proyecto (pantalla «Antes de terminar», 27/11)
    id: makeId()
  };
}
function makeId() {
  const rnd = (Date.now().toString(36) + Math.random().toString(36).slice(2)).toUpperCase().replace(/[^A-Z0-9]/g,'').slice(-6);
  return `CCL-${new Date().getFullYear()}-${rnd}`;
}

// Recorrido normal, y recorrido desde un código de la skill (decidido el 25/11, §15):
// el código ya trae los niveles, así que se salta la IA y la experiencia.
const FLOW_FULL = ['landing', 'work', 'ai', 'hu', 'preview', 'result'];
const FLOW_CODE = ['landing', 'paste', 'work', 'preview', 'result'];
let FLOW = FLOW_FULL;
let pos = 0, animateNext = true;

function go(i) { pos = Math.max(0, Math.min(i, FLOW.length - 1)); animateNext = true; render(); window.scrollTo(0, 0); }
function next() { go(pos + 1); }
function back() { if (pos === 1) FLOW = FLOW_FULL; go(pos - 1); }
function restart() { Object.assign(S, freshState()); FLOW = FLOW_FULL; go(0); }
function startFull() { Object.assign(S, freshState()); FLOW = FLOW_FULL; go(1); }
function startCode() { Object.assign(S, freshState()); FLOW = FLOW_CODE; go(1); }

// ── RENDER ───────────────────────────────────────────────────────
const main = document.getElementById('main');
function render() {
  const id = FLOW[pos];
  const cur = FLOW_FULL.indexOf(id);   // 'paste' = -1: ningún paso marcado
  document.querySelectorAll('#steps span').forEach(s => s.classList.toggle('on', cur > 0 && FLOW_FULL.indexOf(s.dataset.s) <= cur));
  document.getElementById('steps').style.display = pos ? 'flex' : 'none';
  document.getElementById('v3tag').hidden = pos !== 0;
  document.getElementById('langSel').hidden = pos !== 0;   // idiomas solo en la portada (27/11)
  if (pos !== 0) { document.getElementById('v3note').hidden = true; document.getElementById('v3tag').setAttribute('aria-expanded', 'false'); }
  document.getElementById('backBtn').hidden = pos === 0;
  document.getElementById('logo').hidden = pos !== 0;
  const views = { landing:viewLanding, paste:viewPaste, work:viewWork, ai:viewAI, hu:viewHU, preview:viewPreview, result:viewResult };
  main.innerHTML = `<section class="screen active ${animateNext ? 'anim' : ''}">${views[id]()}</section>`;
  animateNext = false;
  updateBar();
}

function toggleV3() {
  const n = document.getElementById('v3note'), t = document.getElementById('v3tag');
  n.hidden = !n.hidden; t.setAttribute('aria-expanded', String(!n.hidden));
}

function updateBar() {
  const id = FLOW[pos];
  const btn = document.getElementById('nextBtn'), meta = document.getElementById('barMeta');
  document.getElementById('bar').hidden = (id === 'landing' || id === 'result');
  document.body.classList.toggle('has-bar', !document.getElementById('bar').hidden);
  // El pie solo sale en la portada y en la pantalla final, no mientras se rellena (27/11, opción A).
  document.querySelector('footer.foot').hidden = !(id === 'landing' || id === 'result');
  btn.disabled = false; meta.textContent = '';
  btn.textContent = t('bar.next');
  if (id === 'paste') { btn.textContent = t('bar.read'); btn.onclick = readCode; }
  else btn.onclick = next;
  if (id === 'work') {
    btn.disabled = !S.workType || !S.group;
    if (S.workType) meta.textContent = t('bar.parts', { n: applicable().length });
  }
  if (id === 'ai') {
    const m = missingAI().length;
    btn.disabled = m > 0;
    if (m) meta.textContent = m === 1 ? t('bar.missing1') : t('bar.missingN', { n: m });
  }
  if (id === 'hu') btn.textContent = t('bar.seeLabel');
  if (id === 'preview') btn.textContent = t('bar.seeCode');
}
const applicable = () => PHASES.filter(p => !S.na[p.code]);

// ── PANTALLAS ────────────────────────────────────────────────────
// Portada = página de explicación (decidido el 24/11, opción A). Textos en borrador, pendientes de Santi.
function viewLanding() {
  const ex = exampleState();
  return `
  <h1>${t('land.h1')}</h1>
  <p class="lead">${t('land.lead')}</p>
  <div class="cta-row">
    <button class="btn orange" onclick="startFull()">${t('land.make')}</button>
    <a class="link" href="#como" onclick="document.getElementById('como').scrollIntoView({behavior:'smooth'});return false">${t('land.how')}</a>
    <button class="link" onclick="startCode()">${t('land.paste')}</button>
  </div>

  <section class="sec">
    <div class="sec-k">${t('land.s1')}</div>
    <ul class="sec-list">
      <li>${t('land.s1a')}</li>
      <li>${t('land.s1b')}</li>
    </ul>
  </section>

  <section class="sec" id="como">
    <div class="sec-k">${t('land.s2')}</div>
    <ol class="sec-steps">
      ${t('land.steps').map(x => `<li><b>${x}</b></li>`).join('')}
    </ol>
  </section>

  <section class="sec">
    <div class="sec-k">${t('land.s3')}</div>
    <div>
      <p>${t('land.s3p')}</p>
      ${badge(ex)}
      <details class="more"><summary>${t('land.example')}</summary><div class="more-body">
        <div class="label-card">${labelBlock(ex, t('land.exampleTitle'), { showFoot:false })}</div>
      </div></details>
    </div>
  </section>

  <section class="sec">
    <div class="sec-k">${t('land.s4')}</div>
    <div>
      <p>${t('land.s4p')}</p>
      <details class="more"><summary>${t('land.more')}</summary><div class="more-body">
        <ul class="sec-list">
          ${t('land.data').map(x => `<li>${x}</li>`).join('')}
        </ul>
      </div></details>
    </div>
  </section>

  <div class="cta-row sec-end">
    <button class="btn orange" onclick="startFull()">${t('land.make')}</button>
    <a class="link" href="study.html">${t('land.why')}</a>
  </div>`;
}
function exampleState() {
  return {
    workType: 'written', group: 'group', na: { C:true, P:true },
    ai: { R:2, I:0, D:1, C:0, P:0, O:3, M:0, F:0 },
    hu: { E:1, L:3, R:3, B:0, K:1, J:2 },
    id: 'CCL-2026-EJEMPL'
  };
}

// ── PEGAR CÓDIGO (decidido el 25/11, §15) ───────────────────────
// Quien hizo la etiqueta en la skill pega aquí su código. El código trae los
// niveles y qué partes no aplican; el tipo de trabajo y el grupo se preguntan después.
function viewPaste() {
  return `
  <div class="kicker">${t('paste.kicker')}</div>
  <h2>${t('paste.h2')}</h2>
  <p class="hint">${t('paste.hint')}</p>
  <textarea id="codeIn" style="min-height:90px" placeholder="CCL v3 · IA R2 I0 D1 C– P– O3 M0 F0 · EXP E1 L3 R3 B0 K1 J2" oninput="S.codeRaw=this.value">${esc(S.codeRaw || '')}</textarea>
  <p class="hint" id="codeErr" style="color:var(--orange)" ${S.codeErr ? '' : 'hidden'}>${esc(S.codeErr || '')}</p>
  <p class="hint">${t('paste.after')}</p>`;
}
// Devuelve { na, ai, hu } o { err }. Acepta "–" o "-", y un ID al final.
function readCode() {
  const r = parseCode(S.codeRaw);
  if (r.err) { S.codeErr = r.err; render(); return; }
  S.codeErr = ''; S.na = r.na; S.ai = r.ai; S.hu = r.hu; S.fromCode = true;
  next();
}

function viewWork() {
  if (S.fromCode) return `
  <div class="kicker">${t('work.kicker')}</div>
  <h2>${t('work.h2code')}</h2>
  <p class="hint">${t('work.codeHint')}</p>
  <div class="opts two">
    ${WORK_TYPES.map(w => `
      <button class="opt ${S.workType === w.key ? 'sel' : ''}" onclick="S.workType='${w.key}';render()">
        <span class="t">${w.t}</span><span class="d">${w.d}</span>
      </button>`).join('')}
  </div>
  <div class="reveal ${S.workType ? 'on' : ''}">
    <h3>¿Lo hiciste sola/o o en grupo?</h3>
    <div class="opts two">
      ${GROUP.map(g => `<button class="opt ${S.group === g.key ? 'sel' : ''}" onclick="pickGroup('${g.key}')"><span class="t">${g.t}</span></button>`).join('')}
    </div>
    <p class="hint">${t('work.fromCode', { list: list(applicable().map(p => phaseName(p, S.workType).main)) })}</p>
  </div>`;
  return `
  <div class="kicker">${t('work.kicker')}</div>
  <h2>${t('work.h2')}</h2>
  <div class="opts two">
    ${WORK_TYPES.map(w => `
      <button class="opt ${S.workType === w.key ? 'sel' : ''}" onclick="pickWork('${w.key}')">
        <span class="t">${w.t}</span><span class="d">${w.d}</span>
      </button>`).join('')}
  </div>
  <div class="reveal ${S.workType ? 'on' : ''}">
    <h3>¿Lo hiciste sola/o o en grupo?</h3>
    <div class="opts two">
      ${GROUP.map(g => `<button class="opt ${S.group === g.key ? 'sel' : ''}" onclick="pickGroup('${g.key}')"><span class="t">${g.t}</span></button>`).join('')}
    </div>
    ${S.group === 'group' ? `<p class="hint">${t('work.groupHint')}</p>
    <details class="more"><summary>${t('work.disagree')}</summary><div class="more-body"><p class="hint">${t('work.disagreeA')}</p></div></details>` : ''}

    <h3>${t('work.parts')}</h3>
    <div class="phase-toggles">
      ${PHASES.map(p => { const n = phaseName(p, S.workType); return `
        <button class="pt ${S.na[p.code] ? 'na' : ''}" onclick="toggleNA('${p.code}')" aria-pressed="${!S.na[p.code]}">
          <span>${n.main}${S.na[p.code] ? ` <span class="na-txt">${t('work.na')}</span>` : ''}${n.orig ? `<small>${n.orig}</small>` : ''}</span><span class="mini">${S.na[p.code] ? t('work.add') : t('work.remove')}</span>
        </button>`; }).join('')}
    </div>
    ${removedNote()}
    <p class="hint">${t('work.naHint')}</p>
  </div>`;
}
// Avisa de las partes quitadas por defecto (decidido el 26/11, tras la prueba simulada).
function removedNote() {
  const w = WORK_TYPES.find(w2 => w2.key === S.workType);
  if (!w || !w.na.length) return '';
  const names = w.na.map(c => '<b>' + phaseName(PHASES.find(p => p.code === c), S.workType).main + '</b>');
  const pl = names.length > 1;
  return `<p class="hint">${t(pl ? 'work.removedN' : 'work.removed1', { names: list(names), type: w.in })}</p>`;
}
function pickWork(key) {
  S.workType = key; S.na = {};
  WORK_TYPES.find(w => w.key === key).na.forEach(c => S.na[c] = true);
  render();
}
function pickGroup(key) { S.group = key; render(); }
function toggleNA(code) {
  if (S.na[code]) delete S.na[code];
  else if (applicable().length > 1) S.na[code] = true;
  else return toast(t('toast.minOne'));
  render();
}

function viewAI() {
  return `
  <div class="ai-scope">
    <div class="kicker ai">${t('ai.kicker')}</div>
    <h2>${t('ai.h2')}</h2>
    <p class="hint">${t('ai.notGrade')}</p>
    <div class="aside">
      <p>${t('ai.counts')}</p>
      <details class="more"><summary>${t('ai.whatQ')}</summary><div class="more-body">
        <p>${t('ai.whatA1')}</p>
        <p>${t('ai.whatA2')}</p>
      </div></details>
      <details class="more"><summary>${t('ai.howQ')}</summary><div class="more-body">
        <p>${t('ai.howA')}</p>
      </div></details>
    </div>
    <div class="scale-key"><span>${t('ai.scale0')}</span><span>${t('ai.scale4')}</span></div>
    <div>
      ${applicable().map(p => {
        const v = S.ai[p.code], n = phaseName(p, S.workType);
        return `
        <div class="srow">
          <div class="srow-head">
            <span class="srow-code">${p.code}</span><span class="srow-name">${n.main}${n.orig ? `<small>${n.orig}</small>` : ''}</span>
            <span class="srow-val ${v ? '' : 'zero'}" id="val-${p.code}">${v === null ? '' : v}</span>
          </div>
          <input type="range" min="0" max="4" step="1" value="${v ?? 0}" class="${v === null ? 'unset' : ''}" id="rng-${p.code}"
                 aria-label="${t('ai.aria', { part: phaseLabel(p, S.workType) })}"
                 oninput="setAI('${p.code}', +this.value)" onpointerup="setAI('${p.code}', +this.value)">
          <div class="ticks"><span>0</span><span>1</span><span>2</span><span>3</span><span>4</span></div>
          <div class="srow-desc ${v === null ? 'unset' : ''}" id="desc-${p.code}">${v === null ? t('ai.pick') : AI_LEVELS[v]}</div>
        </div>`;
      }).join('')}
    </div>
  </div>`;
}
// Actualiza la fila sin re-renderizar, para no cortar el arrastre del slider
function setAI(code, v) {
  S.ai[code] = v;
  const val = document.getElementById('val-' + code);
  val.textContent = v; val.classList.toggle('zero', !v);
  const rng = document.getElementById('rng-' + code);
  rng.value = v; rng.classList.remove('unset');
  const desc = document.getElementById('desc-' + code);
  desc.textContent = AI_LEVELS[v]; desc.classList.remove('unset');
  updateBar();
}
const missingAI = () => applicable().filter(p => S.ai[p.code] === null);

function viewHU() {
  const kEx = K_EXAMPLE[S.workType] || K_EXAMPLE.maker;
  return `
  <div class="hu-scope">
    <div class="kicker hu">${t('hu.kicker')}</div>
    <h2>${t('hu.h2')}</h2>
    <p class="hint">${t('hu.none')}</p>
    <div class="scale-key"><span>${t('hu.scale0')}</span><span>${t('hu.scale4')}</span></div>
    <div>
      ${DIMS.map(d => {
        const v = S.hu[d.code];
        return `
        <div class="srow">
          <div class="srow-head">
            <span class="srow-code">${d.code}</span>
            <span class="srow-name">${d.name}<small>${d.code === 'R' && S.group === 'group' ? R_GROUP_Q : d.q}${d.code === 'K' ? `. ${kEx}` : ''}${d.code === 'R' ? `. ${R_NOTE}` : ''}</small></span>
            <span class="srow-val ${v ? '' : 'zero'}" id="hval-${d.code}">${v}</span>
          </div>
          <input type="range" min="0" max="4" step="1" value="${v}" id="hrng-${d.code}" aria-label="${t('hu.aria', { dim: d.name })}" oninput="setHU('${d.code}', +this.value)">
          <div class="ticks"><span>0</span><span>1</span><span>2</span><span>3</span><span>4</span></div>
          <div class="srow-desc" id="hdesc-${d.code}">${d.levels[v]}</div>
        </div>`;
      }).join('')}
    </div>
  </div>`;
}
function setHU(code, v) {
  S.hu[code] = v;
  const val = document.getElementById('hval-' + code);
  val.textContent = v; val.classList.toggle('zero', !v);
  document.getElementById('hdesc-' + code).textContent = DIMS.find(d => d.code === code).levels[v];
  document.getElementById('hrng-' + code).value = v;
}

// Vista previa "cómo se verá desde fuera" + texto final (§7)
function viewPreview() {
  return `
  <div class="kicker">${t('pre.kicker')}</div>
  <h2>${t('pre.h2')}</h2>
  <div class="label-card" style="margin-top:14px">${labelBlock(S, S.title || t('label.yourProject'), { showFoot:false })}</div>

  <h3>${t('pre.h3')}</h3>
  <p class="hint">${t('pre.hint')}${S.fromCode ? t('pre.fromSkill') : ''}</p>
  <details class="more" ${S.idea !== null ? 'open' : ''}><summary>${t('pre.ideas')}</summary><div class="more-body chips">
    ${FINAL_IDEAS.map((idea, i) => `<button class="chip ${S.idea === i ? 'sel' : ''}" onclick="pickIdea(${i})">+ ${idea}</button>`).join('')}
  </div></details>
  <textarea id="finalText" maxlength="${FINAL_MAX}" placeholder="${S.idea !== null ? esc(FINAL_IDEAS[S.idea]) + '…' : t('pre.placeholder')}" oninput="setFinal(this.value)">${esc(S.finalText)}</textarea>
  <div class="count" id="finalCount">${S.finalText.length} / ${FINAL_MAX}</div>

  <h3>${t('pre.about')}</h3>
  <div class="fields">
    <input type="text" id="fTitle" placeholder="${esc(t('pre.title'))}" value="${esc(S.title)}" oninput="S.title=this.value">
    <input type="text" id="fDesc" placeholder="${esc(t('pre.desc'))}" value="${esc(S.desc)}" oninput="S.desc=this.value">
    <input type="url" id="fWeb" placeholder="${esc(t('pre.web'))}" value="${esc(S.web)}" oninput="S.web=this.value">
    <input type="text" id="fName" placeholder="${esc(t('pre.name'))}" value="${esc(S.name)}" oninput="S.name=this.value">
  </div>
  <p class="hint">${t('pre.noPersonal')}</p>`;
}
function pickIdea(i) { S.idea = S.idea === i ? null : i; render(); document.getElementById('finalText').focus(); }
function setFinal(v) { S.finalText = v; document.getElementById('finalCount').textContent = `${v.length} / ${FINAL_MAX}`; }


function viewResult() {
  return `
  <div class="kicker">${t('res.kicker')}</div>
  <h2>${t('res.h2')}</h2>
  <p class="hint">${t('res.hint')}</p>
  ${badge(S, 'copyCode()')}
  <details class="more"><summary>${t('res.full')}</summary><div class="more-body">
    <div class="label-card">${labelBlock(S, S.title || t('label.yourProject'), { showFoot:true })}</div>
  </div></details>

  <h3>${t('res.reg')}</h3>
  ${S.title || S.desc || S.web ? `<label class="consent"><input type="checkbox" id="fConsent" ${S.consent ? 'checked' : ''} onchange="S.consent=this.checked"> <span>${t('res.consent')}</span></label>` : ''}
  <div class="privacy">
    <p>${t('res.privacy')}</p>
    <p>${t('res.minors')}</p>
  </div>
  <div class="actions">
    <button class="btn" id="regBtn" onclick="register()" ${S.registered ? 'disabled' : ''}>${S.registered ? t('res.registered') : t('res.register')}</button>
    <button class="btn orange" onclick="downloadPng()">${t('res.png')}</button>
    <button class="btn ghost" onclick="downloadTxt()">${t('res.txt')}</button>
    <button class="btn ghost" onclick="restart()">${t('res.restart')}</button>
  </div>
  ${S.fromCode ? '' : `
  <div class="aside" style="margin-top:22px">
    <p>${t('res.skill')}</p>
    <p><button class="link" onclick="copyCode(); setTimeout(() => location.href = 'skill.html', 700)">${t('res.skillGo')}</button></p>
  </div>`}`;
}


function copyCode() {
  const c = codeStr(S) + ' · ' + S.id;
  (navigator.clipboard ? navigator.clipboard.writeText(c) : Promise.reject()).then(
    () => toast(t('toast.copied', { code: c })), () => toast(c));
}

// Archivo de texto con la etiqueta completa, el nombre y el texto final (decidido el 24/11, opción B).
// Se genera en el navegador; no se envía a ningún sitio.
function labelTxt(st) {
  const type = WORK_TYPES.find(w => w.key === st.workType);
  const grp = GROUP.find(g => g.key === st.group);
  const { x, y } = point(st);
  const L = [];
  L.push(t('txt.head'), '');
  if (st.title) L.push(t('txt.project') + ': ' + st.title.trim());
  if (st.desc)  L.push(t('txt.desc') + ': ' + st.desc.trim());
  if (st.web)   L.push(t('txt.web') + ': ' + st.web.trim());
  if (st.name)  L.push(t('txt.author') + ': ' + st.name.trim());
  L.push(t('txt.type') + ': ' + (type ? type.t : '') + (grp ? ' · ' + grp.t : ''));
  L.push('ID: ' + st.id, t('txt.date') + ': ' + new Date().toLocaleDateString(t('locale')), '');
  L.push(t('txt.code'), codeStr(st), '');
  L.push(t('txt.aiFig', { x: fmt(x) }));
  L.push(t('txt.huFig', { y: fmt(y) }), '');
  L.push(t('txt.aiBlock'));
  PHASES.forEach(p => L.push(st.na[p.code]
    ? `${p.code}  ${phaseLabel(p, st.workType)}: ${t('txt.na')}`
    : `${p.code}  ${phaseLabel(p, st.workType)}: ${st.ai[p.code]}. ${AI_LEVELS[st.ai[p.code]]}`));
  L.push('', t('txt.huBlock'));
  DIMS.forEach(d => L.push(`${d.code}  ${d.name}: ${st.hu[d.code]}. ${d.levels[st.hu[d.code]]}`));
  L.push('', t('txt.naNote'));
  if (st.group === 'group') L.push(GROUP_NOTE);
  if (st.finalText.trim()) L.push('', t('txt.yourText'), st.finalText.trim());
  L.push('', t('txt.end'));
  return L.join('\n');
}
function downloadTxt() {
  const blob = new Blob([labelTxt(S)], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `CCL_${S.id}.txt`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}


// ── REGISTRAR (§9) ───────────────────────────────────────────────
// Una sola vez por etiqueta. Lo que no aplica va vacío, nunca 0.
// El nombre no se envía nunca. Título, descripción y web solo si se marca la casilla.
function registerPayload() {
  const consent = !!S.consent;
  const p = {
    schema: SCHEMA, id: S.id, lang: CCL_LANG, code: codeStr(S),
    worktype: S.workType, group: S.group, source: S.fromCode ? 'code' : 'web',
    finaltext: S.finalText.trim().slice(0, FINAL_MAX),
    publishextra: consent ? 'yes' : 'no',
    project: consent ? S.title.trim().slice(0, 120) : '',
    summary: consent ? S.desc.trim().slice(0, 300) : '',
    url: consent ? S.web.trim().slice(0, 300) : ''
  };
  PHASES.forEach(ph => p[ph.code.toLowerCase()] = S.na[ph.code] ? '' : S.ai[ph.code]);
  DIMS.forEach(d => p[d.code === 'R' ? 'rh' : d.code.toLowerCase()] = S.hu[d.code]);
  return p;
}
function register() {
  if (S.registered) return toast(t('toast.already'));
  const payload = registerPayload();
  const done = msg => {
    S.registered = true;
    const b = document.getElementById('regBtn'); if (b) { b.disabled = true; b.textContent = t('res.registered'); }
    toast(msg);
  };
  if (!GS_URL) {   // en local no se envía nada a la hoja real
    console.info('[CCL] Registro NO enviado (modo local). Esto es lo que se enviaría:', payload);
    return done(t('toast.local'));
  }
  fetch(GS_URL, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(payload) })
    .then(() => { done(t('toast.registered')); setTimeout(loadCounter, 1500); })
    .catch(() => toast(t('toast.regFail')));
}

// ── IMAGEN DEL CÓDIGO (PNG) ──────────────────────────────────────
// Una tira con el código y el ID, sin nombre. Se genera en el navegador.
function downloadPng() {
  const c = codeParts(S), W = 760, H = 150, k = 2;
  const cv = document.createElement('canvas'); cv.width = W * k; cv.height = H * k;
  const g = cv.getContext('2d'); g.scale(k, k);
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const grot = '"Helvetica Neue", Helvetica, Arial, sans-serif', mono = '"SF Mono", Menlo, Consolas, monospace';
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#000'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, W - 3, H - 3);
  g.fillStyle = '#000'; g.font = `700 44px ${grot}`; g.fillText('CCL', 26, 80);
  g.font = `400 14px ${mono}`; g.fillText('v3', 28, 104);
  g.lineWidth = 1; g.beginPath(); g.moveTo(130, 26); g.lineTo(130, H - 26); g.stroke();
  g.font = `400 13px ${mono}`; g.fillStyle = '#777'; g.fillText('IA', 152, 58); g.fillText('EXP', 152, 90);
  g.font = `500 19px ${mono}`;
  g.fillStyle = css('--orange') || '#E8441A'; g.fillText(c.ai, 196, 59);
  g.fillStyle = css('--teal') || '#1D9E75';   g.fillText(c.hu, 196, 91);
  g.font = `400 12px ${mono}`; g.fillStyle = '#777'; g.fillText(S.id + ' · santifu.github.io/ccl', 152, 122);
  cv.toBlob(b => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = `CCL_${S.id}.png`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }, 'image/png');
}

// ── CONTADOR ─────────────────────────────────────────────────────
function loadCounter() {
  gsGet('count').then(d => {
    const el = document.getElementById('cclCount');
    if (el && d && d.count !== undefined) el.textContent = t('foot.count', { n: numFmt(parseInt(d.count)) });
  });
}

applyI18n();
render();
loadCounter();
