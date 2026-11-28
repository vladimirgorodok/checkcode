import {
  APP_VERSION, STORAGE_KEY, STATUSES, CODE_SOURCES,
  uid, nowISO, formatDateRu, formatDateTimeRu, normalizeCode, validateCode,
  parseCodesInput, extractCandidates, compareVersions, sanitizeState,
  sanitizeCodeRow, summarize, findCode, escapeHtml, debounce, defaultState,
  nativeFetch,
} from './core.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const bridge = window.CheckCodeBridge || null;

// Встроенные коды из Teable (64 записи)
const BUILTINS = [{"id":"rec01","code":"17JUNELETSGO","status":"expired","label":"Ценные подарки","note":"Импорт из Teable","source":"teable"},{"id":"rec02","code":"PRIVETBLITZVTELEGE","status":"expired","label":"Ценные подарки","note":"Импорт из Teable","source":"teable"},{"id":"rec03","code":"OLDONRHM","status":"expired","label":"Ценные подарки","note":"Импорт из Teable","source":"teable"},{"id":"rec04","code":"MEGALIONISALEGEND","status":"expired","label":"Ценные подарки","note":"Импорт из Teable","source":"teable"},{"id":"rec05","code":"100KBUTWAIT125K","status":"expired","label":"Ценные подарки","note":"Импорт из Teable","source":"teable"},{"id":"rec06","code":"IRISH47","status":"expired","label":"Ценные подарки","note":"Импорт из Teable","source":"teable"},{"id":"rec07","code":"DEPZESOKPRIZEDEPZES","status":"expired","label":"Ценные подарки","note":"Импорт из Teable","source":"teable"},{"id":"rec08","code":"DOTAMEGAFON","status":"expired","label":"Ценные подарки","note":"Импорт из Teable","source":"teable"},{"id":"rec09","code":"HAPPYBDAYHVII","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec10","code":"HAPPYBDAYHVII2","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec11","code":"HAPPYBDAYHVII3","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec12","code":"HAPPYBDAYHVII4","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec13","code":"HAPPYBDAYHVII5","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec14","code":"HAPPYBDAYHVII6","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec15","code":"HAPPYBDAYHVII7","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec16","code":"HAPPYBDAYHVII8","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec17","code":"HAPPYBDAYHVII9","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec18","code":"HAPPYBDAYHVII10","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec19","code":"HAPPYBDAYHVII11","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec20","code":"PAPABOWI","status":"expired","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec21","code":"PAPABOWI2","status":"expired","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec22","code":"PAPABOWI3","status":"expired","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec23","code":"PAPABOWI4","status":"expired","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec24","code":"PAPABOWI5","status":"expired","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec25","code":"PAPABOWI6","status":"expired","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec26","code":"PAPABOWI7","status":"expired","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec27","code":"MEGALULZXC","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec28","code":"MEGALULZXC2","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec29","code":"OTSBONUS","status":"expired","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec30","code":"OTSBONUS2","status":"expired","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec31","code":"OTSBONUS3","status":"expired","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec32","code":"GARYCHARLES","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec33","code":"ANGRYCHARLES2","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec34","code":"ANGRYCHARLES3","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec35","code":"ANGRYCHARLES4","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec36","code":"ANGRYCHARLES5","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec37","code":"ANGRYCHARLES7","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec38","code":"ANGRYCHARLES8","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec39","code":"ANGRYCHARLES9","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec40","code":"ANGRYCHARLES10","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec41","code":"ANGRYCHARLES11","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec42","code":"ANGRYCHARLES12","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec43","code":"ANGRYCHARLES13","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec44","code":"ANGRYCHARLES14","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec45","code":"ANGRYCHARLES15","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec46","code":"KAKASHKATANKI","status":"expired","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec47","code":"FUNTANKS","status":"expired","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec48","code":"BRAWLFORTANKS","status":"expired","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec49","code":"GOLDENTICKETS","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec50","code":"GOLDENTICKETS2","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec51","code":"GOLDENTICKETS3","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec52","code":"GOLDENTICKETS4","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec53","code":"GOLDENTICKETS5","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec54","code":"GOLDENTICKETS6","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec55","code":"GOLDENTICKETS7","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec56","code":"GOLDENTICKETS8","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec57","code":"GOLDENTICKETS9","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec58","code":"GOLDENTICKETS10","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec59","code":"GOLDENTICKETS11","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec60","code":"GOLDENTICKETS12","status":"active","label":"Коллекция «Танки на прокачку»","note":"Импорт из Teable","source":"teable"},{"id":"rec61","code":"FERSTERBESTER","status":"active","label":"День рождения Лисы","note":"Импорт из Teable: https://t.me/s/bonuslesta","source":"teable"},{"id":"rec62","code":"HAPPYANIVLESTA","status":"active","label":"День рождения Лисы","note":"Импорт из Teable: https://t.me/s/bonuslesta","source":"teable"},{"id":"rec63","code":"RUSSIANHORAGA","status":"active","label":"День рождения Лисы","note":"Импорт из Teable: https://t.me/s/bonuslesta","source":"teable"},{"id":"rec64","code":"GRANDALTERNATIVE","status":"active","label":"День рождения Лисы","note":"Импорт из Teable: https://t.me/s/bonuslesta","source":"teable"}];

