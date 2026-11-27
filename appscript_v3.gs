// ══════════════════════════════════════════════════════════════════════════════
//  CCL Google Apps Script — v3
//  Desplegar como aplicación web: «Ejecutar como: yo», «Acceso: cualquiera».
//  Para conservar la URL: Implementar › Gestionar implementaciones › editar la
//  implementación actual › Versión nueva. (Una implementación nueva cambia la URL.)
//
//  Acepta etiquetas v1/v2 (páginas antiguas en caché) y v3.
//  Basado en la «v2 reforzada» que estaba desplegada (openById, cabecera en hoja vacía, ?debug=1).
//  Nunca mueve ni borra columnas: las nuevas se añaden al final.
//  Referencia: revision_conceptual/03_que_es_el_CCL.md §9 (publicación y privacidad).
// ══════════════════════════════════════════════════════════════════════════════

// La hoja se abre por su ID, así el script funciona tanto si está pegado a la
// hoja como si es un proyecto aparte (getActiveSpreadsheet() devuelve null en
// un script independiente: era la causa probable de que la v2 dejara de registrar).
// ⚠️ Pega aquí el ID de la hoja: la cadena larga de su URL
//    https://docs.google.com/spreadsheets/d/ESTE_ES_EL_ID/edit
//    No lo subas a GitHub si la hoja está compartida por enlace.
const SHEET_ID   = 'PEGA_AQUI_EL_ID_DE_LA_HOJA';
const SHEET_NAME = 'CCL Labels';

// Columnas. Las de v1/v2 conservan su orden; las demás se añaden al final.
const HEADERS = [
  'Timestamp',
  'Project', 'Author', 'Language',
  'Code', 'Summary',
  'R', 'I', 'D', 'C', 'P', 'O', 'M', 'F',
  'E', 'L', 'RH', 'B', 'K', 'J',
  'Archetype',
  'ID', 'Mode', 'URL', 'Schema',
  // v3
  'WorkType', 'Group', 'FinalText', 'PublishExtra', 'Reviewed', 'Source'
];

const WORK_TYPES = ['written', 'maker', 'digital', 'other'];
const GROUPS     = ['solo', 'group'];
const PHASES     = ['r', 'i', 'd', 'c', 'p', 'o', 'm', 'f'];
const DIMS       = ['e', 'l', 'rh', 'b', 'k', 'j'];
const PEER_MIN   = 30;     // mínimo de etiquetas por tipo para enseñar la nube (§8)
const RATE_LIMIT = 10;     // envíos por IP y hora

// ── doPost: recibe una etiqueta ───────────────────────────────────────────────
function doPost(e) {
  try {
    const ip = e.parameter && e.parameter.ip ? e.parameter.ip
             : (e.headers && e.headers['X-Forwarded-For']) || '';
    if (isRateLimited(ip)) return json({ status: 'rate_limited' });

    if (!e.postData || !e.postData.contents) return json({ status: 'invalid', message: 'no post body' });
    const data = JSON.parse(e.postData.contents);
    if (!data.lang) return json({ status: 'invalid' });

    const v3 = String(data.schema || '') === '3.0';
    if (v3) {
      if (WORK_TYPES.indexOf(data.worktype) < 0 || GROUPS.indexOf(data.group) < 0) return json({ status: 'invalid' });
      if (!/^CCL-\d{4}-[A-Z0-9]{4,8}$/.test(String(data.id || ''))) return json({ status: 'invalid' });
    }

    const sheet = getSheet();
    if (v3 && idExists(sheet, data.id)) return json({ status: 'duplicate' });

    const values = {
      'timestamp': new Date().toISOString(),
      'project':   text(data.project, 120),
      'author':    text(data.author, 120),   // desde el 27/11 el nombre se guarda si se escribe; se muestra tras revisarlo
      'language':  text(data.lang, 5) || 'es',
      'code':      text(data.code, 120),
      'summary':   text(data.summary, 300),
      'archetype': v3 ? '' : text(data.archetype, 40),
      'id':        text(data.id, 20),
      'mode':      v3 ? '' : modeName(data.mode),
      'url':       text(data.url, 300),
      'schema':    text(data.schema, 5) || '2.0',      // páginas antiguas en caché
      'worktype':  v3 ? data.worktype : '',
      'group':     v3 ? data.group : '',
      'finaltext': v3 ? text(data.finaltext, 600) : '',
      'publishextra': v3 ? (data.publishextra === 'yes' ? 'yes' : 'no') : '',
      'reviewed':  '',                                  // lo marca Santi a mano
      'source':    v3 ? text(data.source, 10) : ''
    };
    PHASES.concat(DIMS).forEach(k => values[k] = score(data[k]));

    // La fila se construye según el orden REAL de las columnas de la hoja.
    const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]
      .map(h => String(h).toLowerCase().trim());
    sheet.appendRow(headers.map(h => (h in values ? values[h] : '')));

    CacheService.getScriptCache().removeAll(['gallery', 'peers']);
    return json({ status: 'ok', count: sheet.getLastRow() - 1 });
  } catch (err) {
    return json({ status: 'error', message: String(err && err.message || err) });
  }
}

