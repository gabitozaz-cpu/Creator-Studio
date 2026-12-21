/* Creator Studio · ferramentas com IA (Gemini via servidor próprio). A chave NUNCA fica aqui. */
(() => {
'use strict';
const CS = window.CS, ext = CS.ext;
const { S, sb, esc, pad, todayStr, ICON, toast, openSheet, closeSheet, dbSave, withUser, nullIfEmpty, render, pageHead } = CS;
const { SUPABASE_URL, SUPABASE_KEY } = window.CS_CONFIG;

const svg = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
Object.assign(ICON, {
  script: svg('<path d="M6 4.5h9l3 3V19a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V5.5a1 1 0 0 1 1-1z"/><path d="M14.5 4.5V8H18M8.5 12h7M8.5 15.5h5"/>'),
  wand: svg('<path d="M5 19L15 9"/><path d="M14 6l1-2.4L16 6l2.4 1L16 8l-1 2.4L14 8l-2.4-1z" /><path d="M18.5 14v2.4M17.3 15.2h2.4M7 4v2M6 5h2" stroke-width="1.3"/>'),
  trend: svg('<path d="M4 17l5-5 3.5 3.5L20 8"/><path d="M15 8h5v5"/><path d="M5 5v.01M8 4v.01" stroke-width="2.4"/>'),
  doctor: svg('<rect x="3.5" y="6" width="13" height="12" rx="3"/><path d="M16.5 10.5l4-2.3v7.6l-4-2.3"/><path d="M10 14.6s-2.2-1.3-2.2-2.8a1.2 1.2 0 0 1 2.2-.6 1.2 1.2 0 0 1 2.2.6c0 1.5-2.2 2.8-2.2 2.8z" stroke-width="1.2"/>'),
  reuse: svg('<path d="M5 12a7 7 0 0 1 12-4.9L19 9M19 12a7 7 0 0 1-12 4.9L5 15"/><path d="M19 4.5V9h-4.5M5 19.5V15h4.5"/>'),
  creators: svg('<circle cx="10.5" cy="10.5" r="5.5"/><path d="M15 15l5 5"/><path d="M8.2 12.6c.5-1.2 1.4-1.8 2.3-1.8s1.8.6 2.3 1.8" stroke-width="1.3"/><circle cx="10.5" cy="8.7" r="1.1" stroke-width="1.2"/>'),
  ideasai: svg('<path d="M12 4l1.6 4.4L18 10l-4.4 1.6L12 16l-1.6-4.4L6 10l4.4-1.6z"/><path d="M18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>')
});

/* ---------- estado ---------- */
const STYLES = ['Curiosidade', 'Humor', 'Problema e solução', 'Storytelling', 'Demonstração', 'Review sincero', 'Antes e depois', 'Vlog', 'Conteúdo educativo', 'Conteúdo comercial', 'Conteúdo de comunidade'];
const HOOK_MAP = { 'Curiosidade': 'Curiosidade', 'Humor': 'Humor', 'Problema e solução': 'Problema e solução', 'Storytelling': 'Storytelling', 'Demonstração': 'Demonstração de produto', 'Review sincero': 'TikTok Shop', 'Conteúdo comercial': 'TikTok Shop', 'Vlog': 'Lifestyle', 'Antes e depois': 'Beleza' };
const APPROACHES = ['Vlog', 'Humor', 'Storytelling', 'Educativo', 'Comercial', 'Bastidores', 'Identificação'];
const NICHES = ['Todos', 'Beleza', 'Moda', 'Lifestyle', 'Pets', 'Veterinária', 'TikTok Shop', 'Humor'];
const FOCUS = ['Geral', 'Áudios em alta', 'Memes', 'Formatos de vídeo', 'Desafios', 'Demonstração de produtos', 'Storytelling', 'Conteúdo de criadores'];
const A = window.__ai = {
  ping: null, used: null, limit: null,
  script: { f: { style: 'Curiosidade', duration: '30 segundos' }, res: null, busy: false, err: null, off: false },
  routine: { f: {}, sel: [...APPROACHES], res: null, busy: false, err: null },
  aiideas: { f: { kind: 'variado', count: '8' }, res: null, busy: false, err: null },
  trends: { f: { niche: 'Todos', focus: 'Geral' }, nf: 'Todos', q: '', status: 'Todas', fav: false, busy: false, err: null, note: null, sources: [] },
  doctor: { f: { mode: 'shop' }, framesA: null, framesB: null, res: null, busy: false, err: null, saved: false },
  reuse: { f: {}, res: null, busy: false, err: null },
  creators: { f: {}, res: null, busy: false, err: null }
};
S.trends = []; S.reports = []; S.schema3Missing = false;
let CP = [];
const reg = (t) => { CP.push(String(t == null ? '' : t)); return CP.length - 1; };
const cpBtn = (t) => `<button class="icon-btn sm" data-act="ai-copy" data-c="${reg(t)}" aria-label="Copiar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/></svg></button>`;
const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const list = (a) => (Array.isArray(a) ? a : []);
const str = (v) => (v == null ? '' : String(v));

/* ---------- chamada ao servidor de IA ---------- */
async function callAI(task, input, ping) {
  let token = null;
  try { const { data } = await sb.auth.getSession(); token = data && data.session && data.session.access_token; } catch (_) { /* segue */ }
  if (!token) throw new Error('Sua sessão expirou. Entre de novo.');
  let r;
  try {
    r = await fetch(`${SUPABASE_URL}/functions/v1/ai`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: `Bearer ${token}` },
      body: JSON.stringify(ping ? { ping: true } : { task, input })
    });
  } catch (_) { const e = new Error('Sem conexão com a internet. A IA precisa de internet para funcionar.'); e.code = 'offline'; throw e; }
  if (r.status === 404) { const e = new Error('A IA ainda não foi ligada no servidor. O resto do app funciona normalmente.'); e.code = 'missing'; throw e; }
  let body = null; try { body = await r.json(); } catch (_) { /* vazio */ }
  if (!r.ok) { const e = new Error(((body && body.message) || 'A IA não respondeu agora. Tente de novo.') + (body && body.detail ? ` (${body.detail})` : '')); e.code = (body && body.error) || 'http'; throw e; }
  if (ping) return body;
  if (body.usage) { A.used = body.usage.used; A.limit = body.usage.limit; }
  A.ping = { state: 'on', at: Date.now() };
  return body;
}
function ensurePing() {
  const p = A.ping;
  if (p && (p.state === 'on' || p.state === 'checking' || Date.now() - p.at < 20000)) return;
  A.ping = { state: 'checking', at: Date.now() };
  callAI(null, null, true).then((b) => { A.ping = { state: b.configured ? 'on' : 'nokey', at: Date.now() }; }).catch((e) => { A.ping = { state: e.code === 'missing' ? 'missing' : e.code === 'offline' ? 'offline' : 'error', msg: e.message, at: Date.now() }; }).then(render);
}
const banner = () => {
  ensurePing();
  const p = A.ping || {};
  if (p.state === 'on') return `<p class="muted small" style="margin:6px 2px 0">IA conectada${A.used != null ? ` · ${A.used}/${A.limit} usos hoje` : ''}.</p>`;
  if (p.state === 'checking') return '<p class="muted small" style="margin:6px 2px 0">Verificando a IA…</p>';
  const m = { missing: 'A IA ainda não foi ligada no servidor.', nokey: 'O servidor de IA existe, mas falta a chave do Gemini.', offline: 'Sem internet no momento.', error: p.msg || 'A IA não respondeu.' }[p.state] || '';
  return `<div class="notice">${esc(m)} O resto do app funciona normalmente.${p.state === 'missing' || p.state === 'nokey' ? ' Veja o passo a passo no arquivo LEIA-ME-IA.' : ''}</div>`;
};
const schema3 = (t) => pageHead(t) + `<div class="card" style="margin-top:16px"><h3>Falta um passo ✨</h3><p class="muted" style="margin-top:6px">Rode o arquivo <b>schema3.sql</b> no Supabase (SQL Editor → New query → Run) e atualize o app.</p></div>`;