/* ─────────── Состояние ─────────── */

/** Версия встроенных кодов; увеличивать при обновлении builtin-набора */
const BUILTIN_REV = 1;

let state = loadState();
let currentTab = 'check';
let editingId = null;
let sheetStatus = 'active';
let checkResults = [];
let agentResults = [];
let updateInfo = null;
let nativeFetchCb; // eslint-disable-line no-unused-vars

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedState();
    const s = sanitizeState(JSON.parse(raw));
    return ensureBuiltins(s);
  } catch {
    return seedState();
  }
}

function ensureBuiltins(s) {
  if (s.builtinRev >= BUILTIN_REV) return s;
  const now = nowISO();
  const existing = new Set(s.codes.map((c) => c.code));
  let added = 0;
  for (const b of BUILTINS) {
    if (!existing.has(b.code)) {
      s.codes.push(sanitizeCodeRow({
        id: uid(), code: b.code, status: b.status, label: b.label || '',
        note: b.note || '', source: b.source || 'teable',
        createdAt: now, updatedAt: now,
      }));
      existing.add(b.code);
      added++;
    }
  }
  s.builtinRev = BUILTIN_REV;
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch {}
  if (added > 0) console.log('[CheckCode] Добавлено builtin-кодов:', added);
  return s;
}

function seedState() {
  const now = nowISO();
  const codes = BUILTINS.map((r) => sanitizeCodeRow({
    id: uid(), code: r.code, status: r.status, label: r.label || '',
    note: r.note || '', source: r.source || 'teable',
    createdAt: now, updatedAt: now,
  }));
  const s = { version: 1, builtinRev: BUILTIN_REV, codes,
    settings: { theme: 'dark', baseUrl: '', repo: 'vladimirgorodok/checkcode' } };
  return s;
}

const saveState = debounce(() => {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
}, 120);

/* ─────────── Утилиты UI ─────────── */
let toastTimer = 0;
function toast(msg, tone = '') {
  const el = $('#toast');
  el.textContent = msg;
  el.className = 'toast show ' + tone;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = 'toast ' + tone; }, 2400);
  haptic(8);
}

function haptic(ms = 8) {
  if (bridge && bridge.vibrate) { try { bridge.vibrate(ms); } catch {} }
  else if (navigator.vibrate) { try { navigator.vibrate(ms); } catch {} }
}

async function copyText(text) {
  try {
    if (bridge && bridge.copyText) { bridge.copyText(text); return true; }
    if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; }
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy'); ta.remove();
    return ok;
  } catch { return false; }
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'light' ? '#f4f6fc' : '#0b1020');
}

/* ─────────── Навигация ─────────── */
const SCREENS = { check: 'screenCheck', agent: 'screenAgent', base: 'screenBase' };

function switchTab(tab) {
  if (!SCREENS[tab]) return;
  currentTab = tab;
  Object.entries(SCREENS).forEach(([key, id]) => { $('#' + id).hidden = key !== tab; });
  $$('.nav-item').forEach((n) => n.classList.toggle('active', n.dataset.tab === tab));
  if (tab === 'base') renderBase();
  haptic(6);
}

$$('.nav-item').forEach((btn) => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));

