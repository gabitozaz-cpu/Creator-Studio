(() => {
'use strict';

/* ============ Conexão com o banco (Supabase) ============ */
const { SUPABASE_URL, SUPABASE_KEY } = window.CS_CONFIG;
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});

/* ============ Utilitários ============ */
const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseYmd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const todayStr = () => ymd(new Date());
const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
const WD = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const WDS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const longDate = (s) => { const d = parseYmd(s); return `${WD[d.getDay()]}, ${d.getDate()} de ${MONTHS[d.getMonth()]}`; };
const mondayOf = (s) => { const d = parseYmd(s); const k = (d.getDay() + 6) % 7; return addDays(s, -k); };
const fmtTime = (t) => (t ? String(t).slice(0, 5) : '');
const initial = (n) => (String(n || '?').trim()[0] || '?').toUpperCase();

const KINDS = { organico: 'Orgânico', shop: 'TikTok Shop', outra: 'Outra campanha' };
const IDEA_CATS = ['TikTok Shop', 'Lifestyle', 'Beleza', 'Moda', 'Pets', 'Veterinária', 'Humor', 'Vlog', 'Storytelling', 'Parcerias', 'Tendências', 'Outros'];

const ICON = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 11 12 4.5l7.5 6.5v8a1 1 0 0 1-1 1h-4v-5.5h-5V20h-4a1 1 0 0 1-1-1z"/><path d="M12 11.6c-.8-.8-2-.2-1.9.8.1.9 1.2 1.4 1.9 2 .7-.6 1.8-1.1 1.9-2 .1-1-1.1-1.6-1.9-.8z"/></svg>',
  cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5.5" width="16" height="14.5" rx="4"/><path d="M8.5 3.5v3.5M15.5 3.5v3.5M4 10h16"/><path d="M12 17.4c-1.6-1.2-2.8-2.1-2.8-3.3 0-.9.7-1.5 1.5-1.5.5 0 1 .3 1.3.7.3-.4.8-.7 1.3-.7.8 0 1.5.6 1.5 1.5 0 1.2-1.2 2.1-2.8 3.3z"/></svg>',
  idea: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5l1.7 4.3 4.3 1.7-4.3 1.7L12 15.5l-1.7-4.3L6 9.5l4.3-1.7z"/><path d="M18.5 15l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/><path d="M6 16l.5 1.2 1.2.5-1.2.5L6 19.4l-.5-1.2-1.2-.5 1.2-.5z"/></svg>',
  cast: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 12.5c-2.6 0-5 2.4-5 4.6 0 1.6 1.3 2.4 2.7 2.4.9 0 1.5-.4 2.3-.4s1.4.4 2.3.4c1.4 0 2.7-.8 2.7-2.4 0-2.2-2.4-4.6-5-4.6z"/><ellipse cx="6.2" cy="10" rx="1.5" ry="2"/><ellipse cx="10" cy="6.7" rx="1.5" ry="2"/><ellipse cx="14" cy="6.7" rx="1.5" ry="2"/><ellipse cx="17.8" cy="10" rx="1.5" ry="2"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8.5" r="3.6"/><path d="M5 20c.8-4 3.6-6 7-6s6.2 2 7 6"/></svg>',
  cat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 9.5V4.8l3.6 2.4a8 8 0 0 1 6.8 0L19 4.8v4.7c.6 1 1 2.2 1 3.4 0 4-3.6 6.6-8 6.6s-8-2.6-8-6.6c0-1.2.4-2.4 1-3.4z"/><path d="M9.2 12.2v.5M14.8 12.2v.5"/><path d="M10.8 15.2c.4.5 1 .7 1.2.7s.8-.2 1.2-.7"/></svg>',
  bow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 12.2C9.5 9.2 6 7.2 4.4 8.6c-1.4 1.3-.9 5 .4 6.8 1.3 1.6 4.5 1 7.2-3.2z"/><path d="M12 12.2c2.5-3 6-5 7.6-3.6 1.4 1.3.9 5-.4 6.8-1.3 1.6-4.5 1-7.2-3.2z"/><circle cx="12" cy="12.2" r="1.6"/><path d="M11 13.8 9.2 19.5M13 13.8l1.8 5.7"/></svg>',
  sparkle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5l1.7 4.3 4.3 1.7-4.3 1.7L12 15.5l-1.7-4.3L6 9.5l4.3-1.7z"/><path d="M18.5 15l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/></svg>',
  cherry: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="7" cy="16.5" r="3.5"/><circle cx="17.5" cy="17" r="3.5"/><path d="M7 13C7.5 8 10 5 14 4M17.5 13.5C17 9 15 6 14 4"/><path d="M14 4c2.5-.8 4.5-.2 6 1.2-2.3 1.2-4.3 1.1-6-1.2z"/></svg>',
  flower: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path transform="rotate(0 12 12)" d="M12 9.6C10.6 8 10.4 5 12 3.6c1.6 1.4 1.4 4.4 0 6z"/><path transform="rotate(72 12 12)" d="M12 9.6C10.6 8 10.4 5 12 3.6c1.6 1.4 1.4 4.4 0 6z"/><path transform="rotate(144 12 12)" d="M12 9.6C10.6 8 10.4 5 12 3.6c1.6 1.4 1.4 4.4 0 6z"/><path transform="rotate(216 12 12)" d="M12 9.6C10.6 8 10.4 5 12 3.6c1.6 1.4 1.4 4.4 0 6z"/><path transform="rotate(288 12 12)" d="M12 9.6C10.6 8 10.4 5 12 3.6c1.6 1.4 1.4 4.4 0 6z"/><circle cx="12" cy="12" r="2"/></svg>',
  heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20c-5-3.6-8-6.2-8-9.8C4 7.7 5.9 6 8.1 6c1.5 0 2.9.8 3.9 2.2C13 6.8 14.4 6 15.9 6 18.1 6 20 7.7 20 10.2c0 3.6-3 6.2-8 9.8z"/></svg>',
  cloud: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18.5a4 4 0 0 1-.6-7.95 5.5 5.5 0 0 1 10.6 1.2A3.4 3.4 0 0 1 17 18.5z"/></svg>',
  bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 8.5h13l-1 11h-11z"/><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5"/><path d="M12 11.8l.5 1.2 1.2.5-1.2.5-.5 1.2-.5-1.2-1.2-.5 1.2-.5z"/></svg>',
  gift: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="9.5" width="16" height="10.5" rx="2.5"/><path d="M3.5 9.5h17V7h-17zM12 7v13"/><path d="M12 7C10 4 6.5 4.5 7 6.4c.3 1 2.5.6 5 .6zM12 7c2-3 5.5-2.5 5-.6-.3 1-2.5.6-5 .6z"/></svg>',
  mega: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.5v3a1 1 0 0 0 1 1h2.5l7 4V5.5l-7 4H5a1 1 0 0 0-1 1z"/><path d="M18 9.5a3.5 3.5 0 0 1 0 5M7.8 14.5l1 4.5H11l-.8-3.7"/></svg>',
  live: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="6.5" width="13" height="11" rx="3.5"/><path d="M16.5 10.5l4-2.3v7.6l-4-2.3"/><circle cx="8" cy="12" r="1" fill="currentColor"/></svg>',
  hook: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19 15 9"/><path d="M16 4l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/><path d="M19 13l.5 1.2 1.2.5-1.2.5-.5 1.2-.5-1.2-1.2-.5 1.2-.5z"/></svg>',
  comment: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-7l-4 3.5V16.5H5A1.5 1.5 0 0 1 3.5 15V7A1.5 1.5 0 0 1 5 5.5z"/><path d="M12 14.2c-2-1.4-3-2.3-3-3.4 0-.8.6-1.4 1.4-1.4.6 0 1.2.3 1.6.9.4-.6 1-.9 1.6-.9.8 0 1.4.6 1.4 1.4 0 1.1-1 2-3 3.4z"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/></svg>',
  bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/></svg>',
  polaroid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3.5" width="14" height="17" rx="2.5"/><rect x="7.5" y="6" width="9" height="8" rx="1.2"/><path d="M8 17.5h5"/></svg>',
  frame: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4.5" width="16" height="15" rx="3.5"/><circle cx="9" cy="10" r="1.6"/><path d="M4.5 17l4.5-4.5 3.5 3.5 2.5-2.5 5 4.5"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>',
  left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 6l-6 6 6 6"/></svg>',
  right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 6l6 6-6 6"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 14.5l6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9.5l6 6 6-6"/></svg>',
  more: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="2.4"/><circle cx="16.5" cy="8" r="2.4"/><circle cx="8" cy="16.5" r="2.4"/><circle cx="16.5" cy="16.5" r="2.4"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  starf: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="M12 3.5l2.5 5.2 5.7.8-4.1 4 1 5.7L12 16.5 6.9 19.2l1-5.7-4.1-4 5.7-.8z"/></svg>',
  staro: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 3.5l2.5 5.2 5.7.8-4.1 4 1 5.7L12 16.5 6.9 19.2l1-5.7-4.1-4 5.7-.8z"/></svg>'
};