/* ---------- ajudantes de salvar ---------- */
function ctx() {
  const p = S.profile || {};
  const cast = (S.cast || []).filter((c) => !c.is_minor).map((c) => `${c.name} (${c.kind === 'pet' ? 'pet' : 'pessoa'}${c.species ? ', ' + c.species : ''})`);
  return `Contexto dela: nichos ${(p.niches || []).join(', ') || 'não informados'}.${cast.length ? ' Pode aparecer: ' + cast.join(', ') + '.' : ''}`;
}
async function saveIdea(i) {
  const title = str(i.title).trim(); if (!title) return null;
  if (S.ideas.some((x) => norm(x.title) === norm(title))) { toast('Essa ideia já está em Minhas Ideias.'); return 'dup'; }
  const cat = ['TikTok Shop', 'Lifestyle', 'Beleza', 'Moda', 'Pets', 'Veterinária', 'Humor', 'Vlog', 'Storytelling', 'Parcerias', 'Tendências', 'Outros'].includes(i.category) ? i.category : 'Outros';
  const r = await dbSave(() => sb.from('ideas').insert(withUser({ title, description: nullIfEmpty(i.description), category: cat, content_type: nullIfEmpty(i.content_type), product_name: nullIfEmpty(i.product_name), notes: nullIfEmpty(i.notes), source: 'ia' })).select().single(), 'Salva em Minhas Ideias');
  if (r) { S.ideas.unshift(r.data); return r.data; }
  return null;
}
async function saveHook(text, cat, product) {
  if (!S.ents || S.schema2Missing) { toast('Rode o schema2.sql para usar o Banco de ganchos.', true); return; }
  if ((S.ents.hooks || []).some((h) => norm(h.text) === norm(text))) { toast('Esse gancho já está no seu banco.'); return; }
  const r = await dbSave(() => sb.from('hooks').insert(withUser({ text, category: cat || 'Curiosidade', product_name: nullIfEmpty(product) })).select().single(), 'Salvo no Banco de ganchos');
  if (r) S.ents.hooks.unshift(r.data);
}
let draft = null;
function planSheet(d) {
  draft = d;
  openSheet(`<div class="head"><h2>Adicionar ao planner</h2><button class="icon-btn sm" data-act="close" aria-label="Fechar">${ICON.x}</button></div>
    <p class="muted small">Só entra no calendário quando você confirmar.</p>
    <form data-form="ai-plan">
      <label class="field">Título<input class="input" name="title" value="${esc(d.title)}"></label>
      <label class="field">Dia<input class="input" type="date" name="date" value="${todayStr()}"></label>
      <label class="field">Horário (opcional)<input class="input" type="time" name="time"></label>
      <label class="field">Tipo<select class="input" name="kind">${Object.entries(CS.KINDS).map(([k, l]) => `<option value="${k}" ${k === (d.kind || 'organico') ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
      <div class="actions"><button class="btn" type="submit">Adicionar ao planner</button><button class="btn ghost" type="button" data-act="close">Cancelar</button></div>
    </form>`);
}
ext.forms['ai-plan'] = async (form) => {
  const f = form.elements, title = f.title.value.trim(), date = f.date.value;
  if (!title || !date) { toast('Preencha título e dia.', true); return; }
  const d = draft || {};
  const row = withUser({ title, description: nullIfEmpty(d.description), kind: f.kind.value, product_name: nullIfEmpty(d.product), hook: nullIfEmpty(d.hook), script: nullIfEmpty(d.script), caption: nullIfEmpty(d.caption), cta: nullIfEmpty(d.cta), participants: [], planned_date: date, planned_time: f.time.value || null, position: CS.dayContents(date).length });
  const r = await dbSave(() => sb.from('contents').insert(row).select().single(), 'Adicionado ao planner');
  if (!r) return;
  S.contents.push(r.data); closeSheet(); render();
};

/* ---------- componentes de tela ---------- */
const field = (t, k, label, type = 'text', ph = '') => {
  const v = esc(A[t].f[k] || '');
  return type === 'area' ? `<label class="field">${esc(label)}<textarea class="input ai-in" data-t="${t}" data-f="${k}" placeholder="${esc(ph)}">${v}</textarea></label>`
    : `<label class="field">${esc(label)}<input class="input ai-in" data-t="${t}" data-f="${k}" value="${v}" placeholder="${esc(ph)}"></label>`;
};
const selectF = (t, k, label, opts) => `<label class="field">${esc(label)}<select class="input ai-in" data-t="${t}" data-f="${k}">${opts.map((o) => `<option ${A[t].f[k] === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
const err = (t) => (A[t].err ? `<div class="notice err" style="margin-top:12px">${esc(A[t].err)}</div>` : '');
const goBtn = (t, label) => `<button class="btn block" style="margin-top:16px" data-act="ai-run" data-t="${t}" ${A[t].busy ? 'disabled' : ''}>${A[t].busy ? 'Pensando… pode levar uns segundos' : label}</button>`;
const copyRow = (label, text) => (text ? `<div class="row" style="align-items:flex-start;margin-top:8px"><div class="grow"><div class="muted small">${esc(label)}</div><div>${esc(text)}</div></div>${cpBtn(text)}</div>` : '');
document.addEventListener('input', (ev) => { const t = ev.target; if (t.classList && t.classList.contains('ai-in')) A[t.dataset.t].f[t.dataset.f] = t.value; });
document.addEventListener('change', (ev) => { const t = ev.target; if (t.classList && t.classList.contains('ai-in')) A[t.dataset.t].f[t.dataset.f] = t.value; });

/* ---------- 1) Ganchos e roteiros ---------- */
function offlineScript(f) {
  const p = f.product || '[produto]', pr = f.problem || '[problema]';
  const H = [`Eu testei ${p} pra você e olha no que deu`, `Ninguém me avisou que ${p} fazia isso`, `Se você também ${pr}, fica até o fim`, `POV: você finalmente achou o ${p}`, `Fiz um teste honesto com ${p}. Vale a pena?`];
  return {
    offline: true, hooks: H.map((t) => ({ text: t, why: '' })),
    script: { title: `Modelo: ${f.style || 'vídeo'}`, scenes: [
      { time: '0-3s', scene: 'Você falando direto para a câmera', speech: H[0], onscreen: p },
      { time: '3-10s', scene: 'Mostre o problema na prática', speech: `[conte como ${pr} aparece no seu dia]`, onscreen: '' },
      { time: '10-22s', scene: 'Demonstração do produto', speech: `[mostre ${p} em uso e diga o que você realmente achou]`, onscreen: '' },
      { time: '22-30s', scene: 'Resultado e fechamento', speech: '[conte o resultado real, sem exagerar]', onscreen: '' }] },
    captions: [`${p}: meu teste sincero`], ctas: ['Me conta nos comentários se você usaria', 'O link está na sacolinha'], hashtags: [], edit_tips: ['Corte pausas longas', 'Legenda grande na tela nos primeiros 3 segundos']
  };
}
function viewScript() {
  const a = A.script, r = a.res;
  const f = a.f;
  return `${pageHead('Ganchos e roteiros')}${banner()}
    <div class="card" style="margin-top:12px"><p class="muted small">Conte sobre o vídeo. Quanto mais detalhe real, melhor. Nada é inventado: o que faltar vem entre [colchetes].</p>
      ${field('script', 'product', 'Produto ou tema', 'text', 'Ex.: organizador de maquiagem')}
      ${field('script', 'features', 'Características', 'area')}${field('script', 'audience', 'Público')}${field('script', 'problem', 'Problema que resolve')}${field('script', 'benefits', 'Benefícios', 'area')}
      ${selectF('script', 'duration', 'Duração', ['15 segundos', '30 segundos', '45 segundos', '60 segundos', '90 segundos'])}${field('script', 'goal', 'Objetivo', 'text', 'Vender, gerar comentários, mostrar bastidores…')}
      ${selectF('script', 'style', 'Estilo', STYLES)}${field('script', 'tone', 'Estilo de comunicação', 'text', 'Ex.: leve, bem-humorada, calma')}
      ${goBtn('script', 'Gerar com IA')}
      <button class="btn soft block" style="margin-top:10px" data-act="ai-offline">Usar modelos prontos (sem IA)</button>${err('script')}</div>
    ${r ? scriptResult(r, f) : ''}`;
}
function scriptResult(r, f) {
  const hooks = list(r.hooks), sc = list(r.script && r.script.scenes);
  return `${r.offline ? '<div class="notice" style="margin-top:14px">Modelo pronto, <b>sem IA</b>. Troque o que está em [colchetes].</div>' : '<div class="tag-manual" style="margin-top:14px">gerado por IA · revise antes de usar</div>'}
    <div class="section-title"><h2>Ganchos</h2></div>
    ${hooks.map((h, i) => `<div class="item"><div class="row" style="align-items:flex-start"><div class="grow"><div class="title">${esc(h.text)}</div>${h.why ? `<div class="meta">${esc(h.why)}</div>` : ''}</div>${cpBtn(h.text)}</div><button class="btn soft sm" style="margin-top:10px" data-act="ai-hook-save" data-i="${i}">Salvar nos ganchos</button></div>`).join('')}
    ${sc.length ? `<div class="section-title"><h2>Roteiro</h2></div><div class="card">${sc.map((s) => `<div style="margin-bottom:12px"><span class="pill">${esc(s.time || '')}</span><div style="margin-top:6px"><b>Cena:</b> ${esc(s.scene)}</div>${s.speech ? `<div><b>Fala:</b> ${esc(s.speech)}</div>` : ''}${s.onscreen ? `<div><b>Na tela:</b> ${esc(s.onscreen)}</div>` : ''}</div>`).join('')}</div>` : ''}
    ${list(r.captions).length ? `<div class="section-title"><h2>Legendas</h2></div><div class="card">${list(r.captions).map((c) => copyRow('Legenda', c)).join('')}</div>` : ''}
    ${list(r.ctas).length ? `<div class="section-title"><h2>CTAs</h2></div><div class="card">${list(r.ctas).map((c) => copyRow('CTA', c)).join('')}</div>` : ''}
    ${list(r.hashtags).length ? `<div class="section-title"><h2>Hashtags</h2></div><div class="card">${copyRow('Toque para copiar todas', list(r.hashtags).map((h) => '#' + str(h).replace(/^#/, '')).join(' '))}</div>` : ''}
    ${list(r.edit_tips).length ? `<div class="section-title"><h2>Ideias de edição</h2></div><div class="card"><ul class="plain">${list(r.edit_tips).map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}
    <button class="btn block" style="margin-top:16px" data-act="ai-script-plan">Adicionar ao planner…</button>`;
}

/* ---------- 2) Rotina vira conteúdo ---------- */
function viewRoutine() {
  const a = A.routine, r = a.res;
  return `${pageHead('Rotina vira conteúdo')}${banner()}
    <div class="card" style="margin-top:12px"><p class="muted small">Escreva o que vai fazer hoje. Eu transformo em ideias de vídeo.</p>
      ${field('routine', 'text', 'Minha rotina de hoje', 'area', 'Hoje vou organizar meu quarto, gravar vídeos da Temu, cuidar dos meus pets e estudar veterinária.')}
      <div class="muted small" style="margin-top:14px">Abordagens</div><div class="chips" style="margin-top:8px">${APPROACHES.map((x) => `<button class="chip ${a.sel.includes(x) ? 'on' : ''}" data-act="ai-appr" data-k="${x}">${x}</button>`).join('')}</div>
      ${goBtn('routine', 'Transformar em ideias')}${err('routine')}</div>
    ${r ? list(r.ideas).map((x, i) => `<div class="card" style="margin-top:14px"><div class="row between"><span class="pill organico">${esc(x.approach)}</span></div><h3 style="margin-top:8px">${esc(x.title)}</h3>
      ${copyRow('Gancho', x.hook)}${list(x.scenes).length ? `<div class="muted small" style="margin-top:10px">Cenas que você pode gravar</div><ul class="plain">${list(x.scenes).map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}${copyRow('Legenda', x.caption)}${copyRow('CTA', x.cta)}
      ${list(x.products).length ? `<div class="meta" style="margin-top:8px">Produtos: ${esc(list(x.products).join(', '))}</div>` : ''}${list(x.participants).length ? `<div class="meta">Participantes: ${esc(list(x.participants).join(', '))}</div>` : ''}${x.series ? `<div class="meta">Série: ${esc(x.series)}</div>` : ''}
      <div class="row" style="margin-top:12px;gap:8px"><button class="btn soft sm" data-act="ai-routine-idea" data-i="${i}">Salvar ideia</button><button class="btn sm" data-act="ai-routine-plan" data-i="${i}">Ao planner…</button></div></div>`).join('') : ''}`;
}

/* ---------- 3) Ideias com IA ---------- */
function viewAiIdeas() {
  const a = A.aiideas, r = a.res;
  return `${pageHead('Ideias com IA')}${banner()}
    <div class="card" style="margin-top:12px">${selectF('aiideas', 'kind', 'Tipo de vídeo', ['variado', 'TikTok Shop', 'Orgânico', 'Pets', 'Veterinária', 'Beleza', 'Humor', 'Lifestyle'])}
      ${field('aiideas', 'focus', 'Algum foco? (opcional)', 'text', 'Ex.: fim de ano, volta às aulas, produtos até R$30')}
      ${selectF('aiideas', 'count', 'Quantas ideias', ['5', '8', '10', '12'])}${goBtn('aiideas', 'Gerar ideias')}${err('aiideas')}</div>
    ${r ? `<div class="tag-manual" style="margin-top:14px">gerado por IA · salve só o que gostar</div>${list(r.ideas).map((x, i) => `<div class="item"><div class="title">${esc(x.title)}</div><div class="meta">${esc(x.description)}</div><div class="chips" style="margin-top:6px"><span class="pill">${esc(x.category || 'Outros')}</span>${x.content_type ? `<span class="pill outra">${esc(x.content_type)}</span>` : ''}</div>${x.hook ? copyRow('Gancho', x.hook) : ''}<button class="btn soft sm" style="margin-top:10px" data-act="ai-idea-save" data-i="${i}">Salvar em Minhas Ideias</button></div>`).join('')}` : ''}`;
}

/* ---------- 4) Trend Radar ---------- */
const stageOrder = ['Encontrado', 'Em observação', 'Inspiração'];
function viewTrends() {
  if (S.schema3Missing) return schema3('Trend Radar');
  const a = A.trends;
  let rows = S.trends.slice();
  if (a.status !== 'Todas') rows = rows.filter((t) => t.status === a.status);
  if (a.fav) rows = rows.filter((t) => t.is_favorite);
  if (a.nf !== 'Todos') rows = rows.filter((t) => t.niche === a.nf);
  const q = a.q.trim().toLowerCase();
  if (q) rows = rows.filter((t) => `${t.name} ${t.description} ${t.niche}`.toLowerCase().includes(q));
  return `${pageHead('Trend Radar')}${banner()}
    <div class="notice" style="margin-top:12px">Busca tendências em <b>fontes públicas da web</b> (via Google). Não acessa o TikTok Creative Center nem dados internos do TikTok. Só mostro como “Encontrado” o que tem fonte real; o resto fica como “Inspiração”, que é ideia criativa, não tendência comprovada.</div>
    <div class="card" style="margin-top:12px">${selectF('trends', 'niche', 'Nicho', NICHES)}${selectF('trends', 'focus', 'O que procurar', FOCUS)}${goBtn('trends', 'Atualizar tendências')}${err('trends')}
      ${a.note ? `<p class="muted small" style="margin-top:10px">${esc(a.note)}</p>` : ''}</div>
    <input class="input" id="trend-q" placeholder="Buscar no histórico" value="${esc(a.q)}" style="margin-top:14px">
    <select class="input" id="trend-nf" style="margin-top:10px">${NICHES.map((n) => `<option ${a.nf === n ? 'selected' : ''}>${n === 'Todos' ? 'Todos' : n}</option>`).join('')}</select>
    <div class="chips" style="margin-top:10px">${['Todas', ...stageOrder].map((s) => `<button class="chip ${a.status === s ? 'on' : ''}" data-act="trend-status" data-s="${s}">${s}</button>`).join('')}<button class="chip ${a.fav ? 'on' : ''}" data-act="trend-fav-filter">★ Favoritas</button></div>
    <div style="margin-top:14px">${rows.length ? rows.map(trendCard).join('') : '<div class="card empty"><div class="big">Nada por aqui ainda</div><p class="small">Toque em “Atualizar tendências”. Se a busca não achar nada confiável, eu aviso em vez de inventar.</p></div>'}</div>`;
}
const trendCard = (t) => {
  const urls = list(t.source_urls).map((u) => (typeof u === 'string' ? { url: u, title: 'fonte' } : u));
  return `<div class="item"><div class="row" style="align-items:flex-start"><div class="grow"><div class="title">${esc(t.name)}</div>
    <div class="chips" style="margin-top:6px"><span class="pill ${t.status === 'Encontrado' ? 'shop' : t.status === 'Inspiração' ? 'outra' : 'warn'}">${esc(t.status)}</span>${t.stage ? `<span class="pill">${esc(t.stage)}</span>` : ''}${t.niche ? `<span class="pill organico">${esc(t.niche)}</span>` : ''}</div></div>
    <button class="icon-btn sm" data-act="trend-fav" data-id="${t.id}" style="${t.is_favorite ? 'background:var(--blush)' : ''}" aria-label="Favoritar">${t.is_favorite ? ICON.starf : ICON.staro}</button></div>
    ${t.description ? `<p style="margin-top:8px">${esc(t.description)}</p>` : ''}
    ${t.audio ? `<div class="meta">Áudio: ${esc(t.audio)}</div>` : ''}${t.origin ? `<div class="meta">Origem: ${esc(t.origin)}</div>` : ''}${t.observed ? `<div class="meta">Observado: ${esc(t.observed)}</div>` : ''}
    ${t.evidence ? `<div class="meta">Evidência: ${esc(t.evidence)}</div>` : ''}${t.why ? `<div class="meta">Por que pode funcionar: ${esc(t.why)}</div>` : ''}${t.adaptation ? `<p class="small" style="margin-top:8px"><b>Como adaptar:</b> ${esc(t.adaptation)}</p>` : ''}
    ${urls.length ? `<div class="meta" style="margin-top:8px">Fontes: ${urls.map((u) => `<a href="${esc(u.url)}" target="_blank" rel="noopener">${esc(u.title || 'fonte')}</a>`).join(' · ')}</div>` : '<div class="meta" style="margin-top:8px">Sem fonte verificada.</div>'}
    <div class="row" style="margin-top:12px;gap:8px;flex-wrap:wrap"><button class="btn soft sm" data-act="trend-script" data-id="${t.id}">Transformar em roteiro</button><button class="btn sm" data-act="trend-plan" data-id="${t.id}">Ao calendário…</button><button class="btn ghost sm" data-act="trend-del" data-id="${t.id}">Excluir</button></div></div>`;
};
document.addEventListener('change', (ev) => { if (ev.target.id === 'trend-nf') { A.trends.nf = ev.target.value; render(); } });
document.addEventListener('input', (ev) => { if (ev.target.id === 'trend-q') { A.trends.q = ev.target.value; const p = ev.target.selectionStart; render(); const n = document.getElementById('trend-q'); if (n) { n.focus(); n.setSelectionRange(p, p); } } });

/* ---------- 5) Video Doctor ---------- */
const CRITERIA_NOTE = 'Eu analiso alguns quadros do vídeo (imagem) e o roteiro que você colar. O áudio, a fala e o ritmo dos cortes não são analisados nesta versão.';
function viewDoctor() {
  if (S.schema3Missing) return schema3('Video Doctor');
  const a = A.doctor, r = a.res;
  const thumbs = (fr) => (fr ? `<div class="row" style="gap:6px;overflow-x:auto;margin-top:8px">${fr.map((x) => `<img src="${esc(x.thumb)}" alt="" style="height:70px;border-radius:8px">`).join('')}</div>` : '');
  return `${pageHead('Video Doctor')}${banner()}
    <div class="notice" style="margin-top:12px"><b>Privacidade:</b> o vídeo fica no seu iPhone. Só alguns quadros viram imagens pequenas e são enviados ao Gemini. No plano gratuito do Google, o conteúdo enviado pode ser usado para melhorar produtos deles, então <b>não use vídeos com crianças ou familiares</b>. ${CRITERIA_NOTE} Limites: até 3 minutos; MP4 ou MOV.</div>
    <div class="card" style="margin-top:12px"><label class="field">Modo<select class="input ai-in" data-t="doctor" data-f="mode"><option value="shop" ${a.f.mode === 'shop' ? 'selected' : ''}>TikTok Shop / comercial</option><option value="organico" ${a.f.mode === 'organico' ? 'selected' : ''}>Conteúdo orgânico</option></select></label>
      ${field('doctor', 'title', 'Título do vídeo')}${field('doctor', 'transcript', 'Roteiro ou o que você fala (opcional)', 'area')}${field('doctor', 'notes', 'O que você quer melhorar? (opcional)')}
      <div class="row" style="margin-top:14px;gap:8px"><button class="btn soft sm" data-act="doc-pick" data-v="A">${a.framesA ? 'Trocar vídeo' : 'Escolher vídeo'}</button>${a.framesA ? '<button class="btn ghost sm" data-act="doc-pick" data-v="B">' + (a.framesB ? 'Trocar versão B' : '+ comparar com outra versão') + '</button>' : ''}</div>
      ${a.framesA ? `<div class="muted small" style="margin-top:8px">Versão ${a.framesB ? 'A' : ''}: ${a.framesA.length} quadros</div>${thumbs(a.framesA)}` : ''}${a.framesB ? `<div class="muted small" style="margin-top:8px">Versão B: ${a.framesB.length} quadros</div>${thumbs(a.framesB)}` : ''}
      <input type="file" id="doc-file" accept="video/*" hidden>
      ${a.framesA ? goBtn('doctor', 'Analisar') : ''}${err('doctor')}</div>
    ${r ? doctorResult(r) : ''}
    <div class="section-title"><h2>Relatórios salvos</h2></div>
    ${S.reports.length ? S.reports.map(reportCard).join('') : '<div class="card empty"><p class="small">Nenhum relatório salvo ainda.</p></div>'}`;
}
const bar = (s) => (s == null ? '<span class="muted small">não avaliado</span>' : `<div class="progress" style="margin:4px 0"><i style="width:${Math.round(s * 10)}%"></i></div>`);
function scoresHtml(rep) {
  return list(rep.scores).map((s) => `<div style="margin-bottom:12px"><div class="row between"><b>${esc(s.criterion)}</b><span>${s.score == null ? '—' : esc(s.score) + '/10'}${s.time ? ` · ${esc(s.time)}s` : ''}</span></div>${bar(s.score)}<div class="muted small">${esc(s.note)}</div></div>`).join('');
}
const ul = (title, items) => (list(items).length ? `<div class="section-title"><h2>${title}</h2></div><div class="card"><ul class="plain">${list(items).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '');
function doctorResult(r) {
  return `<div class="tag-manual" style="margin-top:14px">análise por IA · sem promessa de viralização</div>
    <div class="card" style="margin-top:8px"><h3>Diagnóstico</h3><p style="margin-top:8px">${esc(r.diagnosis)}</p>${r.compare ? `<p style="margin-top:10px"><b>Comparação:</b> ${esc(r.compare)}</p>` : ''}</div>
    <div class="section-title"><h2>Notas por critério</h2></div><div class="card">${scoresHtml(r)}</div>
    ${ul('Pontos fortes', r.strengths)}${ul('Pontos fracos', r.weaknesses)}${ul('Melhorias', r.improvements)}${ul('Sugestões de cortes', r.cuts)}${ul('Frases sugeridas', r.phrases)}${ul('Cenas sugeridas', r.scenes)}${ul('Edição no CapCut', r.capcut)}
    ${list(r.not_analyzed).length ? `<p class="muted small" style="margin-top:12px">Não analisado: ${esc(list(r.not_analyzed).join('; '))}</p>` : ''}
    <button class="btn block" style="margin-top:14px" data-act="doc-save" ${A.doctor.saved ? 'disabled' : ''}>${A.doctor.saved ? 'Relatório salvo' : 'Salvar relatório'}</button>`;
}
function reportCard(x) {
  const sc = list(x.report && x.report.scores).filter((s) => s.score != null), avg = sc.length ? (sc.reduce((a, s) => a + Number(s.score), 0) / sc.length).toFixed(1).replace('.', ',') : '—';
  return `<div class="item"><div class="row between"><div class="grow"><div class="title">${esc(x.title)}</div><div class="meta">${new Date(x.created_at).toLocaleDateString('pt-BR')} · nota média ${avg}${x.compared ? ' · comparação A/B' : ''}</div></div><button class="btn ghost sm" data-act="doc-open" data-id="${x.id}">Abrir</button></div>
    ${x.result_views != null || x.result_notes ? `<div class="meta" style="margin-top:6px">Resultado real: ${x.result_views != null ? x.result_views + ' views' : ''}${x.result_likes != null ? ' · ' + x.result_likes + ' curtidas' : ''}${x.result_sales != null ? ' · ' + x.result_sales + ' vendas' : ''}${x.result_notes ? ' · ' + esc(x.result_notes) : ''}</div>` : ''}</div>`;
}
function reportSheet(x) {
  const rep = x.report || {};
  openSheet(`<div class="head"><h2>${esc(x.title)}</h2><button class="icon-btn sm" data-act="close">${ICON.x}</button></div>
    <p>${esc(rep.diagnosis)}</p><div style="margin-top:12px">${scoresHtml(rep)}</div>
    <h3 style="margin-top:12px">Resultado real depois de publicar</h3><p class="muted small">Números informados por você, para comparar com o diagnóstico.</p>
    <form data-form="doc-result" data-id="${x.id}"><div class="row" style="gap:8px"><label class="field grow">Views<input class="input" name="v" inputmode="numeric" value="${x.result_views ?? ''}"></label><label class="field grow">Curtidas<input class="input" name="l" inputmode="numeric" value="${x.result_likes ?? ''}"></label><label class="field grow">Vendas<input class="input" name="s" inputmode="numeric" value="${x.result_sales ?? ''}"></label></div>
    <label class="field">Observações<textarea class="input" name="n">${esc(x.result_notes || '')}</textarea></label>
    <div class="actions"><button class="btn" type="submit">Salvar resultado</button><button class="btn danger" type="button" data-act="doc-del" data-id="${x.id}">Excluir relatório</button></div></form>`);
}
const toN = (v) => { const n = parseInt(String(v).replace(/\D/g, ''), 10); return Number.isFinite(n) ? n : null; };
ext.forms['doc-result'] = async (form) => {
  const x = S.reports.find((r) => r.id === form.dataset.id), f = form.elements;
  const r = await dbSave(() => sb.from('video_reports').update({ result_views: toN(f.v.value), result_likes: toN(f.l.value), result_sales: toN(f.s.value), result_notes: nullIfEmpty(f.n.value) }).eq('id', x.id).select().single(), 'Resultado salvo');
  if (r) { Object.assign(x, r.data); closeSheet(); render(); }
};
async function extractFrames(file) {
  if (file.size > 600 * 1024 * 1024) throw new Error('Arquivo muito grande (máximo 600 MB).');
  const url = URL.createObjectURL(file), v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
  try {
    await new Promise((res, rej) => { v.onloadedmetadata = res; v.onerror = () => rej(new Error('Não consegui abrir esse vídeo. Use MP4 ou MOV.')); });
    const dur = v.duration;
    if (!isFinite(dur) || dur <= 0) throw new Error('Não consegui ler a duração do vídeo.');
    if (dur > 180) throw new Error('O vídeo tem mais de 3 minutos. Envie um mais curto.');
    const times = [0.2, 1, 2, 3].filter((t) => t < dur);
    const rest = Math.min(6, Math.floor(dur / 3));
    for (let i = 1; i <= rest; i++) { const t = 3 + ((dur - 3) * i) / (rest + 1); if (t > 3 && t < dur) times.push(Math.round(t * 10) / 10); }
    const out = [];
    for (const t of times) {
      await new Promise((res) => { const done = () => { v.onseeked = null; res(); }; v.onseeked = done; setTimeout(done, 6000); v.currentTime = t; });
      const w = Math.min(480, v.videoWidth || 480), h = Math.round(w * ((v.videoHeight || 854) / (v.videoWidth || 480)));
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(v, 0, 0, w, h);
      const d = cv.toDataURL('image/jpeg', 0.7); out.push({ t: Math.round(t * 10) / 10, data: d.split(',')[1], thumb: d });
    }
    return out;
  } finally { URL.revokeObjectURL(url); }
}
CS.aiExtractFrames = extractFrames;

/* ---------- 6) Reaproveitamento ---------- */
function viewReuse() {
  const a = A.reuse, r = a.res;
  const opts = S.contents.slice().sort((x, y) => String(y.planned_date).localeCompare(x.planned_date)).slice(0, 60);
  return `${pageHead('Reaproveitamento')}${banner()}
    <div class="card" style="margin-top:12px"><p class="muted small">Escolha um vídeo seu e receba novas versões da mesma ideia.</p>
      <label class="field">Vídeo<select class="input ai-in" data-t="reuse" data-f="id"><option value="">Escolha…</option>${opts.map((c) => `<option value="${c.id}" ${a.f.id === c.id ? 'selected' : ''}>${esc(c.title)} · ${c.planned_date.slice(8, 10)}/${c.planned_date.slice(5, 7)}</option>`).join('')}</select></label>
      ${goBtn('reuse', 'Gerar novas versões')}${err('reuse')}</div>
    ${r ? `<div class="tag-manual" style="margin-top:14px">gerado por IA</div>${list(r.versions).map((v, i) => `<div class="card" style="margin-top:12px"><span class="pill outra">${esc(v.type)}</span><h3 style="margin-top:8px">${esc(v.title)}</h3>${copyRow('Gancho', v.hook)}${v.outline ? `<p class="small" style="margin-top:8px">${esc(v.outline)}</p>` : ''}${copyRow('Legenda', v.caption)}
      <div class="row" style="margin-top:12px;gap:8px"><button class="btn soft sm" data-act="ai-reuse-idea" data-i="${i}">Salvar ideia</button><button class="btn sm" data-act="ai-reuse-plan" data-i="${i}">Ao planner…</button></div></div>`).join('')}` : ''}`;
}

/* ---------- 7) Análise de criadores ---------- */
function viewCreators() {
  const a = A.creators, r = a.res;
  return `${pageHead('Análise de criadores')}${banner()}
    <div class="notice" style="margin-top:12px">Analisa só o que é <b>público</b>. Não acessa contas privadas, não inventa números e não sugere copiar: só adaptar de forma original. Se não achar o perfil, eu aviso e uso apenas as suas anotações.</div>
    <div class="card" style="margin-top:12px">${field('creators', 'handle', 'Perfil ou @', 'text', '@criadora')}${field('creators', 'link', 'Link público (opcional)')}${field('creators', 'notes', 'Suas anotações sobre os vídeos dela (opcional, ajuda muito)', 'area')}
      ${goBtn('creators', 'Analisar')}${err('creators')}</div>
    ${r ? `<div class="card" style="margin-top:14px"><div class="tag-manual">${r.found ? 'baseado em fontes públicas' : 'baseado só nas suas anotações'}</div><p style="margin-top:10px">${esc(r.summary)}</p>${r.niche ? `<div class="meta">Nicho: ${esc(r.niche)}</div>` : ''}${r.frequency ? `<div class="meta">Frequência: ${esc(r.frequency)}</div>` : ''}${r.style ? `<div class="meta">Estilo: ${esc(r.style)}</div>` : ''}</div>
      ${ul('Formatos', r.formats)}${ul('Tipos de gancho', r.hook_types)}${ul('Temas recorrentes', r.themes)}${ul('Conteúdos que se destacaram', r.top_observed)}
      ${list(r.opportunities).length ? `<div class="section-title"><h2>Oportunidades para você</h2></div>${list(r.opportunities).map((o, i) => `<div class="item"><div class="title">${esc(o.idea)}</div><div class="meta">${esc(o.how_to_adapt)}</div><button class="btn soft sm" style="margin-top:10px" data-act="ai-creator-idea" data-i="${i}">Salvar ideia</button></div>`).join('')}` : ''}
      ${r.limits ? `<p class="muted small" style="margin-top:12px">Limites: ${esc(r.limits)}</p>` : ''}
      ${list(r.sources).length ? `<div class="meta" style="margin-top:8px">Fontes: ${list(r.sources).slice(0, 6).map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title || 'fonte')}</a>`).join(' · ')}</div>` : ''}` : ''}`;
}

/* ---------- registro das telas ---------- */
const views = { 'm:script': viewScript, 'm:routine': viewRoutine, 'm:aiideas': viewAiIdeas, 'm:trends': viewTrends, 'm:doctor': viewDoctor, 'm:reuse': viewReuse, 'm:creators': viewCreators };
Object.entries(views).forEach(([k, f]) => { ext.views[k] = () => { CP = []; return f(); }; });
CS.MORE.unshift(
  ['m:script', 'Ganchos e roteiros', 'Com IA', 'script'], ['m:routine', 'Rotina vira conteúdo', 'Com IA', 'wand'], ['m:trends', 'Trend Radar', 'Fontes reais', 'trend'], ['m:doctor', 'Video Doctor', 'Analisa seu vídeo', 'doctor'],
  ['m:aiideas', 'Ideias com IA', 'Para salvar', 'ideasai'], ['m:reuse', 'Reaproveitamento', 'Novas versões', 'reuse'], ['m:creators', 'Análise de criadores', 'Só dados públicos', 'creators']
);

/* ---------- carregar tendências e relatórios ---------- */
ext.loaders.push(async () => {
  S.schema3Missing = false;
  const [t, v] = await Promise.all([sb.from('trends').select('*').order('created_at', { ascending: false }), sb.from('video_reports').select('*').order('created_at', { ascending: false })]);
  for (const r of [t, v]) if (r.error) { if (CS.isMissingTable(r.error)) { S.schema3Missing = true; S.trends = []; S.reports = []; return; } throw r.error; }
  S.trends = t.data; S.reports = v.data;
});

/* ---------- ações ---------- */
const run = async (t, task, input, onOk) => {
  const a = A[t]; a.busy = true; a.err = null; render();
  try { const b = await callAI(task, input); await onOk(b.data, b); } catch (e) { a.err = e.message; if (e.code === 'missing' || e.code === 'offline') A.ping = { state: e.code, at: Date.now() }; }
  a.busy = false; render();
};
const actions = {
  'ai-copy': (el) => CS.copyText(CP[Number(el.dataset.c)] != null ? CP[Number(el.dataset.c)] : ''),
  'ai-run': (el) => {
    const t = el.dataset.t, f = A[t].f;
    if (t === 'script') {
      if (!str(f.product).trim()) { A.script.err = 'Escreva o produto ou o tema do vídeo.'; return render(); }
      return run('script', 'script', { ...f, context: ctx() }, (d) => { A.script.res = d; });
    }
    if (t === 'routine') {
      if (!str(f.text).trim()) { A.routine.err = 'Escreva a sua rotina de hoje.'; return render(); }
      return run('routine', 'routine', { text: f.text, approaches: A.routine.sel, products: (S.ents.products || []).map((p) => p.name).slice(0, 15), cast: (S.cast || []).filter((c) => !c.is_minor).map((c) => c.name), context: ctx() }, (d) => { A.routine.res = d; });
    }
    if (t === 'aiideas') return run('aiideas', 'ideas', { kind: f.kind, focus: f.focus, count: f.count, niches: (S.profile && S.profile.niches) || [], existing: S.ideas.map((i) => i.title), context: ctx() }, (d) => { A.aiideas.res = d; });
    if (t === 'trends') {
      return run('trends', 'trends', { niche: f.niche, focus: f.focus }, async (d) => {
        A.trends.note = d.note || null; A.trends.sources = list(d.sources);
        const rows = list(d.trends).filter((x) => x && x.name).map((x) => withUser({ name: str(x.name), description: nullIfEmpty(x.description), niche: nullIfEmpty(x.niche) || (f.niche !== 'Todos' ? f.niche : null), audio: nullIfEmpty(x.audio), origin: nullIfEmpty(x.origin), observed: nullIfEmpty(x.observed), evidence: nullIfEmpty(x.evidence), why: nullIfEmpty(x.why), adaptation: nullIfEmpty(x.adaptation), status: ['Encontrado', 'Em observação', 'Inspiração'].includes(x.status) ? x.status : 'Inspiração', stage: nullIfEmpty(x.stage), source_urls: list(x.source_urls).map((u) => ({ url: u, title: (list(d.sources).find((q) => q.url === u) || {}).title || 'fonte' })), query: `${f.niche} · ${f.focus}` }));
        if (!rows.length) { A.trends.note = (d.note || '') + ' Não encontrei tendências confiáveis agora. Prefiro avisar a inventar.'; return; }
        const ins = await sb.from('trends').insert(rows).select();
        if (ins.error) throw ins.error;
        S.trends = [...ins.data, ...S.trends];
      });
    }
    if (t === 'reuse') {
      const c = CS.findContent(f.id); if (!c) { A.reuse.err = 'Escolha um vídeo.'; return render(); }
      const res = c.m_views != null ? `${c.m_views} views${c.m_likes != null ? ', ' + c.m_likes + ' curtidas' : ''}` : '';
      return run('reuse', 'reuse', { title: c.title, hook: c.hook, script: c.script || c.description, caption: c.caption, product: c.product_name, results: res }, (d) => { A.reuse.res = d; });
    }
    if (t === 'creators') {
      if (!str(f.handle).trim() && !str(f.link).trim()) { A.creators.err = 'Informe o perfil ou o link.'; return render(); }
      return run('creators', 'creator', { handle: f.handle, link: f.link, notes: f.notes }, (d, b) => { A.creators.res = { ...d, sources: b.data.sources }; });
    }
    if (t === 'doctor') {
      const a = A.doctor; a.saved = false;
      return run('doctor', 'doctor', { mode: f.mode, title: f.title, transcript: f.transcript, notes: f.notes, frames: a.framesA.map(({ t: tt, data }) => ({ t: tt, data })), frames_b: a.framesB ? a.framesB.map(({ t: tt, data }) => ({ t: tt, data })) : undefined }, (d) => { a.res = d; });
    }
  },
  'ai-offline': () => { A.script.res = offlineScript(A.script.f); A.script.err = null; render(); },
  'ai-hook-save': (el) => { const h = list(A.script.res.hooks)[Number(el.dataset.i)]; return saveHook(h.text, HOOK_MAP[A.script.f.style], A.script.f.product); },
  'ai-script-plan': () => {
    const r = A.script.res, f = A.script.f, sc = list(r.script && r.script.scenes);
    planSheet({ title: (r.script && r.script.title) || f.product || 'Vídeo', kind: f.product && /comercial|review|demonstra/i.test(f.style + ' ') ? 'shop' : (f.product ? 'shop' : 'organico'), product: f.product, hook: list(r.hooks)[0] && list(r.hooks)[0].text, script: sc.map((s) => `${s.time}: ${s.scene}${s.speech ? ' — ' + s.speech : ''}`).join('\n'), caption: list(r.captions)[0], cta: list(r.ctas)[0] });
  },
  'ai-appr': (el) => { const s = A.routine.sel, k = el.dataset.k; A.routine.sel = s.includes(k) ? s.filter((x) => x !== k) : [...s, k]; render(); },
  'ai-routine-idea': (el) => { const x = list(A.routine.res.ideas)[Number(el.dataset.i)]; return saveIdea({ title: x.title, description: `${x.approach}. ${x.hook || ''}`.trim(), category: 'Vlog', content_type: x.approach, notes: list(x.scenes).join(' / ') }); },
  'ai-routine-plan': (el) => { const x = list(A.routine.res.ideas)[Number(el.dataset.i)]; planSheet({ title: x.title, kind: 'organico', hook: x.hook, script: list(x.scenes).join('\n'), caption: x.caption, cta: x.cta, product: list(x.products)[0] }); },
  'ai-idea-save': (el) => { const x = list(A.aiideas.res.ideas)[Number(el.dataset.i)]; return saveIdea({ title: x.title, description: x.description, category: x.category, content_type: x.content_type, notes: x.hook ? 'Gancho: ' + x.hook : null }); },
  'ai-reuse-idea': (el) => { const x = list(A.reuse.res.versions)[Number(el.dataset.i)]; return saveIdea({ title: x.title, description: `${x.type}. ${x.outline || ''}`, category: 'Outros', content_type: x.type, notes: x.hook ? 'Gancho: ' + x.hook : null }); },
  'ai-reuse-plan': (el) => { const x = list(A.reuse.res.versions)[Number(el.dataset.i)]; planSheet({ title: x.title, kind: 'organico', hook: x.hook, script: x.outline, caption: x.caption }); },
  'ai-creator-idea': (el) => { const o = list(A.creators.res.opportunities)[Number(el.dataset.i)]; return saveIdea({ title: o.idea, description: o.how_to_adapt, category: 'Tendências', notes: 'Inspirado na análise de um criador (adaptação original)' }); },
  'trend-status': (el) => { A.trends.status = el.dataset.s; render(); },
  'trend-fav-filter': () => { A.trends.fav = !A.trends.fav; render(); },
  'trend-fav': async (el) => { const t = S.trends.find((x) => x.id === el.dataset.id); const r = await dbSave(() => sb.from('trends').update({ is_favorite: !t.is_favorite }).eq('id', t.id).select().single()); if (r) { Object.assign(t, r.data); render(); } },
  'trend-del': async (el) => { const t = S.trends.find((x) => x.id === el.dataset.id); if (!(await CS.confirmBox('Excluir tendência?', 'Ela sai do seu histórico.'))) return; const r = await dbSave(() => sb.from('trends').delete().eq('id', t.id), 'Excluída'); if (r) { S.trends = S.trends.filter((x) => x.id !== t.id); render(); } },
  'trend-script': (el) => { const t = S.trends.find((x) => x.id === el.dataset.id); A.script.f = { ...A.script.f, product: t.name, notes: `Adaptar a tendência: ${t.description || t.name}. ${t.adaptation || ''}`, style: 'Curiosidade' }; A.script.res = null; CS.S.view = 'm:script'; render(); },
  'trend-plan': (el) => { const t = S.trends.find((x) => x.id === el.dataset.id); planSheet({ title: `Tendência: ${t.name}`, kind: 'organico', description: t.adaptation || t.description }); },
  'doc-pick': (el) => { const inp = document.getElementById('doc-file'); inp.value = ''; inp.onchange = async () => { const file = inp.files[0]; if (!file) return; A.doctor.err = null; toast('Lendo o vídeo…'); try { const fr = await extractFrames(file); if (el.dataset.v === 'B') A.doctor.framesB = fr; else { A.doctor.framesA = fr; A.doctor.framesB = null; A.doctor.res = null; } } catch (e) { A.doctor.err = e.message; } render(); }; inp.click(); },
  'doc-save': async () => {
    const a = A.doctor, f = a.f; if (a.saved || !a.res) return;
    const r = await dbSave(() => sb.from('video_reports').insert(withUser({ title: str(f.title).trim() || 'Vídeo sem título', mode: f.mode, compared: !!a.framesB, report: a.res })).select().single(), 'Relatório salvo');
    if (r) { S.reports.unshift(r.data); a.saved = true; render(); }
  },
  'doc-open': (el) => { const x = S.reports.find((r) => r.id === el.dataset.id); if (x) reportSheet(x); },
  'doc-del': async (el) => { if (!(await CS.confirmBox('Excluir relatório?', 'Não dá para desfazer.'))) return; const r = await dbSave(() => sb.from('video_reports').delete().eq('id', el.dataset.id), 'Excluído'); if (r) { S.reports = S.reports.filter((x) => x.id !== el.dataset.id); closeSheet(); render(); } },
  /* capa */
  'cv-ai': async () => {
    const s = window.__cover || {}; A.cover = A.cover || { busy: false, err: null, res: null }; A.cover.busy = true; A.cover.err = null; render();
    try { const b = await callAI('cover_titles', { topic: s.title || 'meu vídeo', template: s.tpl }); A.cover.res = list(b.data.titles); } catch (e) { A.cover.err = e.message; }
    A.cover.busy = false; render();
  },
  'cv-pick': (el) => { const x = A.cover.res[Number(el.dataset.i)]; const s = window.__cover; s.title = x.title; s.sub = x.subtitle || ''; render(); },
  /* comentários */
  'ai-reply': async (el) => {
    const c = (S.ents.comments || []).find((x) => x.id === el.dataset.id); if (!c) return;
    toast('Pensando…');
    try {
      const b = await callAI('comment_reply', { comment: c.body, kind: c.kind }); const d = b.data; window.__replyFor = c;
      openSheet(`<div class="head"><h2>Respostas sugeridas</h2><button class="icon-btn sm" data-act="close">${ICON.x}</button></div><div class="tag-manual">gerado por IA</div>
        ${list(d.replies).map((r, i) => `<div class="item"><span class="pill">${esc(r.tone)}</span><p style="margin-top:8px">${esc(r.text)}</p><div class="row" style="gap:8px;margin-top:8px">${cpBtn(r.text)}<button class="btn soft sm" data-act="ai-reply-use" data-t="${esc(r.text)}">Usar como minha resposta</button></div></div>`).join('')}
        ${d.video_idea ? `<div class="card" style="margin-top:12px"><b>Ideia de vídeo:</b> ${esc(d.video_idea.title)}${copyRow('Gancho', d.video_idea.hook)}<button class="btn soft sm" style="margin-top:10px" data-act="ai-reply-idea" data-ti="${esc(d.video_idea.title)}" data-d="${esc(d.video_idea.script || '')}">Salvar ideia</button></div>` : ''}`);
    } catch (e) { toast(e.message, true); }
  },
  'ai-reply-use': async (el) => { const c = window.__replyFor; const r = await dbSave(() => sb.from('fan_comments').update({ reply: el.dataset.t, status: 'Respondido' }).eq('id', c.id).select().single(), 'Resposta salva no comentário'); if (r) { Object.assign(c, r.data); closeSheet(); render(); } },
  'ai-reply-idea': (el) => saveIdea({ title: el.dataset.ti, description: el.dataset.d, category: 'Outros', content_type: 'Resposta a comentário' }),
  /* vídeo do planner */
  'ai-fill': async () => {
    const f = document.querySelector('form[data-form=content]'); if (!f) return;
    const title = f.elements.title.value.trim(); if (!title) { toast('Escreva o título do vídeo primeiro.', true); return; }
    toast('Pensando…');
    try {
      const b = await callAI('fill', { title, kind: f.elements.kind.value, product: f.elements.product_name.value, description: f.elements.description.value, context: ctx() }); const d = b.data; let n = 0;
      [['hook', d.hook], ['script', d.script], ['caption', d.caption], ['cta', d.cta]].forEach(([k, v]) => { const el = f.elements[k]; if (el && !el.value.trim() && v) { el.value = str(v); n++; } });
      toast(n ? 'Preenchi os campos vazios. Revise e salve.' : 'Os campos já estavam preenchidos.');
    } catch (e) { toast(e.message, true); }
  }
};
Object.assign(ext.actions, actions);

/* ---------- ligações nas telas existentes ---------- */
const coverView = ext.views['m:cover'];
ext.views['m:cover'] = () => {
  const c = A.cover || {};
  return coverView() + `<div class="section-title"><h2>Títulos com IA</h2></div><div class="card"><p class="muted small">Sugestões a partir do título que está na capa.</p>
    <button class="btn soft block" style="margin-top:10px" data-act="cv-ai" ${c.busy ? 'disabled' : ''}>${c.busy ? 'Pensando…' : 'Sugerir títulos'}</button>${c.err ? `<div class="notice err" style="margin-top:10px">${esc(c.err)}</div>` : ''}
    ${list(c.res).length ? `<div class="chips" style="margin-top:12px">${c.res.map((x, i) => `<button class="chip" data-act="cv-pick" data-i="${i}">${esc(x.title)}</button>`).join('')}</div>` : ''}</div>`;
};
CS.E.comments.extra = ((orig) => (r) => orig(r) + (r ? `<button class="btn soft" type="button" data-act="ai-reply" data-id="${r.id}">Sugerir respostas com IA</button>` : ''))(CS.E.comments.extra);
ext.contentButtons = ((orig) => (c) => (orig ? orig(c) : '') + '<button class="btn soft" type="button" data-act="ai-fill">Sugerir gancho e roteiro com IA</button>')(ext.contentButtons);
})();