/* ─────────── Проверка ─────────── */
const checkInput = $('#checkInput');

$('#checkBtn').addEventListener('click', runCheck);
$('#checkClearBtn').addEventListener('click', () => { checkInput.value = ''; checkInput.focus(); });
$('#checkPasteBtn').addEventListener('click', async () => {
  try {
    if (bridge && bridge.readClipboard) {
      const text = bridge.readClipboard();
      if (text) { checkInput.value = text; toast('Вставлено из буфера'); return; }
    }
    if (navigator.clipboard) {
      const text = await navigator.clipboard.readText();
      if (text) { checkInput.value = text; toast('Вставлено из буфера'); }
    }
  } catch { toast('Нет доступа к буферу', 'bad'); }
});

async function runCheck() {
  const codes = parseCodesInput(checkInput.value);
  if (!codes.length) { toast('Введите хотя бы один код', 'bad'); checkInput.focus(); return; }

  const btn = $('#checkBtn');
  btn.disabled = true;
  const prev = btn.innerHTML;
  btn.innerHTML = '<span class="loader-dot"></span><span>Проверяем…</span>';

  let remote = null;
  if (state.settings.baseUrl) remote = await fetchRemote();

  checkResults = codes.map((code) => {
    const row = findCode(state.codes, code);
    const remoteRow = remote ? remote.find((r) => normalizeCode(r.code) === code) : null;
    if (remoteRow) {
      return { code, status: remoteRow.status, found: true, note: 'База Teable', remote: true, rowId: row?.id };
    }
    if (row) {
      return { code, status: row.status, found: true, note: row.label || 'Локальная база', rowId: row.id };
    }
    return { code, status: 'unknown', found: false, note: 'Нет в базе', rowId: null };
  });

  btn.disabled = false;
  btn.innerHTML = prev;
  renderResults();
  haptic(20);
}

async function fetchRemote() {
  try {
    const url = new URL(state.settings.baseUrl);
    url.searchParams.set('take', '1000');
    const res = await fetch(url.toString(), { headers: { Accept: 'application/json' } });
    if (!res.ok) return null;
    const data = await res.json();
    const records = Array.isArray(data.records) ? data.records : Array.isArray(data) ? data : [];
    return records.map((rec) => {
      const f = rec.fields || rec;
      const code = f.code || f.Code || f['Код'] || f['код'] || '';
      const st = (f.status || f.Status || f['Статус'] || '').toString().toLowerCase();
      let status = 'unknown';
      if (/active|актив/.test(st)) status = 'active';
      else if (/used|использ/.test(st)) status = 'used';
      else if (/expired|истек|истёк/.test(st)) status = 'expired';
      return { code: normalizeCode(code), status };
    }).filter((r) => r.code);
  } catch { return null; }
}

function renderResults() {
  const section = $('#resultsSection');
  const empty = $('#checkEmpty');
  if (!checkResults.length) { section.hidden = true; empty.hidden = false; return; }
  section.hidden = false;
  empty.hidden = true;
  $('#resultsCount').textContent = checkResults.length;

  $('#resultsList').innerHTML = checkResults.map((r) => {
    const meta = STATUSES[r.status] || STATUSES.unknown;
    return `
      <div class="result-card ${meta.tone}">
        <div class="result-main">
          <div class="result-code">${escapeHtml(r.code)}</div>
          <div class="result-meta">
            <span class="badge ${meta.tone}">${meta.label}</span>
            <span class="result-note">${escapeHtml(r.note || '')}</span>
          </div>
        </div>
        <div class="result-actions">
          ${r.found ? '' : `<button class="mini-btn" data-act="save" data-code="${escapeHtml(r.code)}" title="В базу"><svg class="i"><use href="#i-plus"/></svg></button>`}
          <button class="mini-btn" data-act="copy" data-code="${escapeHtml(r.code)}" title="Копировать"><svg class="i"><use href="#i-copy"/></svg></button>
        </div>
      </div>`;
  }).join('');
}

$('#resultsList').addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const code = btn.dataset.code;
  if (btn.dataset.act === 'copy') {
    const ok = await copyText(code);
    toast(ok ? 'Скопировано: ' + code : 'Не удалось скопировать', ok ? '' : 'bad');
  } else if (btn.dataset.act === 'save') {
    addCodeRow({ code, status: 'active', label: '', note: 'Добавлено из проверки', source: 'check' });
    toast('Код добавлен в базу', 'ok');
    checkResults = checkResults.map((r) => r.code === normalizeCode(code)
      ? { ...r, found: true, status: 'active', note: 'Добавлено в базу' } : r);
    renderResults();
  }
});

