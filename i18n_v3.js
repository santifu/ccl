// CCL v3 · idiomas. Se carga el primero en todas las páginas.
// Idioma: ?lang=xx, después el que eligió la persona (guardado en el navegador),
// después el del navegador, y si no es ninguno de los cinco, castellano.
// Los textos están en lang/xx.js; si falta una clave en una lengua, sale la castellana.
'use strict';

const CCL_LANGS = ['es', 'ca', 'en', 'fr', 'de'];   // sin portugués (decidido el 27/11)
const CCL_LANG_NAMES = { es:'Castellano', ca:'Català', en:'English', fr:'Français', de:'Deutsch' };
const CCL_LANG = (() => {
  const ok = l => CCL_LANGS.includes(l) ? l : null;
  const q = new URLSearchParams(location.search).get('lang');
  let saved = null; try { saved = localStorage.getItem('ccl.lang'); } catch (e) { /* sin almacenamiento */ }
  const nav = (navigator.languages || [navigator.language || '']).map(l => String(l).slice(0, 2).toLowerCase()).find(ok);
  return ok(q) || ok(saved) || nav || 'es';
})();
window.CCL_I18N = window.CCL_I18N || {};
document.write('<script src="lang/es.js"><\/script>');
if (CCL_LANG !== 'es') document.write(`<script src="lang/${CCL_LANG}.js"><\/script>`);

// Texto por clave, con {variables}. Devuelve también listas y objetos (niveles, fases…).
function t(key, vars) {
  const own = (CCL_I18N[CCL_LANG] || {})[key];
  let v = own !== undefined ? own : (CCL_I18N.es || {})[key];
  if (v === undefined) return key;
  if (typeof v === 'string' && vars) v = v.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  return v;
}

function setLang(l) {
  try { localStorage.setItem('ccl.lang', l); } catch (e) { /* sin almacenamiento */ }
  const u = new URL(location.href); u.searchParams.delete('lang');
  location.href = u.toString();
}

// Textos fijos del HTML: data-i18n (contenido), data-i18n-attr="atributo:clave".
// Las páginas de texto largo (skill, por qué) cambian su <main> entero si no están en castellano.
function applyI18n() {
  document.documentElement.lang = CCL_LANG;
  document.querySelectorAll('[data-i18n]').forEach(el => { el.innerHTML = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-attr]').forEach(el => {
    el.dataset.i18nAttr.split(';').forEach(pair => { const [a, k] = pair.split(':'); el.setAttribute(a, t(k)); });
  });
  const page = document.body.dataset.page;
  if (page) {
    document.title = t('page.' + page + '.title');
    if (CCL_LANG !== 'es' && document.body.dataset.pageBody) document.querySelector('main').innerHTML = t('page.' + page);
  }
  const m = document.querySelector('meta[name=description]');
  if (m && !page) m.setAttribute('content', t('meta.desc'));
  // selector de idioma
  const sel = document.getElementById('langSel');
  if (sel) sel.innerHTML = CCL_LANGS.map(l => l === CCL_LANG
    ? `<span class="lang-on" aria-current="true">${l.toUpperCase()}</span>`
    : `<button class="lang-btn" onclick="setLang('${l}')" title="${CCL_LANG_NAMES[l]}" lang="${l}">${l.toUpperCase()}</button>`).join('');
  // aviso de traducción hecha con IA (§12.7)
  const note = document.getElementById('aiNote');
  if (note) { note.hidden = CCL_LANG === 'es' || !t('ai.note'); note.innerHTML = t('ai.note'); }
}
