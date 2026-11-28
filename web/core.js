/* CheckCode Pro — ядро: чистые функции без DOM */

// APP_VERSION — читаем из нативного моста или fallback
const bridge = typeof window !== 'undefined' && window.CheckCodeBridge;
export const APP_VERSION = (bridge && bridge.appVersion)
  ? bridge.appVersion()
  : '1.0.3';
export const STORAGE_KEY = 'checkcode.v1';
export const MAX_CODES = 200;

export const STATUSES = {
  active:  { label: 'Активен',      short: 'активен',   tone: 'ok' },
  used:    { label: 'Использован',  short: 'использован', tone: 'warn' },
  expired: { label: 'Истёк',        short: 'истёк',     tone: 'bad' },
  unknown: { label: 'Не найден',    short: 'не найден', tone: 'mute' },
};

export const CODE_SOURCES = {
  manual: 'Вручную',
  agent: 'Агент',
  check: 'Проверка',
  import: 'Импорт',
};

export function uid() {
  return 'c_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function nowISO() {
  return new Date().toISOString();
}

export function formatDateRu(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('ru-RU', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTimeRu(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('ru-RU', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

/** Нормализация кода: убираем пробелы по краям, приводим к верхнему регистру. */
export function normalizeCode(raw) {
  return String(raw || '').trim().replace(/\s+/g, '').toUpperCase();
}

const CODE_RE = /^[A-Z0-9][A-Z0-9._-]{2,31}$/;

export function validateCode(raw) {
  const code = normalizeCode(raw);
  if (!code) return { ok: false, code, reason: 'Пустой код' };
  if (code.length < 3) return { ok: false, code, reason: 'Минимум 3 символа' };
  if (code.length > 32) return { ok: false, code, reason: 'Максимум 32 символа' };
  if (!CODE_RE.test(code)) return { ok: false, code, reason: 'Только латиница, цифры и . _ -' };
  return { ok: true, code, reason: '' };
}

/** Разбор ввода: строки, запятые, точки с запятой, пробелы, переносы. */
export function parseCodesInput(text, limit = 500) {
  const chunks = String(text || '')
    .split(/[\s,;|/\\]+/)
    .map(normalizeCode)
    .filter(Boolean);
  const seen = new Set();
  const out = [];
  for (const c of chunks) {
    if (seen.has(c)) continue;
    seen.add(c);
    out.push(c);
    if (out.length >= limit) break;
  }
  return out;
}

/** Кандидаты-коды в произвольном тексте (пост из Telegram/VK, статья). */
const STOP = new Set([
  'HTTP', 'HTTPS', 'WWW', 'COM', 'RU', 'ORG', 'NET', 'THE', 'AND', 'FOR', 'YOU', 'ALL',
  'NEW', 'GET', 'USE', 'CODE', 'PROMO', 'LINK', 'MORE', 'FREE', 'WITH', 'THIS', 'THAT',
  'HTML', 'NULL', 'TRUE', 'FALSE', 'JS', 'CSS', 'PHP', 'API', 'URL', 'URI', 'JSON',
  'TELEGRAM', 'VKONTAKTE', 'YOUTUBE', 'DISCORD', 'INSTAGRAM', 'TIKTOK', 'TWITTER',
  'LESTA', 'TANKS', 'TANKI', 'WOT', 'LESTA', 'TANK', 'BONUS', 'BONUSY',
  'PROMOKOD', 'PROMOCODE', 'PROMOCODE', 'СЕГОДНЯ', 'ЗАВТРА', 'ПОСЛЕ', 'БОЛЬШЕ',
  'ВСЕМ', 'ТОЛЬКО', 'НАШИ', 'НОВЫЙ', 'НОВОЕ', 'ССЫЛКА', 'ССЫЛКЕ', 'ПОДРОБНЕЕ',
  'ПОДАРОК', 'ПОДАРКИ', 'АКЦИЯ', 'АКЦИИ', 'БОНУС', 'БОНУСЫ', 'ПРОМОКОД', 'ПРОМОКОДЫ',
  'КУПОН', 'КУПОНЫ', 'СКИДКА', 'СКИДКИ', 'КОД', 'КОДЫ', 'ИГРА', 'ИГРЕ', 'ИГРУ',
]);

export function extractCandidates(text, limit = 40) {
  const src = String(text || '');
  const results = [];
  const seen = new Set();

  const push = (code, reason, index) => {
    let c = normalizeCode(code);
    c = c.replace(/^[._-]+/, '').replace(/[._-]+$/, '');
    if (!c || seen.has(c)) return;
    if (!/^[A-Z0-9][A-Z0-9._-]{2,31}$/.test(c)) return;
    if (STOP.has(c)) return;
    if (/^[0-9]+$/.test(c) && c.length < 5) return; // слишком короткие числовые
    seen.add(c);
    results.push({ code: c, reason, index });
  };

  // 1) коды рядом с ключевыми словами (в пределах строки, до 6 подряд)
  const kw = /(промокод[а-яё]*|промо\s*код[а-яё]*|купон[а-яё]*|код[а-яё]*|code[a-z]*|promo[a-z]*|coupon[a-z]*|бонус[а-яё]*|bonus[a-z]*|скидк[а-яё]*)\s*[:№#\-]?\s*/gi;
  let m;
  while ((m = kw.exec(src))) {
    let tail = src.slice(m.index + m[0].length, m.index + m[0].length + 100);
    const nl = tail.indexOf('\n');
    if (nl >= 0) tail = tail.slice(0, nl);
    // обрезаем на первом предложении/восклицании
    tail = tail.split(/[.!?]/)[0] || tail;
    const list = tail.match(/[A-Za-z0-9][A-Za-z0-9._-]{2,31}|[А-Яа-яЁё]+/g) || [];
    let count = 0;
    for (const t of list) {
      if (count >= 6) break;
      if (/^[А-Яа-яЁё]/.test(t)) break; // упёрлись в русское слово
      const before = results.length;
      push(t, 'рядом с ключевым словом', m.index + m[0].length);
      if (results.length > before) count++;
    }
  }

  // 2) токены с цифрами и латиницей (классические промокоды)
  const tok = /\b[A-Za-z0-9][A-Za-z0-9._-]{3,31}\b/g;
  while ((m = tok.exec(src))) {
    const t = m[0];
    const hasDigit = /[0-9]/.test(t);
    const hasLetter = /[A-Za-z]/.test(t);
    if (!(hasDigit && hasLetter)) continue;
    push(t, 'похоже на код', m.index);
  }

  // 3) слова только из заглавных латинских букв (например FERSTERBESTER)
  const caps = /\b[A-Z][A-Z0-9._-]{4,31}\b/g;
  while ((m = caps.exec(src))) {
    const t = m[0];
    if (!/^[A-Z]/.test(t)) continue;
    if (/[a-z]/.test(t)) continue;
    push(t, 'слово заглавными', m.index);
  }

  results.sort((a, b) => a.index - b.index);
  return results.slice(0, limit);
}

/** Сравнение версий вида 1.2.3 (возврат 1 / 0 / -1). */
export function compareVersions(a, b) {
  const pa = String(a || '0').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b || '0').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const x = pa[i] || 0;
    const y = pb[i] || 0;
    if (x > y) return 1;
    if (x < y) return -1;
  }
  return 0;
}

export function sanitizeCodeRow(row) {
  const code = normalizeCode(row?.code);
  const status = STATUSES[row?.status] ? row.status : 'unknown';
  return {
    id: String(row?.id || uid()),
    code,
    status,
    label: String(row?.label || '').slice(0, 80),
    note: String(row?.note || '').slice(0, 400),
    source: CODE_SOURCES[row?.source] ? row.source : 'manual',
    createdAt: String(row?.createdAt || nowISO()),
    updatedAt: String(row?.updatedAt || nowISO()),
  };
}

export function defaultState() {
  return {
    version: 1,
    builtinRev: 0,
    codes: [],
    settings: {
      theme: 'dark',
      baseUrl: '',
      repo: 'vladimirgorodok/checkcode',
    },
  };
}

export function sanitizeState(raw) {
  const base = defaultState();
  if (!raw || typeof raw !== 'object') return base;
  const codes = Array.isArray(raw.codes)
    ? raw.codes.map(sanitizeCodeRow).filter((r) => r.code).slice(0, MAX_CODES)
    : [];
  const settings = {
    theme: raw.settings?.theme === 'light' ? 'light' : 'dark',
    baseUrl: typeof raw.settings?.baseUrl === 'string' ? raw.settings.baseUrl.slice(0, 300) : '',
    repo: typeof raw.settings?.repo === 'string' && raw.settings.repo.includes('/')
      ? raw.settings.repo.slice(0, 120)
      : base.settings.repo,
  };
  return { version: 1, builtinRev: typeof raw.builtinRev === 'number' ? raw.builtinRev : 0, codes, settings };
}

export function summarize(codes) {
  const by = { active: 0, used: 0, expired: 0, unknown: 0 };
  for (const c of codes) by[c.status] = (by[c.status] || 0) + 1;
  return { total: codes.length, ...by };
}

export function findCode(codes, code) {
  const c = normalizeCode(code);
  return codes.find((row) => row.code === c) || null;
}

export function escapeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function debounce(fn, wait = 200) {
  let t = 0;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
}

/**
 * Нативный HTTP-мост — выполняет GET-запрос без CORS.
 * Если мост недоступен, использует обычный fetch (может не сработать из-за CORS).
 */
let fetchCallbacks = {};
let fetchIdCounter = 0;

export async function nativeFetch(url) {
  if (bridge && bridge.nextFetchId) {
    return new Promise((resolve, reject) => {
      const id = bridge.nextFetchId();
      fetchCallbacks[id] = (ok, data) => {
        delete fetchCallbacks[id];
        if (ok) resolve(data);
        else reject(new Error(data));
      };
      bridge.fetchText(url, id);
    });
  }
  // fallback
  const res = await fetch(url);
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return res.text();
}

window.__onFetch = (id, ok, data) => {
  const cb = fetchCallbacks[id];
  if (cb) cb(ok, data);
};