$('#resultsCopyBtn').addEventListener('click', async () => {
  const ok = await copyText(checkResults.map((r) => r.code).join('\n'));
  toast(ok ? 'Список скопирован' : 'Не удалось', ok ? '' : 'bad');
});

/* ─────────── Агент ─────────── */
const agentInput = $('#agentInput');
$('#agentRunBtn').addEventListener('click', runAgent);
$('#agentClearBtn').addEventListener('click', () => { agentInput.value = ''; agentInput.focus(); });

function runAgent() {
  const text = agentInput.value.trim();
  if (!text) { toast('Вставьте текст поста или заметки', 'bad'); agentInput.focus(); return; }
  const found = extractCandidates(text, 40);
  agentResults = found.map((c) => {
    const row = findCode(state.codes, c.code);
    return { ...c, inBase: !!row, rowId: row?.id || null };
  });
  renderAgent();
  haptic(20);
  if (!agentResults.length) toast('Кодов в тексте не нашлось', 'bad');
}

function renderAgent() {
  const section = $('#agentSection');
  const empty = $('#agentEmpty');
  if (!agentResults.length) { section.hidden = true; empty.hidden = false; return; }
  section.hidden = false; empty.hidden = true;
  $('#agentCount').textContent = agentResults.length;

  $('#agentList').innerHTML = agentResults.map((r) => `
    <div class="result-card ${r.inBase ? 'ok' : 'mute'}">
      <div class="result-main">
        <div class="result-code">${escapeHtml(r.code)}</div>
        <div class="result-meta">
          ${r.inBase ? '<span class="badge ok">в базе</span>' : `<span class="badge mute">${escapeHtml(r.reason)}</span>`}
        </div>
      </div>
      <div class="result-actions">
        <button class="mini-btn" data-act="check" data-code="${escapeHtml(r.code)}" title="Проверить"><svg class="i"><use href="#i-shield"/></svg></button>
        ${r.inBase ? '' : `<button class="mini-btn primary" data-act="add" data-code="${escapeHtml(r.code)}" title="Добавить"><svg class="i"><use href="#i-plus"/></svg></button>`}
      </div>
    </div>`).join('');
}

$('#agentList').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const code = btn.dataset.code;
  if (btn.dataset.act === 'check') {
    switchTab('check');
    checkInput.value = code;
    runCheck();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else if (btn.dataset.act === 'add') {
    addCodeRow({ code, status: 'active', label: 'Найдено агентом', note: agentResults.find((r) => r.code === code)?.reason || '', source: 'agent' });
    toast('Код добавлен в базу', 'ok');
    const item = agentResults.find((r) => r.code === code);
    if (item) item.inBase = true;
    renderAgent();
  }
});

$('#agentAddAllBtn').addEventListener('click', () => {
  const fresh = agentResults.filter((r) => !r.inBase);
  if (!fresh.length) { toast('Все коды уже в базе'); return; }
  for (const r of fresh) {
    addCodeRow({ code: r.code, status: 'active', label: 'Найдено агентом', note: r.reason, source: 'agent' });
    r.inBase = true;
  }
  renderAgent();
  toast(`Добавлено: ${fresh.length}`, 'ok');
});

/* ─────────── База ─────────── */
let baseQuery = '';
let baseStatus = 'all';

$('#baseSearch').addEventListener('input', debounce((e) => { baseQuery = e.target.value.toLowerCase(); renderBase(); }, 120));

$('#baseFilters').addEventListener('click', (e) => {
  const btn = e.target.closest('.filter');
  if (!btn) return;
  baseStatus = btn.dataset.status;
  $$('#baseFilters .filter').forEach((f) => f.classList.toggle('active', f === btn));
  renderBase();
});