/* ============ Estado ============ */
const CS = window.CS = { ext: { views: {}, actions: {}, forms: {}, loaders: [] } };
const S = {
  user: null, profile: null, goals: null,
  cast: [], ideas: [], contents: [],
  view: 'home', mode: 'day', date: todayStr(), monthRef: todayStr().slice(0, 7),
  ideaQ: '', ideaCat: 'Todas', ideaFav: false,
  urls: {}, authMode: 'in', booting: true, setupMissing: false
};

/* ============ Mensagens ============ */
let toastTimer;
function toast(msg, isErr = false) {
  const t = $('#toast');
  t.textContent = msg;
  t.className = 'show' + (isErr ? ' err' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.className = ''; }, isErr ? 4200 : 2200);
}
function friendlyError(err) {
  const m = String(err?.message || err || '');
  if (/failed to fetch|network|load failed/i.test(m)) return 'Sem conexão com a internet. Nada foi salvo.';
  if (/invalid login/i.test(m)) return 'E-mail ou senha incorretos.';
  if (/already registered|already been registered/i.test(m)) return 'Esse e-mail já tem cadastro. Tente entrar.';
  if (/email not confirmed/i.test(m)) return 'Confirme seu e-mail primeiro (veja sua caixa de entrada).';
  if (/password/i.test(m) && /6|short|weak/i.test(m)) return 'A senha precisa ter pelo menos 6 caracteres.';
  if (/rate limit|too many/i.test(m)) return 'Muitas tentativas. Aguarde um pouco e tente de novo.';
  return m || 'Algo deu errado. Tente novamente.';
}

/* ============ Sheets / confirmação ============ */
function openSheet(html) {
  closeSheet();
  const root = $('#sheet-root');
  root.innerHTML = `<div class="overlay" data-act="overlay"><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div></div>`;
  document.body.style.overflow = 'hidden';
}
function closeSheet() {
  $('#sheet-root').innerHTML = '';
  document.body.style.overflow = '';
}
function confirmBox(title, text, okLabel = 'Excluir') {
  return new Promise((resolve) => {
    openSheet(`
      <div class="head"><h2>${esc(title)}</h2></div>
      <p class="muted">${esc(text)}</p>
      <div class="actions">
        <button class="btn danger" data-act="confirm-yes">${esc(okLabel)}</button>
        <button class="btn soft" data-act="confirm-no">Cancelar</button>
      </div>`);
    window.__confirmResolve = (v) => { closeSheet(); window.__confirmResolve = null; resolve(v); };
  });
}

/* ============ Dados: carregar ============ */
const isMissingTable = (e) => e && (e.code === 'PGRST205' || e.code === '42P01' || /schema cache|does not exist/i.test(e.message || ''));

async function ensureRows() {
  const uid = S.user.id;
  const a = await sb.from('profiles').upsert({ user_id: uid }, { onConflict: 'user_id', ignoreDuplicates: true });
  if (a.error) throw a.error;
  const b = await sb.from('goals').upsert({ user_id: uid }, { onConflict: 'user_id', ignoreDuplicates: true });
  if (b.error) throw b.error;
}
async function loadAll() {
  S.setupMissing = false;
  try {
    await ensureRows();
    const [p, g, c, i, ct] = await Promise.all([
      sb.from('profiles').select('*').eq('user_id', S.user.id).single(),
      sb.from('goals').select('*').eq('user_id', S.user.id).single(),
      sb.from('cast_members').select('*').order('created_at', { ascending: true }),
      sb.from('ideas').select('*').order('created_at', { ascending: false }),
      sb.from('contents').select('*').order('planned_date', { ascending: true }).order('position', { ascending: true }).limit(3000)
    ]);
    for (const r of [p, g, c, i, ct]) if (r.error) throw r.error;
    S.profile = p.data; S.goals = g.data; S.cast = c.data; S.ideas = i.data; S.contents = ct.data;
    await hydrateUrls();
    await Promise.all(CS.ext.loaders.map((l) => l()));
  } catch (e) {
    if (isMissingTable(e)) { S.setupMissing = true; return; }
    throw e;
  }
}
async function hydrateUrls() {
  const paths = [S.profile?.avatar_path, S.profile?.cover_path, ...S.cast.map((m) => m.photo_path)].filter(Boolean);
  const need = paths.filter((p) => !S.urls[p]);
  if (!need.length) return;
  const { data, error } = await sb.storage.from('media').createSignedUrls(need, 3600);
  if (error) return;
  (data || []).forEach((r) => { if (r.signedUrl) S.urls[r.path] = r.signedUrl; });
}

/* ============ Imagens ============ */
function resizeImage(file, max = 1200) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const w = Math.round(img.width * k), h = Math.round(img.height * k);
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error('Não foi possível processar a imagem.'))), 'image/jpeg', 0.86);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Não consegui abrir essa imagem. Tente outra foto.')); };
    img.src = url;
  });
}
function pickImage() {
  return new Promise((resolve) => {
    const inp = $('#file-input');
    inp.value = '';
    inp.onchange = () => resolve(inp.files[0] || null);
    inp.click();
  });
}
async function uploadImage(file, folder) {
  const blob = await resizeImage(file);
  const path = `${S.user.id}/${folder}-${Date.now()}.jpg`;
  const { error } = await sb.storage.from('media').upload(path, blob, { contentType: 'image/jpeg' });
  if (error) throw error;
  return path;
}
async function removeFile(path) {
  if (path) { await sb.storage.from('media').remove([path]); delete S.urls[path]; }
}
const avatarHtml = (path, name, cls = '') =>
  `<div class="avatar ${cls}">${path && S.urls[path] ? `<img src="${esc(S.urls[path])}" alt="">` : esc(initial(name))}</div>`;

/* ============ Lógica de meta / progresso ============ */
function goalFor(dateStr) {
  const g = S.goals || { daily_total: 5, daily_organic: 1, daily_shop: 4, daily_other: 0, weekdays: [0, 1, 2, 3, 4, 5, 6] };
  const day = parseYmd(dateStr).getDay();
  const active = (g.weekdays || []).includes(day);
  return { total: g.daily_total, organic: g.daily_organic, shop: g.daily_shop, other: g.daily_other, active };
}
const dayContents = (d) => S.contents.filter((c) => c.planned_date === d).sort((a, b) => a.position - b.position || String(a.created_at).localeCompare(String(b.created_at)));
function dayProgress(d) {
  const list = dayContents(d);
  const g = goalFor(d);
  const planned = list.length;
  const recorded = list.filter((c) => c.recorded_at).length;
  const published = list.filter((c) => c.published_at).length;
  const pct = g.total > 0 ? Math.min(100, Math.round((published / g.total) * 100)) : 0;
  return { list, g, planned, recorded, published, left: Math.max(0, g.total - published), pct };
}
function periodPublished(fromStr, toStr) {
  return S.contents.filter((c) => c.published_at && c.planned_date >= fromStr && c.planned_date <= toStr).length;
}
function motive(pct, active) {
  if (!active) return 'Hoje é dia de descanso na sua meta. Se der vontade, o que você criar é bônus.';
  if (pct >= 100) return 'Meta do dia concluída. Que lindo ritmo ♡';
  if (pct > 0) return 'Você já começou. Siga no seu ritmo.';
  return 'Um vídeo de cada vez já é consistência.';
}

/* ============ Ações no banco ============ */
async function dbSave(fn, okMsg) {
  try {
    const r = await fn();
    if (r && r.error) throw r.error;
    if (okMsg) toast(okMsg);
    return r;
  } catch (e) {
    toast(friendlyError(e), true);
    return null;
  }
}
const withUser = (o) => ({ ...o, user_id: S.user.id });
const nowIso = () => new Date().toISOString();
const nullIfEmpty = (v) => { const s = String(v ?? '').trim(); return s === '' ? null : s; };

/* ============ Renderização ============ */
const app = $('#app');

function render() {
  if (S.booting) { app.className = ''; app.innerHTML = '<div class="spinner"></div>'; return; }
  if (!S.user) return renderAuth();
  if (S.setupMissing) return renderSetup();
  app.className = '';
  const views = { home: viewHome, planner: viewPlanner, ideas: viewIdeas, cast: viewCast, profile: viewProfile, ...CS.ext.views };
  app.innerHTML = (views[S.view] || viewHome)() + navHtml();
}
function navHtml() {
  const items = [['home', 'Início', ICON.home], ['planner', 'Planner', ICON.cal], ['ideas', 'Ideias', ICON.idea], ['cast', 'Elenco', ICON.cast], ['more', 'Mais', ICON.more]];
  return `<nav class="nav"><div class="nav-inner">${items.map(([k, l, i]) => `<button class="${(S.view === k || (k === 'more' && !['home', 'planner', 'ideas', 'cast'].includes(S.view))) ? 'on' : ''}" data-act="nav" data-v="${k}">${i}<span>${l}</span></button>`).join('')}</div></nav>`;
}