// ── doGet: solo lectura ───────────────────────────────────────────────────────
//   ?action=count   (o sin acción)  → { count }
//   ?action=peers                   → nube por tipo de trabajo (página de resumen)
//   ?action=gallery                 → etiquetas v3 para la galería + resumen de las antiguas
// El texto final y el nombre NO salen nunca por aquí.
function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || 'count';
    const ss = getSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_NAME);
    const count = sheet ? Math.max(0, sheet.getLastRow() - 1) : 0;
    // ?debug=1 para comprobar el despliegue desde el navegador (como en la v2 reforzada)
    if (e && e.parameter && e.parameter.debug) {
      return json({ status: 'ok', version: '3', spreadsheet: ss.getName(), sheet_exists: !!sheet,
                    count: count, columns: sheet ? sheet.getLastColumn() : 0 });
    }
    if (action === 'count') return json({ count: count });
    if (!sheet) return json({});
    if (action === 'peers')   return json(cached('peers',   () => buildPeers(sheet)));
    if (action === 'gallery') return json(cached('gallery', () => buildGallery(sheet)));
    return json({ status: 'unknown_action' });
  } catch (err) {
    return json({ count: 0, status: 'error', message: String(err && err.message || err) });
  }
}

// ── Lectura de filas ──────────────────────────────────────────────────────────
function readRows(sheet) {
  const all = sheet.getDataRange().getValues();
  const head = all.shift().map(h => String(h).toLowerCase().trim());
  return all.map(r => { const o = {}; head.forEach((h, i) => o[h] = r[i]); return o; });
}
const isV3 = r => String(r.schema) === '3.0' || String(r.schema) === '3';
function num(v) { return v === '' || v === null || v === undefined ? null : Number(v); }
function xy(r) {
  const a = PHASES.map(k => num(r[k])).filter(v => v !== null);
  const h = DIMS.map(k => num(r[k])).map(v => v === null ? 0 : v);
  return [round1(a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0),
          round1(h.reduce((s, v) => s + v, 0) / DIMS.length)];
}
const round1 = v => Math.round(v * 10) / 10;

// Nube por tipo: solo v3, y los puntos solo si hay al menos PEER_MIN (§8).
function buildPeers(sheet) {
  const out = {};
  WORK_TYPES.forEach(t => out[t] = { n: 0, pts: [] });
  readRows(sheet).filter(isV3).forEach(r => {
    if (!out[r.worktype]) return;
    out[r.worktype].n++; out[r.worktype].pts.push(xy(r));
  });
  WORK_TYPES.forEach(t => { if (out[t].n < PEER_MIN) out[t].pts = []; });
  return { min: PEER_MIN, types: out };
}