function renderBase() {
  const stats = summarize(state.codes);
  $('#statTotal').textContent = stats.total;
  $('#statActive').textContent = stats.active;
  $('#statUsed').textContent = stats.used;
  $('#statExpired').textContent = stats.expired;

  const list = $('#baseList');
  const empty = $('#baseEmpty');

  let rows = [...state.codes].sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  if (baseStatus !== 'all') rows = rows.filter((r) => r.status === baseStatus);
  if (baseQuery) {
    rows = rows.filter((r) =>
      r.code.toLowerCase().includes(baseQuery) ||
      (r.label || '').toLowerCase().includes(baseQuery) ||
      (r.note || '').toLowerCase().includes(baseQuery));
  }

  if (!rows.length) {
    list.innerHTML = '';
    empty.hidden = false;
    const anyCodes = state.codes.length > 0;
    empty.querySelector('h3').textContent = anyCodes ? 'Ничего не найдено' : 'База пуста';
    empty.querySelector('p').textContent = anyCodes
      ? 'Измените поиск или фильтр статуса.'
      : 'Добавьте первый код — вручную, из «Проверки» или через «Агент».';
    $('#baseEmptyAddBtn').hidden = anyCodes;
    return;
  }
  empty.hidden = true;

  list.innerHTML = rows.map((r) => {
    const meta = STATUSES[r.status] || STATUSES.unknown;
    return `
      <div class="base-row" data-id="${r.id}">
        <span class="status-dot ${meta.tone}"></span>
        <div class="base-main">
          <div class="base-code">${escapeHtml(r.code)}</div>
          <div class="base-sub">
            <span class="badge ${meta.tone}">${meta.label}</span>
            ${r.label ? `<span>${escapeHtml(r.label)}</span>` : ''}
            <span>${formatDateRu(r.updatedAt)}</span>
          </div>
        </div>
        <button class="mini-btn" data-copy="${escapeHtml(r.code)}" title="Копировать"><svg class="i"><use href="#i-copy"/></svg></button>
      </div>`;
  }).join('');
}

$('#baseList').addEventListener('click', async (e) => {
  const copyBtn = e.target.closest('button[data-copy]');
  if (copyBtn) {
    const ok = await copyText(copyBtn.dataset.copy);
    toast(ok ? 'Скопировано' : 'Не удалось', ok ? '' : 'bad');
    return;
  }
  const row = e.target.closest('.base-row');
  if (row) openCodeSheet(row.dataset.id);
});

$('#baseEmptyAddBtn').addEventListener('click', () => openCodeSheet(null));

/* ─────────── Реестр кодов ─────────── */
function addCodeRow({ code, status = 'active', label = '', note = '', source = 'manual' }) {
  const norm = normalizeCode(code);
  const existing = findCode(state.codes, norm);
  if (existing) {
    existing.status = status;
    existing.updatedAt = nowISO();
    if (label) existing.label = label;
    if (note) existing.note = note;
  } else {
    state.codes.unshift(sanitizeCodeRow({
      id: uid(), code: norm, status, label, note, source,
      createdAt: nowISO(), updatedAt: nowISO(),
    }));
  }
  saveState();
  renderBase();
}

/* ─────────── Шит кода ─────────── */
const codeSheet = $('#codeSheet');

function openCodeSheet(id) {
  editingId = id;
  const row = id ? state.codes.find((r) => r.id === id) : null;
  $('#codeSheetTitle').textContent = row ? 'Код' : 'Новый код';
  $('#codeValue').value = row?.code || '';
  $('#codeLabel').value = row?.label || '';
  $('#codeNote').value = row?.note || '';
  setSheetStatus(row?.status && STATUSES[row.status] && row.status !== 'unknown' ? row.status : 'active');
  $('#codeDeleteBtn').hidden = !row;
  $('#codeError').classList.remove('show');
  codeSheet.hidden = false;
  setTimeout(() => { if (!row) $('#codeValue').focus(); }, 200);
}

function setSheetStatus(status) {
  sheetStatus = status;
  $$('#codeStatus button').forEach((b) => b.classList.toggle('active', b.dataset.value === status));
}

$('#codeStatus').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-value]');
  if (btn) setSheetStatus(btn.dataset.value);
});

function closeSheet(id) { $('#' + id).hidden = true; }
document.addEventListener('click', (e) => {
  const closer = e.target.closest('[data-close]');
  if (closer) closeSheet(closer.dataset.close);
});