/* ---- Autenticação ---- */
function renderAuth() {
  app.className = 'auth';
  const signup = S.authMode === 'up';
  app.innerHTML = `
    <div class="auth-wrap center">
      <img class="logo" src="icon-192.png" alt="">
      <h1>Creator Studio</h1>
      <p class="muted" style="margin-top:6px">Seu painel pessoal de criação de conteúdo</p>
      <form class="card" data-form="auth" style="margin-top:26px;text-align:left">
        <div class="seg">
          <button type="button" class="${signup ? '' : 'on'}" data-act="auth-mode" data-m="in">Entrar</button>
          <button type="button" class="${signup ? 'on' : ''}" data-act="auth-mode" data-m="up">Criar conta</button>
        </div>
        <label class="field">E-mail<input class="input" name="email" type="email" inputmode="email" autocomplete="email" autocapitalize="none" required></label>
        <label class="field">Senha<input class="input" name="password" type="password" autocomplete="${signup ? 'new-password' : 'current-password'}" minlength="6" required></label>
        <div class="error-text hide" id="auth-err"></div>
        <button class="btn block" style="margin-top:18px" type="submit">${signup ? 'Criar minha conta' : 'Entrar'}</button>
        ${signup ? '' : '<button class="btn ghost block" style="margin-top:10px" type="button" data-act="forgot">Esqueci minha senha</button>'}
      </form>
    </div>`;
}
function renderSetup() {
  app.className = 'auth';
  app.innerHTML = `
    <div class="auth-wrap">
      <h1>Falta um passo ✨</h1>
      <div class="card" style="margin-top:16px">
        <p>O banco de dados ainda não tem as tabelas do Creator Studio.</p>
        <p class="muted" style="margin-top:10px">No Supabase, abra <b>SQL Editor → New query</b>, cole o conteúdo do arquivo <b>supabase/schema.sql</b> e toque em <b>Run</b>. Depois volte aqui.</p>
        <button class="btn block" style="margin-top:16px" data-act="retry">Já rodei, tentar de novo</button>
        <button class="btn ghost block" style="margin-top:10px" data-act="logout">Sair</button>
      </div>
    </div>`;
}

/* ---- Início ---- */
function viewHome() {
  const today = todayStr();
  const p = dayProgress(today);
  const name = S.profile?.name || 'Gabriele';
  const mon = mondayOf(today), sun = addDays(mon, 6);
  const mStart = today.slice(0, 8) + '01';
  const mEnd = ymd(new Date(parseYmd(today).getFullYear(), parseYmd(today).getMonth() + 1, 0));
  const g = S.goals;
  const prodDays = (g.weekdays || []).length;
  const weekTarget = g.weekly_goal ?? g.daily_total * prodDays;
  const monthTarget = g.monthly_goal ?? null;
  const weekPub = periodPublished(mon, sun), monthPub = periodPublished(mStart, mEnd);
  const byKind = (k) => p.list.filter((c) => c.kind === k).length;
  const upcoming = p.list.filter((c) => !c.published_at).slice(0, 3);
  const late = S.contents.filter((c) => c.planned_date < today && !c.published_at);
  const lateLast = late.length ? late[late.length - 1].planned_date : null;
  return `
    <div class="topbar">
      <div class="avatar-wrap">${avatarHtml(S.profile?.avatar_path, name)}<span class="pin">${ICON.bow}</span></div>
      <div class="grow"><h1>Oi, ${esc(name)}</h1><div class="muted small">${esc(longDate(today))}</div></div>
    </div>

    <div class="card goal"><span class="tape"></span>
      <div class="row between"><h2>Meta de hoje</h2>
        <button class="btn soft sm" data-act="edit-goal">Ajustar</button></div>
      <div class="muted small" style="margin:4px 0 12px">${p.g.total} vídeos${p.g.active ? '' : ' · dia de descanso'}</div>
      <div class="progress"><i style="width:${p.pct}%"></i></div>
      <div class="stats">
        <div class="stat"><b>${p.planned}</b><span>planejados</span></div>
        <div class="stat"><b>${p.recorded}</b><span>gravados</span></div>
        <div class="stat"><b>${p.published}</b><span>publicados</span></div>
        <div class="stat"><b>${p.left}</b><span>faltam</span></div>
      </div>
      <div class="chips" style="margin-top:14px">
        <span class="pill organico">Orgânico ${byKind('organico')}/${p.g.organic}</span>
        <span class="pill shop">Shop ${byKind('shop')}/${p.g.shop}</span>
        ${p.g.other ? `<span class="pill outra">Outras ${byKind('outra')}/${p.g.other}</span>` : ''}
      </div>
      <p class="muted small" style="margin-top:12px">${esc(motive(p.pct, p.g.active))}</p>
    </div>

    <div class="section-title"><h2>Próximos de hoje</h2><button class="btn ghost sm" data-act="goto-day" data-d="${today}">Abrir planner</button></div>
    ${upcoming.length ? upcoming.map((c) => contentMini(c)).join('') : `
      <div class="card empty"><div class="big">Nenhum vídeo pendente hoje</div>
        <p class="small">Adicione um vídeo ao planner ou planeje uma das suas ideias.</p>
        <button class="btn sm" style="margin-top:12px" data-act="new-content" data-d="${today}">${ICON.plus} Novo vídeo</button></div>`}

    ${late.length ? `<div class="notice">${late.length} vídeo${late.length > 1 ? 's' : ''} de dias anteriores ficou${late.length > 1 ? 'ram' : ''} sem publicar. Quer reprogramar com calma?
      <div style="margin-top:8px"><button class="btn sm soft" data-act="goto-day" data-d="${lateLast}">Ver</button></div></div>` : ''}

    <div class="section-title"><h2>Resumo</h2></div>
    <div class="card">
      <div class="row between"><span>Publicados na semana</span><b>${weekPub}${weekTarget ? ` / ${weekTarget}` : ''}</b></div>
      <div class="progress" style="margin:8px 0 14px"><i style="width:${weekTarget ? Math.min(100, Math.round(weekPub / weekTarget * 100)) : 0}%"></i></div>
      <div class="row between"><span>Publicados no mês</span><b>${monthPub}${monthTarget ? ` / ${monthTarget}` : ''}</b></div>
      ${monthTarget ? `<div class="progress" style="margin-top:8px"><i style="width:${Math.min(100, Math.round(monthPub / monthTarget * 100))}%"></i></div>` : ''}
      <hr style="border:0;border-top:1px solid var(--line);margin:14px 0">
      <div class="row between"><span>Seguidores<span class="tag-manual">manual</span></span>
        <b>${S.profile?.followers != null ? Number(S.profile.followers).toLocaleString('pt-BR') : '—'}</b></div>
      ${S.profile?.followers == null ? '<p class="muted small" style="margin-top:6px">Informe no Perfil. O app não inventa números.</p>' : ''}
    </div>
    ${CS.ext.homeExtra ? CS.ext.homeExtra() : ''}`;
}
function contentMini(c) {
  return `<div class="item" data-act="edit-content" data-id="${c.id}">
    <div class="row"><span class="pill ${c.kind}">${KINDS[c.kind]}</span>
    <div class="grow"><div class="title">${esc(c.title)}</div>
    <div class="meta">${c.planned_time ? esc(fmtTime(c.planned_time)) : 'sem horário'}${c.product_name ? ' · ' + esc(c.product_name) : ''}</div></div></div></div>`;
}