// Galería: etiquetas v3 anónimas; título, descripción y web solo con casilla Y revisado (§9).
// Resumen de las anteriores: solo lo robusto (recuentos), §9 y §10.
function buildGallery(sheet) {
  const rows = readRows(sheet);
  const v3 = rows.filter(isV3);
  const old = rows.filter(r => !isV3(r));
  const opened = v3.length ? v3.map(r => isoDate(r.timestamp)).sort()[0].slice(0, 10) : '';
  const labels = v3.reverse().slice(0, 300).map(r => {
    const show = String(r.publishextra) === 'yes' && isTrue(r.reviewed);
    const o = { id: r.id, date: isoDate(r.timestamp).slice(0, 7), worktype: r.worktype, group: r.group,
                code: r.code, xy: xy(r) };
    if (show) { o.title = r.project || ''; o.desc = r.summary || ''; o.url = safeUrl(r.url); o.name = r.author || ''; }
    return o;
  });
  const phaseUse = {};
  ['r', 'i', 'd', 'c', 'p', 'o', 'm', 'f'].forEach(k => phaseUse[k.toUpperCase()] = old.filter(r => num(r[k]) > 0).length);
  return { opened: opened, labels: labels, total: v3.length, legacy: { n: old.length, phaseAbove0: phaseUse } };
}

// ── Utilidades ────────────────────────────────────────────────────────────────
function getSpreadsheet() {
  if (SHEET_ID && SHEET_ID !== 'PEGA_AQUI_EL_ID_DE_LA_HOJA') return SpreadsheetApp.openById(SHEET_ID);
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (!active) throw new Error('No hay hoja: pon SHEET_ID (el script no está pegado a una hoja).');
  return active;
}

function getSheet() {
  const ss = getSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0 || sheet.getLastColumn() === 0) {   // pestaña vacía: escribe la cabecera
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setBackground('#0a0a0a').setFontColor('#ffffff').setFontWeight('bold');
  } else {
    migrateHeaders(sheet);
  }
  return sheet;
}

// Añade al final las columnas que falten. Nunca mueve ni borra las existentes.
function migrateHeaders(sheet) {
  const existing = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]
    .map(h => String(h).toLowerCase().trim());
  let col = sheet.getLastColumn();
  HEADERS.forEach(h => {
    if (existing.indexOf(h.toLowerCase()) < 0) {
      col++;
      sheet.getRange(1, col).setValue(h).setBackground('#1D9E75').setFontColor('#ffffff').setFontWeight('bold');
    }
  });
}

function idExists(sheet, id) {
  return !!sheet.createTextFinder(String(id)).matchEntireCell(true).findNext();
}

function isRateLimited(ip) {
  if (!ip) return false;
  const cache = CacheService.getScriptCache();
  const key = 'rl_' + ip.replace(/[^a-z0-9]/gi, '_');
  const count = parseInt(cache.get(key) || '0');
  if (count >= RATE_LIMIT) return true;
  cache.put(key, String(count + 1), 3600);
  return false;
}

function cached(key, fn) {
  const cache = CacheService.getScriptCache();
  const hit = cache.get(key);
  if (hit) return JSON.parse(hit);
  const val = fn();
  try { cache.put(key, JSON.stringify(val), 600); } catch (e) { /* demasiado grande para la caché */ }
  return val;
}

// Texto limpio y acotado. Evita que un texto que empieza por = + - @ se lea como fórmula.
function text(v, max) {
  let s = String(v === undefined || v === null ? '' : v).slice(0, max || 300);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}
// La hoja puede devolver la fecha como texto ISO o como objeto Date: se normaliza a ISO.
function isoDate(v) { return v instanceof Date ? v.toISOString() : String(v || ''); }
function safeUrl(u) { u = String(u || ''); return /^https?:\/\//i.test(u) ? u : ''; }
function isTrue(v) { return v === true || /^(true|sí|si|yes|x|1)$/i.test(String(v).trim()); }

// 0–4. Vacío se queda vacío: «no aplica» o «no se preguntó» NO es un 0.
function score(val) {
  if (val === '' || val === null || val === undefined) return '';
  const n = parseInt(val);
  return isNaN(n) ? '' : Math.max(0, Math.min(4, n));
}

// Páginas antiguas mandaban el modo como 0/1/2.
function modeName(m) {
  if (m === 0 || m === '0') return 'ai';
  if (m === 1 || m === '1') return 'hu';
  if (m === 2 || m === '2') return 'both';
  return m ? String(m) : '';
}

function json(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