$('#codeForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const res = validateCode($('#codeValue').value);
  if (!res.ok) {
    $('#codeError').textContent = res.reason;
    $('#codeError').classList.add('show');
    return;
  }
  const label = $('#codeLabel').value.trim();
  const note = $('#codeNote').value.trim();

  if (editingId) {
    const row = state.codes.find((r) => r.id === editingId);
    if (row) {
      row.code = res.code;
      row.status = sheetStatus;
      row.label = label;
      row.note = note;
      row.updatedAt = nowISO();
    }
  } else {
    addCodeRow({ code: res.code, status: sheetStatus, label, note, source: 'manual' });
  }
  saveState();
  renderBase();
  closeSheet('codeSheet');
  toast(editingId ? 'Сохранено' : 'Код добавлен', 'ok');
  if (checkResults.length) renderResults();
});

$('#codeDeleteBtn').addEventListener('click', () => {
  if (!editingId) return;
  const row = state.codes.find((r) => r.id === editingId);
  state.codes = state.codes.filter((r) => r.id !== editingId);
  saveState();
  renderBase();
  closeSheet('codeSheet');
  toast('Код удалён: ' + (row?.code || ''), 'bad');
});

/* ─────────── Настройки ─────────── */
$('#settingsBtn').addEventListener('click', () => {
  $('#baseUrlInput').value = state.settings.baseUrl || '';
  $('#repoInput').value = state.settings.repo || '';
  $('#appVersion').textContent = APP_VERSION;
  setThemeSwitch(state.settings.theme);
  $('#settingsSheet').hidden = false;
});

function setThemeSwitch(theme) {
  $$('#themeSwitch button').forEach((b) => b.classList.toggle('active', b.dataset.value === theme));
}

$('#themeSwitch').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-value]');
  if (!btn) return;
  state.settings.theme = btn.dataset.value;
  applyTheme(state.settings.theme);
  setThemeSwitch(state.settings.theme);
  saveState();
});

$('#baseUrlInput').addEventListener('change', (e) => {
  state.settings.baseUrl = e.target.value.trim();
  saveState();
  toast(state.settings.baseUrl ? 'Адрес базы сохранён' : 'Удалённая база отключена');
});

$('#repoInput').addEventListener('change', (e) => {
  const v = e.target.value.trim();
  state.settings.repo = v.includes('/') ? v : state.settings.repo;
  saveState();
  toast('Репозиторий обновлений сохранён');
});

/* Экспорт/импорт */
$('#exportBtn').addEventListener('click', () => {
  const payload = JSON.stringify({ app: 'CheckCode Pro', version: APP_VERSION, exportedAt: nowISO(), codes: state.codes }, null, 2);
  const name = `checkcode-backup-${new Date().toISOString().slice(0, 10)}.json`;
  if (bridge && bridge.exportFile) {
    try { bridge.exportFile(name, payload); toast('Сохраняем файл…'); return; } catch {}
  }
  const blob = new Blob([payload], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('Экспорт готов', 'ok');
});

$('#importBtn').addEventListener('click', () => {
  if (bridge && bridge.importFile) { try { bridge.importFile(); return; } catch {} }
  $('#importFile').click();
});

$('#importFile').addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => importJSON(String(reader.result));
  reader.readAsText(file);
  e.target.value = '';
});

/* ─────────── Импорт из Teable ─────────── */
$('#teableImportBtn').addEventListener('click', importFromTeable);

async function importFromTeable() {
  const link = $('#teableLinkInput').value.trim();
  if (!link || !link.startsWith('https://app.teable.ai/s/')) {
    toast('Вставьте ссылку вида https://app.teable.ai/s/...', 'bad');
    return;
  }
  const shareId = link.split('/s/')[1]?.split('?')[0]?.split('/')[0];
  if (!shareId) { toast('Не удалось распознать shareId из ссылки', 'bad'); return; }

  const statusEl = $('#teableStatus');
  statusEl.textContent = 'Получаем данные…';

  // На устройстве — открываем overlay WebView (обходит Cloudflare)
  if (bridge && bridge.importTeable) {
    statusEl.textContent = 'Открываем Teable…';
    try { bridge.importTeable(link); } catch (e) {
      toast('Не удалось открыть: ' + e.message, 'bad');
      statusEl.textContent = '';
    }
    return;
  }

  // fallback: прямой fetch
  try {
    const text = await nativeFetch(`https://app.teable.ai/s/${shareId}`);
    const m = text.match(/<script id="__NEXT_DATA__"[^>]*>([^<]+)<\/script>/);
    if (!m) { toast('Не удалось найти данные на странице', 'bad'); statusEl.textContent = ''; return; }

    const nextData = JSON.parse(m[1]);
    const pageProps = nextData?.props?.pageProps;
    if (!pageProps?.recordsServerData?.records) {
      toast('В таблице нет записей', 'bad');
      statusEl.textContent = '';
      return;
    }
    mergeTeableRecords(pageProps);
  } catch (err) {
    toast('Ошибка: ' + err.message, 'bad');
    statusEl.textContent = '';
  }
}