/* ---- Planner ---- */
function viewPlanner() {
  const seg = `<div class="seg" style="margin-top:12px">${[['day', 'Dia'], ['week', 'Semana'], ['month', 'Mês']].map(([k, l]) => `<button class="${S.mode === k ? 'on' : ''}" data-act="mode" data-m="${k}">${l}</button>`).join('')}</div>`;
  const head = `<div class="row between"><h1>Meu Planner</h1><button class="icon-btn" data-act="new-content" data-d="${S.date}" aria-label="Novo vídeo">${ICON.plus}</button></div>`;
  if (S.mode === 'week') return head + seg + plannerWeek();
  if (S.mode === 'month') return head + seg + plannerMonth();
  return head + seg + plannerDay();
}
function plannerDay() {
  const d = S.date;
  const p = dayProgress(d);
  const isToday = d === todayStr();
  return `
    <div class="datenav">
      <button class="icon-btn" data-act="day-shift" data-n="-1" aria-label="Dia anterior">${ICON.left}</button>
      <div class="label"><b>${esc(longDate(d))}</b>${isToday ? '<span class="muted small">hoje</span>' : `<button class="btn ghost sm" style="margin-top:4px" data-act="goto-day" data-d="${todayStr()}">Ir para hoje</button>`}</div>
      <button class="icon-btn" data-act="day-shift" data-n="1" aria-label="Próximo dia">${ICON.right}</button>
    </div>
    <div class="card">
      <div class="row between"><b>Meta: ${p.g.total} vídeos</b><span class="muted small">${p.published}/${p.g.total} publicados</span></div>
      <div class="progress" style="margin:10px 0"><i style="width:${p.pct}%"></i></div>
      <div class="muted small">${p.planned} planejados · ${p.recorded} gravados · ${p.published} publicados</div>
    </div>
    <button class="btn ghost block" style="margin-top:12px" data-act="organize" data-d="${d}">Organizar minha produção</button>
    <div style="margin-top:14px">
    ${p.list.length ? p.list.map((c, i) => planCard(c, i, p.list.length)).join('') :
      `<div class="card empty"><div class="big">Dia livre por enquanto</div><p class="small">Crie um vídeo ou planeje uma ideia salva.</p>
       <div class="row" style="justify-content:center;margin-top:12px;gap:8px">
         <button class="btn sm" data-act="new-content" data-d="${d}">${ICON.plus} Novo vídeo</button>
         <button class="btn soft sm" data-act="pick-idea" data-d="${d}">Usar uma ideia</button></div></div>`}
    </div>
    ${p.list.length ? `<div class="row" style="margin-top:14px;gap:8px"><button class="btn soft block" data-act="pick-idea" data-d="${d}">Usar uma ideia salva</button></div>` : ''}`;
}
function planCard(c, i, n) {
  const names = (c.participants || []).map((id) => S.cast.find((m) => m.id === id)?.name).filter(Boolean);
  const done = !!c.published_at;
  return `<div class="item ${done ? 'done' : ''}">
    <div class="row" style="align-items:flex-start">
      <div class="num">${i + 1}</div>
      <div class="grow" data-act="edit-content" data-id="${c.id}">
        <div class="title">${esc(c.title)}</div>
        <div class="chips" style="margin-top:6px"><span class="pill ${c.kind}">${KINDS[c.kind]}</span>${c.category ? `<span class="pill">${esc(c.category)}</span>` : ''}</div>
        <div class="meta">${c.planned_time ? 'Publicar às ' + esc(fmtTime(c.planned_time)) : 'Sem horário'}${c.product_name ? ' · ' + esc(c.product_name) : ''}${names.length ? ' · com ' + esc(names.join(', ')) : ''}</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px">
        <button class="icon-btn sm" data-act="move" data-id="${c.id}" data-n="-1" ${i === 0 ? 'disabled style="opacity:.35"' : ''} aria-label="Subir">${ICON.up}</button>
        <button class="icon-btn sm" data-act="move" data-id="${c.id}" data-n="1" ${i === n - 1 ? 'disabled style="opacity:.35"' : ''} aria-label="Descer">${ICON.down}</button>
      </div>
    </div>
    <div class="steps">
      <button class="step ${c.recorded_at ? 'on' : ''}" data-act="step" data-id="${c.id}" data-s="recorded">${c.recorded_at ? '✓ ' : ''}Gravado</button>
      <button class="step ${c.edited_at ? 'on' : ''}" data-act="step" data-id="${c.id}" data-s="edited">${c.edited_at ? '✓ ' : ''}Editado</button>
      <button class="step ${c.published_at ? 'on' : ''}" data-act="step" data-id="${c.id}" data-s="published">${c.published_at ? '✓ ' : ''}Publicado</button>
    </div>
  </div>`;
}
function plannerWeek() {
  const mon = mondayOf(S.date);
  const days = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  return `
    <div class="datenav">
      <button class="icon-btn" data-act="day-shift" data-n="-7">${ICON.left}</button>
      <div class="label"><b>${parseYmd(days[0]).getDate()} – ${parseYmd(days[6]).getDate()} de ${MONTHS[parseYmd(days[6]).getMonth()]}</b></div>
      <button class="icon-btn" data-act="day-shift" data-n="7">${ICON.right}</button>
    </div>
    ${days.map((d) => {
      const p = dayProgress(d);
      const dt = parseYmd(d);
      return `<button class="weekrow ${d === todayStr() ? 'today' : ''}" data-act="goto-day" data-d="${d}">
        <div class="d"><span>${WDS[dt.getDay()]}</span><b>${dt.getDate()}</b></div>
        <div class="grow"><div class="title">${p.planned ? `${p.planned} planejado${p.planned > 1 ? 's' : ''}` : 'Livre'}</div>
          <div class="muted small">${p.g.active ? 'Meta ' + p.g.total : 'Descanso'} · ${p.published} publicado${p.published === 1 ? '' : 's'}</div></div>
        ${ICON.right.replace('<svg', '<svg width="18" height="18"')}</button>`;
    }).join('')}`;
}
function plannerMonth() {
  const [y, m] = S.monthRef.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const lead = first.getDay();
  const dim = new Date(y, m, 0).getDate();
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push('<button class="off" disabled></button>');
  for (let day = 1; day <= dim; day++) {
    const d = `${y}-${pad(m)}-${pad(day)}`;
    const list = dayContents(d);
    const dots = list.slice(0, 5).map((c) => `<i class="${c.published_at ? 'p' : ''}"></i>`).join('');
    cells.push(`<button class="${d === todayStr() ? 'today' : ''} ${d === S.date ? 'sel' : ''}" data-act="goto-day" data-d="${d}"><span>${day}</span><span class="dots">${dots}</span></button>`);
  }
  return `
    <div class="datenav">
      <button class="icon-btn" data-act="month-shift" data-n="-1">${ICON.left}</button>
      <div class="label"><b>${MONTHS[m - 1]} ${y}</b></div>
      <button class="icon-btn" data-act="month-shift" data-n="1">${ICON.right}</button>
    </div>
    <div class="cal">${WDS.map((w) => `<div class="dow">${w}</div>`).join('')}${cells.join('')}</div>
    <p class="muted small" style="margin-top:10px">Bolinha rosa = planejado · verde = publicado</p>`;
}

/* ---- Ideias ---- */
function viewIdeas() {
  const q = S.ideaQ.trim().toLowerCase();
  const list = S.ideas.filter((i) =>
    (S.ideaCat === 'Todas' || i.category === S.ideaCat) &&
    (!S.ideaFav || i.is_favorite) &&
    (!q || [i.title, i.description, i.product_name, i.notes].some((t) => (t || '').toLowerCase().includes(q))));
  return `
    <div class="row between"><h1>Minhas Ideias</h1><button class="icon-btn" data-act="new-idea" aria-label="Nova ideia">${ICON.plus}</button></div>
    <p class="muted small" style="margin-top:4px">${S.ideas.length} ideia${S.ideas.length === 1 ? '' : 's'} guardada${S.ideas.length === 1 ? '' : 's'}</p>
    <input class="input" id="idea-q" type="search" placeholder="Buscar ideias" value="${esc(S.ideaQ)}" style="margin-top:12px">
    <div class="row" style="margin-top:10px">
      <select class="input grow" id="idea-cat" style="margin-top:0">
        ${['Todas', ...IDEA_CATS].map((c) => `<option ${c === S.ideaCat ? 'selected' : ''}>${esc(c)}</option>`).join('')}
      </select>
      <button class="icon-btn" style="${S.ideaFav ? 'background:var(--blush)' : ''}" data-act="idea-fav-filter" aria-label="Só favoritas">${S.ideaFav ? ICON.starf : ICON.staro}</button>
    </div>
    <div style="margin-top:14px">
    ${list.length ? list.map(ideaCard).join('') : `<div class="card empty"><div class="big">${S.ideas.length ? 'Nada encontrado' : 'Seu banco de ideias está vazio'}</div>
      <p class="small">${S.ideas.length ? 'Tente outra busca ou categoria.' : 'Anote qualquer ideia que surgir. Ela fica salva aqui.'}</p>
      ${S.ideas.length ? '' : `<button class="btn sm" style="margin-top:12px" data-act="new-idea">${ICON.plus} Nova ideia</button>`}</div>`}
    </div>`;
}
function ideaCard(i) {
  const planned = S.contents.some((c) => c.idea_id === i.id);
  return `<div class="item">
    <div class="row" style="align-items:flex-start">
      <div class="grow" data-act="edit-idea" data-id="${i.id}">
        <div class="title">${esc(i.title)}</div>
        <div class="chips" style="margin-top:6px"><span class="pill">${esc(i.category)}</span>${i.source === 'ia' ? '<span class="pill organico">IA</span>' : ''}${planned ? '<span class="pill shop">no planner</span>' : ''}</div>
        ${i.description ? `<div class="meta" style="margin-top:6px">${esc(i.description.length > 110 ? i.description.slice(0, 110) + '…' : i.description)}</div>` : ''}
      </div>
      <button class="icon-btn sm" data-act="idea-fav" data-id="${i.id}" aria-label="Favoritar" style="${i.is_favorite ? 'background:var(--blush)' : ''}">${i.is_favorite ? ICON.starf : ICON.staro}</button>
    </div>
    <div class="row" style="margin-top:12px"><button class="btn soft sm grow" data-act="plan-idea" data-id="${i.id}">Planejar</button></div>
  </div>`;
}