/** Коллбэк от нативного overlay WebView */
window.__onTeableData = (rawJson) => {
  try {
    const nextData = JSON.parse(rawJson);
    const pp = nextData?.props?.pageProps || nextData;
    if (!pp.recordsServerData?.records) {
      toast('В таблице нет записей', 'bad');
      $('#teableStatus').textContent = '';
      return;
    }
    mergeTeableRecords(pp);
  } catch (err) {
    toast('Ошибка разбора: ' + err.message, 'bad');
    $('#teableStatus').textContent = '';
  }

  function mergeTeableRecords(pageProps) {
    const records = pageProps.recordsServerData.records;
    const fields = pageProps.fieldServerData || [];
    const fieldNameToId = {};
    fields.forEach((f) => { fieldNameToId[f.name] = f.id; });

    const codeField = fieldNameToId['Код'] || 'fldzE0gw5OWkmkHh6xD';
    const statusField = fieldNameToId['Статус'] || 'fld3TxijhTIyr0v7Xic';
    const commentField = fieldNameToId['Комментарий'] || 'fldcRMSIaJrLLMcRA9U';
    const sourceField = fieldNameToId['Источник'];
    const statusMap = { 'Активен': 'active', 'Использован': 'used', 'Заблокирован': 'expired' };

    let added = 0;
    records.forEach((r) => {
      const f = r.fields || {};
      const code = (f[codeField] || f['Код'] || '').toString().trim();
      if (!code) return;
      if (findCode(state.codes, code)) return;
      const rawStatus = (f[statusField] || '').toString();
      const status = statusMap[rawStatus] || 'active';
      const label = (f[commentField] || '').toString().slice(0, 80);
      const source = sourceField ? (f[sourceField] || '') : '';
      const note = 'Импорт Teable' + (source ? ': ' + source : '');
      state.codes.push(sanitizeCodeRow({
        id: uid(), code, status, label, note, source: 'teable',
        createdAt: nowISO(), updatedAt: nowISO(),
      }));
      added++;
    });

    if (added) { saveState(); renderBase(); }
    toast(`Добавлено кодов: ${added}`, added ? 'ok' : '');
    const st = $('#teableStatus');
    if (st) st.textContent = added ? `Добавлено: ${added}` : 'Новых кодов нет';
  }
};

/* ─────────── Автопоиск в Агенте ─────────── */
const AGENT_SOURCES = [
  'https://t.me/s/bonuslesta',
  'https://vk.com/bonuslesta',
];

$('#agentAutoBtn').addEventListener('click', runAgentAutoSearch);

async function runAgentAutoSearch() {
  const statusEl = $('#agentAutoStatus');
  statusEl.textContent = 'Сканируем…';
  const btn = $('#agentAutoBtn');
  const prev = btn.innerHTML;
  btn.innerHTML = '<span class="loader-dot"></span><span>Поиск…</span>';
  btn.disabled = true;

  const allTexts = [];

  for (const source of AGENT_SOURCES) {
    try {
      let text = '';
      if (bridge && bridge.fetchText) {
        text = await nativeFetch(source);
      } else {
        const res = await fetch(source);
        if (res.ok) text = await res.text();
        else text = '';
      }
      if (text) allTexts.push(text);
    } catch (e) {
      // ignore per-source errors
    }
  }

  btn.innerHTML = prev;
  btn.disabled = false;

  const allFound = [];
  const seenCodes = new Set();

  for (const text of allTexts) {
    const found = extractCandidates(text, 40);
    for (const c of found) {
      if (!seenCodes.has(c.code)) {
        seenCodes.add(c.code);
        const row = findCode(state.codes, c.code);
        allFound.push({ ...c, inBase: !!row, rowId: row?.id || null });
      }
    }
  }

  if (!allFound.length) {
    statusEl.textContent = 'Кодов не найдено (возможно CORS)';
    toast('Автопоиск не нашёл коды. Вставьте текст вручную.', 'bad');
    return;
  }

  agentResults = allFound;
  renderAgent();
  statusEl.textContent = `Найдено: ${allFound.length}`;
  toast(`Автопоиск: ${allFound.length} кодов`, 'ok');
}

window.__onImportText = (text) => importJSON(text);

function importJSON(text) {
  try {
    const data = JSON.parse(text);
    const rows = (data.codes || data.rows || data || []);
    if (!Array.isArray(rows)) throw new Error('bad');
    let added = 0, updated = 0;
    for (const raw of rows) {
      const row = sanitizeCodeRow(raw);
      if (!row.code) continue;
      const existing = findCode(state.codes, row.code);
      if (existing) { Object.assign(existing, { ...row, id: existing.id }); updated++; }
      else { state.codes.push(row); added++; }
    }
    saveState();
    renderBase();
    toast(`Импорт: +${added}, обновлено ${updated}`, 'ok');
  } catch {
    toast('Не удалось прочитать файл', 'bad');
  }
}

/* ─────────── Обновления ─────────── */
$('#checkUpdatesBtn').addEventListener('click', () => checkUpdates(true));

async function checkUpdates(manual = false) {
  const repo = state.settings.repo;
  if (!repo || !repo.includes('/')) { if (manual) toast('Укажите репозиторий owner/repo', 'bad'); return; }
  const status = $('#updateStatus');
  if (manual && status) status.textContent = 'Проверяем…';
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (res.status === 404) throw new Error('Нет релизов');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    const latest = String(data.tag_name || data.name || '').replace(/^v/i, '');
    if (!latest) throw new Error('Нет версии');
    if (compareVersions(latest, APP_VERSION) > 0) {
      const asset = (data.assets || []).find((a) => /\.apk$/i.test(a.name));
      updateInfo = { version: latest, url: asset?.browser_download_url || data.html_url, name: data.name || latest };
      showUpdateBanner();
      if (manual) toast(`Доступна версия ${latest}`, 'ok');
    } else {
      updateInfo = null;
      hideUpdateBanner();
      if (manual) toast('У вас последняя версия', 'ok');
    }
  } catch (err) {
    if (manual) toast('Проверка не удалась: ' + err.message, 'bad');
    if (status) status.textContent = 'Не удалось проверить';
  } finally {
    if (status) status.innerHTML = `Версия <span id="appVersion">${APP_VERSION}</span>`;
  }
}

function showUpdateBanner() {
  const banner = $('#updateBanner');
  $('#updateBannerText').textContent = `Доступна версия ${updateInfo.version}`;
  banner.hidden = false;
  const btn = $('#updateBtn');
  btn.hidden = false;
  btn.classList.add('pulse');
}

function hideUpdateBanner() {
  $('#updateBanner').hidden = true;
  $('#updateBtn').hidden = true;
}

function openUpdate() {
  if (!updateInfo) return;
  if (bridge && bridge.openUrl) { try { bridge.openUrl(updateInfo.url); return; } catch {} }
  window.location.href = updateInfo.url;
}

$('#updateBtn').addEventListener('click', openUpdate);
$('#updateBannerBtn').addEventListener('click', openUpdate);

/* ─────────── FAB ─────────── */
$('#fabAdd').addEventListener('click', () => openCodeSheet(null));

/* ─────────── Safe area (нативная оболочка) ─────────── */
window.__applySafeArea = (top, right, bottom, left) => {
  const root = document.documentElement.style;
  root.setProperty('--safe-top', Math.max(0, top) + 'px');
  root.setProperty('--safe-bottom', Math.max(0, bottom) + 'px');
};

/* ─────────── Инициализация ─────────── */
applyTheme(state.settings.theme);
renderBase();
setTimeout(() => checkUpdates(false), 1200);

window.__appBack = () => {
  if (!$('#codeSheet').hidden) { closeSheet('codeSheet'); return true; }
  if (!$('#settingsSheet').hidden) { closeSheet('settingsSheet'); return true; }
  if (currentTab !== 'check') { switchTab('check'); return true; }
  return false;
};