/* ---- Elenco ---- */
function viewCast() {
  const pets = S.cast.filter((m) => m.kind === 'pet');
  const people = S.cast.filter((m) => m.kind === 'pessoa');
  const group = (title, list) => list.length ? `<div class="section-title"><h2>${title}</h2></div>${list.map(castCard).join('')}` : '';
  return `
    <div class="row between"><h1>Meu Elenco</h1><button class="icon-btn" data-act="new-cast" aria-label="Adicionar">${ICON.plus}</button></div>
    <p class="muted small" style="margin-top:4px">Pets e pessoas que podem aparecer nos seus vídeos. Tudo fica privado.</p>
    ${S.cast.length ? group('Pets', pets) + group('Pessoas', people) :
      `<div class="card empty" style="margin-top:14px"><div class="big">Ninguém no elenco ainda</div>
       <p class="small">Cadastre seus pets e familiares para escolher quem participa de cada vídeo.</p>
       <button class="btn sm" style="margin-top:12px" data-act="new-cast">${ICON.plus} Adicionar</button></div>`}`;
}
function castCard(m) {
  const sub = m.kind === 'pet' ? [m.species, m.age].filter(Boolean).join(' · ') : (m.relation || '');
  const needConsent = m.kind === 'pessoa' && m.is_minor && !m.consent_ok;
  return `<div class="item" data-act="edit-cast" data-id="${m.id}">
    <div class="row">${avatarHtml(m.photo_path, m.name)}
      <div class="grow"><div class="title">${esc(m.name)}</div>
      <div class="meta">${esc(sub || (m.kind === 'pet' ? 'Pet' : 'Pessoa'))}</div>
      ${m.content_types ? `<div class="meta">${esc(m.content_types)}</div>` : ''}</div>
      ${needConsent ? '<span class="pill warn">sem autorização</span>' : ''}</div></div>`;
}

/* ---- Perfil ---- */
function viewProfile() {
  const p = S.profile;
  const coverUrl = p.cover_path && S.urls[p.cover_path];
  const links = p.links || {};
  const g = S.goals;
  const days = (g.weekdays || []).slice().sort().map((d) => WDS[d]).join(', ') || 'nenhum';
  return `
    <div class="cover">${coverUrl ? `<img src="${esc(coverUrl)}" alt="">` : ''}</div>
    <div class="profile-head">${avatarHtml(p.avatar_path, p.name, 'lg')}
      <div class="grow" style="padding-bottom:6px"><h1>${esc(p.name)}</h1></div></div>
    <div class="row" style="margin-top:12px;gap:8px">
      <button class="btn soft sm grow" data-act="photo-avatar">Foto de perfil</button>
      <button class="btn soft sm grow" data-act="photo-cover">Foto de capa</button></div>

    <form class="card" data-form="profile" style="margin-top:14px">
      <label class="field" style="margin-top:0">Nome<input class="input" name="name" value="${esc(p.name)}" required maxlength="60"></label>
      <label class="field">Biografia<textarea class="input" name="bio" maxlength="500">${esc(p.bio || '')}</textarea></label>
      <label class="field">Seguidores <span class="tag-manual">informado por você</span>
        <input class="input" name="followers" type="number" inputmode="numeric" min="0" value="${p.followers ?? ''}" placeholder="Ex.: 1250"></label>
      <label class="field">Nichos (separe por vírgula)<input class="input" name="niches" value="${esc((p.niches || []).join(', '))}" placeholder="Beleza, pets, veterinária"></label>
      <label class="field">TikTok<input class="input" name="tiktok" value="${esc(links.tiktok || '')}" placeholder="@seuperfil ou link" autocapitalize="none"></label>
      <label class="field">Instagram<input class="input" name="instagram" value="${esc(links.instagram || '')}" placeholder="@seuperfil ou link" autocapitalize="none"></label>
      <label class="field">Outro link<input class="input" name="other" value="${esc(links.other || '')}" placeholder="https://" autocapitalize="none" inputmode="url"></label>
      <button class="btn block" style="margin-top:18px" type="submit">Salvar perfil</button>
    </form>

    <div class="card">
      <div class="row between"><h3>Minha meta diária</h3><button class="btn soft sm" data-act="edit-goal">Editar</button></div>
      <p class="muted small" style="margin-top:6px">${g.daily_total} vídeos por dia (${g.daily_organic} orgânico, ${g.daily_shop} TikTok Shop${g.daily_other ? ', ' + g.daily_other + ' outras' : ''}) · ${esc(days)}</p>
    </div>

    <div class="card">
      <h3>Meus dados</h3>
      <p class="muted small" style="margin:6px 0 12px">Tudo fica salvo na sua conta, protegido por login. Você pode baixar uma cópia a qualquer momento.</p>
      <button class="btn ghost block" data-act="export">Exportar meus dados</button>
      <button class="btn danger block" style="margin-top:10px" data-act="logout">Sair da conta</button>
    </div>`;
}

/* ============ Sheets de edição ============ */
function goalSheet() {
  const g = S.goals;
  const dayBtns = [1, 2, 3, 4, 5, 6, 0].map((d) => `<button type="button" class="chip ${(g.weekdays || []).includes(d) ? 'on' : ''}" data-act="goal-day" data-d="${d}">${WDS[d]}</button>`).join('');
  openSheet(`
    <div class="head"><h2>Minha meta diária</h2><button class="icon-btn sm" data-act="close" aria-label="Fechar">${ICON.x}</button></div>
    <p class="muted small">Você pode mudar isso sempre que quiser. Sem pressão.</p>
    <form data-form="goal">
      <label class="field">Total de vídeos por dia<input class="input" name="total" type="number" inputmode="numeric" min="0" max="50" value="${g.daily_total}" required></label>
      <label class="field">Orgânicos<input class="input" name="organic" type="number" inputmode="numeric" min="0" max="50" value="${g.daily_organic}" required></label>
      <label class="field">TikTok Shop<input class="input" name="shop" type="number" inputmode="numeric" min="0" max="50" value="${g.daily_shop}" required></label>
      <label class="field">Outras campanhas<input class="input" name="other" type="number" inputmode="numeric" min="0" max="50" value="${g.daily_other}" required></label>
      <label class="field">Dias em que pretendo produzir</label>
      <div class="chips" id="goal-days" style="margin-top:8px">${dayBtns}</div>
      <label class="field">Meta semanal (opcional)<input class="input" name="weekly" type="number" inputmode="numeric" min="0" value="${g.weekly_goal ?? ''}" placeholder="Vazio = calcula pelos dias"></label>
      <label class="field">Meta mensal (opcional)<input class="input" name="monthly" type="number" inputmode="numeric" min="0" value="${g.monthly_goal ?? ''}"></label>
      <div class="error-text hide" id="goal-err"></div>
      <div class="actions"><button class="btn" type="submit">Salvar meta</button><button class="btn soft" type="button" data-act="close">Cancelar</button></div>
    </form>`);
}

function castSheet(m) {
  const isNew = !m;
  const kind = m?.kind || 'pet';
  openSheet(`
    <div class="head"><h2>${isNew ? 'Novo no elenco' : 'Editar'}</h2><button class="icon-btn sm" data-act="close" aria-label="Fechar">${ICON.x}</button></div>
    <form data-form="cast" data-id="${m?.id || ''}" data-photo="${esc(m?.photo_path || '')}">
      <div class="seg" style="margin-top:8px">
        <button type="button" class="${kind === 'pet' ? 'on' : ''}" data-act="cast-kind" data-k="pet">Pet</button>
        <button type="button" class="${kind === 'pessoa' ? 'on' : ''}" data-act="cast-kind" data-k="pessoa">Pessoa</button>
      </div>
      <input type="hidden" name="kind" value="${kind}">
      <div class="row" style="margin-top:14px">${avatarHtml(m?.photo_path, m?.name || '?', 'lg')}
        <div class="grow"><button type="button" class="btn soft sm" data-act="cast-photo">Escolher foto</button>
        <div class="muted small" id="cast-photo-note" style="margin-top:6px">${m?.photo_path ? 'Foto salva.' : 'Foto é opcional.'}</div></div></div>
      <label class="field">Nome ou apelido<input class="input" name="name" value="${esc(m?.name || '')}" required maxlength="60"></label>
      <div data-only="pet" class="${kind === 'pet' ? '' : 'hide'}">
        <label class="field">Espécie / raça<input class="input" name="species" value="${esc(m?.species || '')}" placeholder="Cachorro, gata…"></label>
        <label class="field">Idade (opcional)<input class="input" name="age" value="${esc(m?.age || '')}" placeholder="2 anos"></label>
        <label class="field">Personalidade<input class="input" name="personality" value="${esc(m?.personality || '')}" placeholder="Brincalhona, medrosa…"></label>
      </div>
      <div data-only="pessoa" class="${kind === 'pessoa' ? '' : 'hide'}">
        <label class="field">Relação comigo<input class="input" name="relation" value="${esc(m?.relation || '')}" placeholder="Mãe, irmão, amiga…"></label>
        <label class="check"><input type="checkbox" name="is_minor" ${m?.is_minor ? 'checked' : ''}> É menor de idade</label>
        <label class="check"><input type="checkbox" name="consent_ok" ${m?.consent_ok ? 'checked' : ''}> Tenho autorização para aparecer em vídeos (do responsável, se menor)</label>
        <div class="notice">Menores de idade pedem atenção extra: só publique com autorização do responsável.</div>
      </div>
      <label class="field">Descrição / características<textarea class="input" name="description">${esc(m?.description || '')}</textarea></label>
      <label class="field">Tipos de conteúdo em que participa<input class="input" name="content_types" value="${esc(m?.content_types || '')}" placeholder="Rotina, humor, cuidados…"></label>
      <label class="field">Observações<textarea class="input" name="notes">${esc(m?.notes || '')}</textarea></label>
      <div class="actions">
        <button class="btn" type="submit">Salvar</button>
        ${isNew ? '' : '<button class="btn danger" type="button" data-act="cast-delete">Excluir</button>'}
        <button class="btn soft" type="button" data-act="close">Cancelar</button>
      </div>
    </form>`);
  window.__castPhotoFile = null;
}

function ideaSheet(i) {
  const isNew = !i;
  openSheet(`
    <div class="head"><h2>${isNew ? 'Nova ideia' : 'Editar ideia'}</h2><button class="icon-btn sm" data-act="close" aria-label="Fechar">${ICON.x}</button></div>
    <form data-form="idea" data-id="${i?.id || ''}">
      <label class="field">Título<input class="input" name="title" value="${esc(i?.title || '')}" required maxlength="140" ${isNew ? 'autofocus' : ''}></label>
      <label class="field">Descrição<textarea class="input" name="description">${esc(i?.description || '')}</textarea></label>
      <label class="field">Categoria<select class="input" name="category">${IDEA_CATS.map((c) => `<option ${c === (i?.category || 'Outros') ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
      <label class="field">Tipo de conteúdo<input class="input" name="content_type" value="${esc(i?.content_type || '')}" placeholder="Demonstração, vlog, humor…"></label>
      <label class="field">Produto relacionado<input class="input" name="product_name" value="${esc(i?.product_name || '')}"></label>
      ${castChecks(i?.participants || [])}
      <label class="field">Referência ou link<input class="input" name="reference_link" value="${esc(i?.reference_link || '')}" inputmode="url" autocapitalize="none"></label>
      <label class="field">Observações<textarea class="input" name="notes">${esc(i?.notes || '')}</textarea></label>
      <label class="field">Data da ideia<input class="input" name="idea_date" type="date" value="${i?.idea_date || todayStr()}"></label>
      <div class="actions">
        <button class="btn" type="submit">Salvar ideia</button>
        ${isNew ? '' : '<button class="btn soft" type="button" data-act="plan-idea" data-id="' + i.id + '">Planejar este vídeo</button><button class="btn danger" type="button" data-act="idea-delete" data-id="' + i.id + '">Excluir</button>'}
        <button class="btn ghost" type="button" data-act="close">Cancelar</button>
      </div>
    </form>`);
}
function castChecks(selected) {
  if (!S.cast.length) return '<p class="muted small" style="margin-top:14px">Cadastre pessoas e pets no Elenco para escolher participantes.</p>';
  return `<label class="field">Participantes</label><div class="chips" data-cast-picks style="margin-top:8px">${S.cast.map((m) => `<button type="button" class="chip ${selected.includes(m.id) ? 'on' : ''}" data-act="pick-cast" data-id="${m.id}">${esc(m.name)}</button>`).join('')}</div>`;
}
const pickedCast = () => [...document.querySelectorAll('[data-cast-picks] .chip.on')].map((b) => b.dataset.id);

function contentSheet(c, defaults = {}) {
  const isNew = !c;
  const v = c || { kind: 'organico', planned_date: defaults.date || S.date, title: '', participants: [], ...defaults.fields };
  openSheet(`
    <div class="head"><h2>${isNew ? 'Novo vídeo' : 'Editar vídeo'}</h2><button class="icon-btn sm" data-act="close" aria-label="Fechar">${ICON.x}</button></div>
    <form data-form="content" data-id="${c?.id || ''}" data-idea="${esc(v.idea_id || defaults.ideaId || '')}">
      <label class="field">Título<input class="input" name="title" value="${esc(v.title || '')}" required maxlength="140"></label>
      <label class="field">Tipo<select class="input" name="kind">${Object.entries(KINDS).map(([k, l]) => `<option value="${k}" ${k === v.kind ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="field">Dia previsto<input class="input" name="planned_date" type="date" value="${v.planned_date}" required></label>
      <label class="field">Horário de publicação (opcional)<input class="input" name="planned_time" type="time" value="${esc(fmtTime(v.planned_time))}"></label>
      <label class="field">Produto<input class="input" name="product_name" list="prod-list" value="${esc(v.product_name || '')}"></label><datalist id="prod-list">${((S.ents && S.ents.products) || []).map((x) => `<option value="${esc(x.name)}">`).join('')}</datalist>
      <label class="field">Categoria<select class="input" name="category"><option value="">—</option>${IDEA_CATS.map((x) => `<option ${x === v.category ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      ${castChecks(v.participants || [])}
      <label class="field">Descrição<textarea class="input" name="description">${esc(v.description || '')}</textarea></label>
      <label class="field">Gancho (primeiros 3 segundos)<textarea class="input" name="hook" style="min-height:70px">${esc(v.hook || '')}</textarea></label>
      <label class="field">Roteiro<textarea class="input" name="script">${esc(v.script || '')}</textarea></label>
      <label class="field">Legenda<textarea class="input" name="caption" style="min-height:70px">${esc(v.caption || '')}</textarea></label>
      <label class="field">CTA<input class="input" name="cta" value="${esc(v.cta || '')}"></label>
      <label class="field">Link do vídeo publicado<input class="input" name="video_url" value="${esc(v.video_url || '')}" inputmode="url" autocapitalize="none" placeholder="https://"></label>
      ${CS.ext.contentExtras ? CS.ext.contentExtras(v) : ''}
      <div class="actions">
        <button class="btn" type="submit">Salvar</button>
        ${CS.ext.contentButtons ? CS.ext.contentButtons(c) : ''}
        ${isNew ? '' : '<button class="btn soft" type="button" data-act="content-dup" data-id="' + c.id + '">Duplicar</button><button class="btn danger" type="button" data-act="content-delete" data-id="' + c.id + '">Excluir</button>'}
        <button class="btn ghost" type="button" data-act="close">Cancelar</button>
      </div>
    </form>`);
}

function planIdeaSheet(idea) {
  const kind = idea.category === 'TikTok Shop' ? 'shop' : 'organico';
  openSheet(`
    <div class="head"><h2>Planejar ideia</h2><button class="icon-btn sm" data-act="close" aria-label="Fechar">${ICON.x}</button></div>
    <p class="muted" style="margin-top:4px">${esc(idea.title)}</p>
    <form data-form="plan-idea" data-id="${idea.id}">
      <label class="field">Dia<input class="input" name="planned_date" type="date" value="${S.date}" required></label>
      <label class="field">Tipo<select class="input" name="kind">${Object.entries(KINDS).map(([k, l]) => `<option value="${k}" ${k === kind ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="field">Horário de publicação (opcional)<input class="input" name="planned_time" type="time"></label>
      <div class="actions"><button class="btn" type="submit">Adicionar ao planner</button><button class="btn soft" type="button" data-act="close">Cancelar</button></div>
    </form>`);
}
function pickIdeaSheet(date) {
  const free = S.ideas.filter((i) => !S.contents.some((c) => c.idea_id === i.id));
  openSheet(`
    <div class="head"><h2>Escolher uma ideia</h2><button class="icon-btn sm" data-act="close" aria-label="Fechar">${ICON.x}</button></div>
    <p class="muted small">Para ${esc(longDate(date))}. Só aparecem ideias que ainda não estão no planner.</p>
    <div style="margin-top:12px">${free.length ? free.map((i) => `<div class="item" data-act="plan-idea-on" data-id="${i.id}" data-d="${date}"><div class="title">${esc(i.title)}</div><div class="meta">${esc(i.category)}</div></div>`).join('') :
      '<div class="empty"><div class="big">Nenhuma ideia livre</div><p class="small">Anote novas ideias na aba Ideias.</p></div>'}</div>`);
}
function recoverySheet() {
  openSheet(`
    <div class="head"><h2>Nova senha</h2></div>
    <form data-form="recovery"><label class="field">Digite a nova senha<input class="input" name="password" type="password" minlength="6" autocomplete="new-password" required></label>
    <div class="actions"><button class="btn" type="submit">Salvar senha</button></div></form>`);
}

/* ============ Eventos ============ */
document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  if (act === 'overlay') { if (e.target === el) closeSheet(); return; }
  const fn = actions[act] || CS.ext.actions[act];
  if (fn) { try { await fn(el, e); } catch (err) { toast(friendlyError(err), true); } }
});

document.addEventListener('input', (e) => {
  if (e.target.id === 'idea-q') {
    S.ideaQ = e.target.value;
    const pos = e.target.selectionStart;
    render();
    const n = $('#idea-q'); if (n) { n.focus(); n.setSelectionRange(pos, pos); }
  }
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'idea-cat') { S.ideaCat = e.target.value; render(); }
});
document.addEventListener('submit', async (e) => {
  const form = e.target.closest('form[data-form]');
  if (!form) return;
  e.preventDefault();
  const handler = forms[form.dataset.form] || CS.ext.forms[form.dataset.form];
  if (!handler) return;
  const btn = form.querySelector('button[type=submit]');
  if (btn) btn.disabled = true;
  try { await handler(form); } catch (err) { toast(friendlyError(err), true); }
  if (btn && btn.isConnected) btn.disabled = false;
});

const findContent = (id) => S.contents.find((c) => c.id === id);
const findIdea = (id) => S.ideas.find((i) => i.id === id);
const findCast = (id) => S.cast.find((m) => m.id === id);

const actions = {
  nav: (el) => { S.view = el.dataset.v; render(); window.scrollTo(0, 0); },
  close: () => closeSheet(),
  'confirm-yes': () => window.__confirmResolve?.(true),
  'confirm-no': () => window.__confirmResolve?.(false),
  'auth-mode': (el) => { S.authMode = el.dataset.m; renderAuth(); },
  retry: async () => { S.booting = true; render(); try { await loadAll(); } catch (e) { toast(friendlyError(e), true); } S.booting = false; render(); },
  logout: async () => { await sb.auth.signOut(); },
  forgot: async () => {
    const email = $('input[name=email]')?.value.trim();
    const err = $('#auth-err');
    if (!email) { err.textContent = 'Digite seu e-mail acima primeiro.'; err.classList.remove('hide'); return; }
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
    if (error) { err.textContent = friendlyError(error); err.classList.remove('hide'); return; }
    toast('Enviamos um link para redefinir a senha no seu e-mail.');
  },

  /* Planner */
  mode: (el) => { S.mode = el.dataset.m; render(); },
  'goto-day': (el) => { S.date = el.dataset.d; S.monthRef = S.date.slice(0, 7); S.mode = 'day'; S.view = 'planner'; render(); window.scrollTo(0, 0); },
  'day-shift': (el) => { S.date = addDays(S.date, Number(el.dataset.n)); S.monthRef = S.date.slice(0, 7); render(); },
  'month-shift': (el) => {
    const [y, m] = S.monthRef.split('-').map(Number);
    const d = new Date(y, m - 1 + Number(el.dataset.n), 1);
    S.monthRef = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; render();
  },
  'new-content': (el) => contentSheet(null, { date: el.dataset.d || S.date }),
  'edit-content': (el) => { const c = findContent(el.dataset.id); if (c) contentSheet(c); },
  'pick-cast': (el) => el.classList.toggle('on'),
  'pick-idea': (el) => pickIdeaSheet(el.dataset.d || S.date),
  'plan-idea-on': (el) => { const i = findIdea(el.dataset.id); if (i) { S.date = el.dataset.d; planIdeaSheet(i); } },
  'plan-idea': (el) => { const i = findIdea(el.dataset.id); if (i) planIdeaSheet(i); },
  move: async (el) => {
    const c = findContent(el.dataset.id); if (!c) return;
    const list = dayContents(c.planned_date);
    const idx = list.findIndex((x) => x.id === c.id);
    const j = idx + Number(el.dataset.n);
    if (j < 0 || j >= list.length) return;
    const reordered = list.slice(); [reordered[idx], reordered[j]] = [reordered[j], reordered[idx]];
    const rows = reordered.map((x, k) => ({ id: x.id, position: k }));
    const prev = list.map((x) => x.position);
    rows.forEach((r) => { findContent(r.id).position = r.position; });
    render();
    const res = await dbSave(() => Promise.all(rows.map((r) => sb.from('contents').update({ position: r.position }).eq('id', r.id))).then((rs) => rs.find((x) => x.error) || {}));
    if (!res) { list.forEach((x, k) => { x.position = prev[k]; }); render(); }
  },
  step: async (el) => {
    const c = findContent(el.dataset.id); if (!c) return;
    const s = el.dataset.s, now = nowIso();
    const patch = {};
    if (s === 'recorded') {
      if (c.recorded_at) { patch.recorded_at = null; patch.edited_at = null; patch.published_at = null; } else patch.recorded_at = now;
    } else if (s === 'edited') {
      if (c.edited_at) { patch.edited_at = null; patch.published_at = null; } else { patch.edited_at = now; patch.recorded_at = c.recorded_at || now; }
    } else {
      if (c.published_at) patch.published_at = null; else { patch.published_at = now; patch.recorded_at = c.recorded_at || now; patch.edited_at = c.edited_at || now; }
    }
    const r = await dbSave(() => sb.from('contents').update(patch).eq('id', c.id).select().single());
    if (r) { Object.assign(c, r.data); render(); }
  },
  'content-dup': async (el) => {
    const c = findContent(el.dataset.id); if (!c) return;
    const copy = withUser({
      title: c.title + ' (cópia)', description: c.description, kind: c.kind, category: c.category, product_name: c.product_name,
      hook: c.hook, script: c.script, caption: c.caption, cta: c.cta, participants: c.participants,
      planned_date: c.planned_date, planned_time: c.planned_time, position: dayContents(c.planned_date).length
    });
    const r = await dbSave(() => sb.from('contents').insert(copy).select().single(), 'Vídeo duplicado');
    if (r) { S.contents.push(r.data); closeSheet(); render(); }
  },
  'content-delete': async (el) => {
    const c = findContent(el.dataset.id); if (!c) return;
    const ok = await confirmBox('Excluir este vídeo?', `“${c.title}” será removido do planner. Não dá para desfazer.`);
    if (!ok) return;
    const r = await dbSave(() => sb.from('contents').delete().eq('id', c.id), 'Vídeo excluído');
    if (r) { S.contents = S.contents.filter((x) => x.id !== c.id); render(); }
  },

  /* Ideias */
  'new-idea': () => ideaSheet(null),
  'edit-idea': (el) => { const i = findIdea(el.dataset.id); if (i) ideaSheet(i); },
  'idea-fav-filter': () => { S.ideaFav = !S.ideaFav; render(); },
  'idea-fav': async (el) => {
    const i = findIdea(el.dataset.id); if (!i) return;
    const r = await dbSave(() => sb.from('ideas').update({ is_favorite: !i.is_favorite }).eq('id', i.id).select().single());
    if (r) { Object.assign(i, r.data); render(); }
  },
  'idea-delete': async (el) => {
    const i = findIdea(el.dataset.id); if (!i) return;
    const ok = await confirmBox('Excluir esta ideia?', `“${i.title}” será removida. Vídeos já planejados com ela continuam no planner.`);
    if (!ok) return;
    const r = await dbSave(() => sb.from('ideas').delete().eq('id', i.id), 'Ideia excluída');
    if (r) { S.ideas = S.ideas.filter((x) => x.id !== i.id); S.contents.forEach((c) => { if (c.idea_id === i.id) c.idea_id = null; }); render(); }
  },

  /* Meta */
  'edit-goal': () => goalSheet(),
  'goal-day': (el) => el.classList.toggle('on'),

  /* Elenco */
  'new-cast': () => castSheet(null),
  'edit-cast': (el) => { const m = findCast(el.dataset.id); if (m) castSheet(m); },
  'cast-kind': (el) => {
    const f = el.closest('form'); const k = el.dataset.k;
    f.elements.kind.value = k;
    f.querySelectorAll('.seg button').forEach((b) => b.classList.toggle('on', b.dataset.k === k));
    f.querySelectorAll('[data-only]').forEach((d) => d.classList.toggle('hide', d.dataset.only !== k));
  },
  'cast-photo': async (el) => {
    const f = await pickImage(); if (!f) return;
    window.__castPhotoFile = f;
    const note = $('#cast-photo-note'); if (note) note.textContent = 'Foto escolhida: será salva ao tocar em Salvar.';
  },
  'cast-delete': async (el) => {
    const id = el.closest('form').dataset.id; const m = findCast(id); if (!m) return;
    const ok = await confirmBox(`Excluir ${m.name}?`, 'Os dados e a foto serão removidos. Vídeos que já usam essa pessoa ou pet continuam existindo.');
    if (!ok) return;
    const r = await dbSave(() => sb.from('cast_members').delete().eq('id', m.id), 'Removido do elenco');
    if (r) { await removeFile(m.photo_path); S.cast = S.cast.filter((x) => x.id !== m.id); render(); }
  },

  /* Perfil */
  'photo-avatar': async () => profilePhoto('avatar_path', 'avatar'),
  'photo-cover': async () => profilePhoto('cover_path', 'cover'),
  export: async () => {
    const dump = { exportado_em: nowIso(), perfil: S.profile, meta: S.goals, elenco: S.cast, ideias: S.ideas, planner: S.contents };
    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `creator-studio-backup-${todayStr()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('Cópia dos seus dados gerada');
  }
};

async function profilePhoto(field, folder) {
  const f = await pickImage(); if (!f) return;
  toast('Enviando foto…');
  const old = S.profile[field];
  const path = await uploadImage(f, folder);
  const r = await dbSave(() => sb.from('profiles').update({ [field]: path, updated_at: nowIso() }).eq('user_id', S.user.id).select().single(), 'Foto atualizada');
  if (!r) { await removeFile(path); return; }
  S.profile = r.data; await removeFile(old); await hydrateUrls(); render();
}

const forms = {
  auth: async (form) => {
    const email = form.email.value.trim(), password = form.password.value;
    const err = $('#auth-err'); err.classList.add('hide');
    try {
      if (S.authMode === 'up') {
        const { data, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } });
        if (error) throw error;
        if (!data.session) { toast('Quase lá! Confirme o e-mail que enviamos e depois entre.'); S.authMode = 'in'; renderAuth(); }
      } else {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (e) { err.textContent = friendlyError(e); err.classList.remove('hide'); }
  },
  recovery: async (form) => {
    const { error } = await sb.auth.updateUser({ password: form.password.value });
    if (error) throw error;
    closeSheet(); toast('Senha atualizada');
  },
  profile: async (form) => {
    const f = form.elements;
    const num = f.followers.value.trim();
    const patch = {
      name: f.name.value.trim() || 'Gabriele', bio: f.bio.value.trim(),
      followers: num === '' ? null : Math.max(0, parseInt(num, 10)), followers_is_manual: true,
      niches: f.niches.value.split(',').map((s) => s.trim()).filter(Boolean),
      links: { tiktok: f.tiktok.value.trim(), instagram: f.instagram.value.trim(), other: f.other.value.trim() },
      updated_at: nowIso()
    };
    const prevFollowers = S.profile.followers;
    const r = await dbSave(() => sb.from('profiles').update(patch).eq('user_id', S.user.id).select().single(), 'Perfil salvo');
    if (r) { S.profile = r.data; if (CS.ext.profileSaved) await CS.ext.profileSaved(r.data, prevFollowers); render(); }
  },
  goal: async (form) => {
    const f = form.elements, err = $('#goal-err');
    const total = parseInt(f.total.value, 10), org = parseInt(f.organic.value, 10), shop = parseInt(f.shop.value, 10), other = parseInt(f.other.value, 10);
    const sum = org + shop + other;
    if ([total, org, shop, other].some((n) => Number.isNaN(n) || n < 0)) { err.textContent = 'Use números de 0 para cima.'; err.classList.remove('hide'); return; }
    if (sum !== total) { err.textContent = `Orgânicos + Shop + Outras somam ${sum}, mas o total é ${total}. Ajuste para ficarem iguais.`; err.classList.remove('hide'); return; }
    const days = [...document.querySelectorAll('#goal-days .chip.on')].map((b) => Number(b.dataset.d));
    const wk = f.weekly.value.trim(), mo = f.monthly.value.trim();
    const patch = { daily_total: total, daily_organic: org, daily_shop: shop, daily_other: other, weekdays: days,
      weekly_goal: wk === '' ? null : parseInt(wk, 10), monthly_goal: mo === '' ? null : parseInt(mo, 10), updated_at: nowIso() };
    const r = await dbSave(() => sb.from('goals').update(patch).eq('user_id', S.user.id).select().single(), 'Meta atualizada');
    if (r) { S.goals = r.data; closeSheet(); render(); }
  },
  cast: async (form) => {
    const f = form.elements, id = form.dataset.id, kind = f.kind.value;
    let photo = form.dataset.photo || null;
    if (window.__castPhotoFile) {
      const old = photo;
      photo = await uploadImage(window.__castPhotoFile, 'cast');
      window.__castPhotoFile = null;
      if (old) await removeFile(old);
    }
    const row = {
      kind, name: f.name.value.trim(), photo_path: photo,
      species: kind === 'pet' ? nullIfEmpty(f.species.value) : null, age: kind === 'pet' ? nullIfEmpty(f.age.value) : null,
      personality: kind === 'pet' ? nullIfEmpty(f.personality.value) : null,
      relation: kind === 'pessoa' ? nullIfEmpty(f.relation.value) : null,
      is_minor: kind === 'pessoa' ? f.is_minor.checked : false, consent_ok: kind === 'pessoa' ? f.consent_ok.checked : false,
      description: nullIfEmpty(f.description.value), content_types: nullIfEmpty(f.content_types.value), notes: nullIfEmpty(f.notes.value)
    };
    if (!row.name) { toast('Dê um nome.', true); return; }
    const r = await dbSave(() => id ? sb.from('cast_members').update(row).eq('id', id).select().single() : sb.from('cast_members').insert(withUser(row)).select().single(), 'Salvo no elenco');
    if (!r) return;
    if (id) S.cast = S.cast.map((x) => (x.id === id ? r.data : x)); else S.cast.push(r.data);
    await hydrateUrls(); closeSheet(); render();
  },
  idea: async (form) => {
    const f = form.elements, id = form.dataset.id;
    const row = {
      title: f.title.value.trim(), description: nullIfEmpty(f.description.value), category: f.category.value,
      content_type: nullIfEmpty(f.content_type.value), product_name: nullIfEmpty(f.product_name.value),
      participants: pickedCast(), reference_link: nullIfEmpty(f.reference_link.value), notes: nullIfEmpty(f.notes.value),
      idea_date: f.idea_date.value || todayStr()
    };
    if (!row.title) { toast('Escreva um título.', true); return; }
    const r = await dbSave(() => id ? sb.from('ideas').update(row).eq('id', id).select().single() : sb.from('ideas').insert(withUser({ ...row, source: 'manual' })).select().single(), 'Ideia salva');
    if (!r) return;
    if (id) S.ideas = S.ideas.map((x) => (x.id === id ? r.data : x)); else S.ideas.unshift(r.data);
    closeSheet(); render();
  },
  content: async (form) => {
    const f = form.elements, id = form.dataset.id;
    const date = f.planned_date.value;
    const row = {
      title: f.title.value.trim(), description: nullIfEmpty(f.description.value), kind: f.kind.value, category: nullIfEmpty(f.category.value),
      product_name: nullIfEmpty(f.product_name.value), hook: nullIfEmpty(f.hook.value), script: nullIfEmpty(f.script.value),
      caption: nullIfEmpty(f.caption.value), cta: nullIfEmpty(f.cta.value), participants: pickedCast(),
      planned_date: date, planned_time: f.planned_time.value || null, video_url: nullIfEmpty(f.video_url.value)
    };
    if (!row.title) { toast('Escreva um título.', true); return; }
    if (!date) { toast('Escolha o dia.', true); return; }
    const existing = id ? findContent(id) : null;
    if (existing && existing.planned_date !== date) row.position = dayContents(date).length;
    if (!existing) row.position = dayContents(date).length;
    if (CS.ext.contentRow) Object.assign(row, await CS.ext.contentRow(f, existing));
    const r = await dbSave(() => id ? sb.from('contents').update(row).eq('id', id).select().single()
      : sb.from('contents').insert(withUser({ ...row, idea_id: form.dataset.idea || null })).select().single(), 'Vídeo salvo');
    if (!r) return;
    if (id) S.contents = S.contents.map((x) => (x.id === id ? r.data : x)); else S.contents.push(r.data);
    S.date = date; S.monthRef = date.slice(0, 7);
    closeSheet(); render();
  },
  'plan-idea': async (form) => {
    const idea = findIdea(form.dataset.id); if (!idea) return;
    const f = form.elements, date = f.planned_date.value;
    if (!date) { toast('Escolha o dia.', true); return; }
    const already = S.contents.find((c) => c.idea_id === idea.id);
    if (already) {
      const ok = await confirmBox('Essa ideia já está no planner', `Ela já foi planejada para ${longDate(already.planned_date)}. Planejar de novo?`, 'Planejar de novo');
      if (!ok) return;
    }
    const row = withUser({
      idea_id: idea.id, title: idea.title, description: idea.description, kind: f.kind.value, category: idea.category,
      product_name: idea.product_name, participants: idea.participants || [], planned_date: date,
      planned_time: f.planned_time.value || null, position: dayContents(date).length
    });
    const r = await dbSave(() => sb.from('contents').insert(row).select().single(), 'Adicionado ao planner');
    if (!r) return;
    S.contents.push(r.data); S.date = date; S.monthRef = date.slice(0, 7); S.mode = 'day'; S.view = 'planner';
    closeSheet(); render();
  }
};

Object.assign(CS, { S, sb, $, esc, pad, ymd, parseYmd, todayStr, addDays, longDate, mondayOf, fmtTime, WD, WDS, MONTHS, ICON, toast, friendlyError,
  openSheet, closeSheet, confirmBox, dbSave, withUser, nowIso, nullIfEmpty, render, uploadImage, pickImage, removeFile, avatarHtml,
  dayContents, findContent, KINDS, IDEA_CATS, isMissingTable, goalFor, dayProgress, contentSheet, hydrateUrls });

/* ============ Início do app ============ */
async function onSession(session) {
  S.user = session?.user || null;
  if (!S.user) { S.profile = S.goals = null; S.cast = S.ideas = S.contents = []; S.urls = {}; S.booting = false; render(); return; }
  S.booting = true; render();
  try { await loadAll(); } catch (e) { toast(friendlyError(e), true); }
  S.booting = false; S.view = S.view || 'home'; render();
}
sb.auth.onAuthStateChange((event, session) => {
  if (event === 'PASSWORD_RECOVERY') { setTimeout(recoverySheet, 300); }
  if (event === 'SIGNED_OUT') { onSession(null); return; }
  if (event === 'SIGNED_IN' && (!S.user || S.user.id !== session?.user?.id)) { setTimeout(() => onSession(session), 0); }
});
async function boot() {
  render();
  const { data } = await sb.auth.getSession();
  await onSession(data.session);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
})();
