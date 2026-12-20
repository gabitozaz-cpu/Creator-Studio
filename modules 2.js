/* Creator Studio · módulos (Etapa 3+): produtos, parcerias, campanhas, lives, financeiro, ganchos,
   comentários, lembretes, metas. Usa o motor genérico de cadastro abaixo. */
(() => {
'use strict';
const CS = window.CS;
const { S, sb, esc, pad, todayStr, addDays, parseYmd, ymd, ICON, toast, openSheet, closeSheet, confirmBox, dbSave, withUser, nowIso, nullIfEmpty, render } = CS;
const ext = CS.ext;
S.ents = {}; S.followerLog = []; S.schema2Missing = false; S.finMonth = todayStr().slice(0, 7);
const ui = {};
const getUi = (k) => (ui[k] = ui[k] || { q: '', chip: 0 });

/* ---------- utilitários ---------- */
const money = (n) => (n == null || n === '' ? '—' : Number(n).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
const num = (v) => { const s = String(v ?? '').trim().replace(',', '.'); if (s === '') return null; const n = Number(s); return Number.isFinite(n) ? n : null; };
const toInt = (v) => { const n = num(v); return n == null ? null : Math.round(n); };
const dmy = (s) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}` : '');
const dmyFull = (s) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '');
const toLocalInput = (iso) => { const d = new Date(iso); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const COPY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/></svg>';
const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const sum = (arr, f) => arr.reduce((a, x) => a + (Number(f(x)) || 0), 0);
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); toast('Copiado'); }
  catch (e) {
    const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast('Copiado'); } catch (_) { toast('Não consegui copiar', true); }
    ta.remove();
  }
}
const pageHead = (title, right = '') => `<div class="row between"><div class="row"><button class="icon-btn sm" data-act="nav" data-v="more" aria-label="Voltar">${ICON.left}</button><h1>${esc(title)}</h1></div><div>${right}</div></div>`;
const setupNotice = () => `<div class="card" style="margin-top:16px"><h3>Falta um passo ✨</h3><p class="muted" style="margin-top:6px">Para usar essa ferramenta, rode o arquivo <b>schema2.sql</b> no Supabase (SQL Editor → New query → Run) e atualize o app.</p></div>`;
const videosOf = (name) => { const n = String(name || '').trim().toLowerCase(); return n ? S.contents.filter((c) => (c.product_name || '').trim().toLowerCase() === n) : []; };
const sel = (list, name, v) => `<select class="input" name="${name}">${list.map((o) => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;

/* ---------- listas de opções ---------- */
const PROD_STATUS = ['Recebido', 'Gravando', 'Divulgado', 'Pausado'];
const PARTNER_STATUS = ['Prospectar', 'Contato realizado', 'Aguardando resposta', 'Negociação', 'Aprovada', 'Produto recebido', 'Conteúdo em produção', 'Aguardando aprovação', 'Entregue', 'Pagamento pendente', 'Concluída'];
const PARTNER_DONE = ['Entregue', 'Pagamento pendente', 'Concluída'];
const CAMP_STATUS = ['Aguardando análise', 'Account Review', 'Content Review', 'Necessita correção', 'Aprovado', 'Reprovado'];
const HOOK_CATS = ['Curiosidade', 'Humor', 'Problema e solução', 'Polêmica leve', 'Identificação', 'Storytelling', 'Demonstração de produto', 'Beleza', 'Moda', 'Pets', 'Lifestyle', 'Veterinária', 'TikTok Shop'];
const FIN_REC = ['Comissão TikTok Shop', 'Parceria paga', 'Permuta', 'Campanha', 'Outra receita'];
const FIN_GAS = ['Produção', 'Produtos', 'Outro gasto'];
const REM_KINDS = ['Gravar', 'Editar', 'Publicar', 'Fazer live', 'Entregar parceria', 'Atualizar campanha', 'Conferir pagamentos', 'Revisar métricas', 'Outro'];

/* ---------- definição dos cadastros ---------- */
const pill = (txt, cls = '') => `<span class="pill ${cls}">${esc(txt)}</span>`;
const E = {
  products: {
    table: 'products', title: 'Produtos', one: 'Produto', empty: 'Cadastre os produtos que você divulga.',
    intro: 'O app liga seus vídeos aos produtos pelo nome. Escolha o produto ao planejar um vídeo.',
    fields: [
      { k: 'name', l: 'Nome', t: 'text', req: 1 }, { k: 'photo_path', l: 'Foto', t: 'image' },
      { k: 'store', l: 'Loja', t: 'text' }, { k: 'price', l: 'Preço (R$)', t: 'number' },
      { k: 'commission_pct', l: 'Comissão (%)', t: 'number' }, { k: 'link', l: 'Link do produto', t: 'url' },
      { k: 'category', l: 'Categoria', t: 'text' }, { k: 'received_date', l: 'Data de recebimento', t: 'date' },
      { k: 'status', l: 'Status', t: 'select', opts: PROD_STATUS, req: 1, def: 'Recebido' },
      { k: 'sales_count', l: 'Quantidade de vendas', t: 'int' }, { k: 'earnings', l: 'Ganhos (R$)', t: 'number' },
      { k: 'notes', l: 'Observações', t: 'textarea' }],
    chips: () => [
      { l: 'Todos', f: () => true },
      { l: 'Sem vídeo', f: (r) => r.status !== 'Pausado' && videosOf(r.name).length === 0 },
      { l: 'Divulgados', f: (r) => videosOf(r.name).some((c) => c.published_at) },
      { l: 'Melhor desempenho', f: (r) => (r.earnings || 0) > 0 || (r.sales_count || 0) > 0, sort: (a, b) => (b.earnings || 0) - (a.earnings || 0) || (b.sales_count || 0) - (a.sales_count || 0) }],
    card(r) {
      const v = videosOf(r.name), pub = v.filter((c) => c.published_at).length, views = sum(v, (c) => c.m_views);
      const conv = r.sales_count != null && views > 0 ? `${(r.sales_count / views * 1000).toFixed(1).replace('.', ',')} vendas por 1.000 views` : '';
      return {
        img: r.photo_path, t: r.name,
        s: [[r.store, r.price != null ? money(r.price) : '', r.commission_pct != null ? r.commission_pct + '% de comissão' : ''].filter(Boolean).join(' · '),
          `${v.length} vídeo${v.length === 1 ? '' : 's'} · ${pub} publicado${pub === 1 ? '' : 's'}${r.sales_count != null ? ' · ' + r.sales_count + ' venda(s)' : ''}${r.earnings != null ? ' · ' + money(r.earnings) : ''}`, conv],
        pills: [pill(r.status, r.status === 'Divulgado' ? 'shop' : ''), r.status !== 'Pausado' && v.length === 0 ? pill('sem vídeo', 'warn') : '']
      };
    }
  },
  partnerships: {
    table: 'partnerships', title: 'Parcerias', one: 'Parceria', empty: 'Cadastre marcas e lojas com quem você conversa ou trabalha.',
    fields: [
      { k: 'brand', l: 'Nome da marca', t: 'text', req: 1 }, { k: 'contact', l: 'Contato', t: 'text' },
      { k: 'site', l: 'Instagram ou site', t: 'url' }, { k: 'product_received', l: 'Produto recebido', t: 'text' },
      { k: 'ptype', l: 'Tipo de parceria', t: 'select', opts: ['Paga', 'Gratuita', 'Permuta', 'Comissão'], req: 1, def: 'Paga' },
      { k: 'value', l: 'Valor negociado (R$)', t: 'number' }, { k: 'videos_qty', l: 'Quantidade de vídeos', t: 'int' },
      { k: 'delivered_qty', l: 'Vídeos já entregues', t: 'int' }, { k: 'deadline', l: 'Prazo', t: 'date' },
      { k: 'status', l: 'Status', t: 'select', opts: PARTNER_STATUS, req: 1, def: 'Prospectar' },
      { k: 'payment_status', l: 'Pagamento', t: 'select', opts: ['Não se aplica', 'Pendente', 'Pago'], req: 1, def: 'Não se aplica' },
      { k: 'paid_date', l: 'Data do pagamento', t: 'date' }, { k: 'links', l: 'Links dos conteúdos', t: 'textarea' },
      { k: 'history', l: 'Histórico de conversas', t: 'textarea', ph: 'Ex.: 20/12 — enviei a proposta' }, { k: 'notes', l: 'Observações', t: 'textarea' }],
    chips: () => [{ l: 'Todas', f: () => true }, { l: 'Em andamento', f: (r) => !['Concluída'].includes(r.status) }, { l: 'Prazo próximo', f: (r) => r.deadline && !PARTNER_DONE.includes(r.status) && r.deadline <= addDays(todayStr(), 7) }, { l: 'Pagamento pendente', f: (r) => r.payment_status === 'Pendente' }, { l: 'Concluídas', f: (r) => r.status === 'Concluída' }],
    extra: (r) => (r ? `<button class="btn soft" type="button" data-act="msg-templates" data-id="${r.id}">Mensagens modelo</button><button class="btn ghost" type="button" data-act="hist-today">Adicionar data ao histórico</button>` : '<button class="btn ghost" type="button" data-act="hist-today">Adicionar data ao histórico</button>'),
    card(r) {
      const late = r.deadline && r.deadline < todayStr() && !PARTNER_DONE.includes(r.status);
      return {
        t: r.brand,
        s: [[r.ptype, r.value != null ? money(r.value) : '', r.videos_qty != null ? `${r.delivered_qty || 0}/${r.videos_qty} vídeos` : ''].filter(Boolean).join(' · '), r.deadline ? 'Prazo: ' + dmyFull(r.deadline) : ''],
        pills: [pill(r.status, PARTNER_DONE.includes(r.status) ? 'shop' : ''), r.payment_status === 'Pendente' ? pill('pagamento pendente', 'warn') : '', late ? pill('prazo vencido', 'warn') : '']
      };
    }
  },
  campaigns: {
    table: 'campaigns', title: 'Campanhas', one: 'Campanha', empty: 'Cadastre campanhas da Temu e de outras plataformas para acompanhar a aprovação.',
    intro: 'Você atualiza o status à mão. O app não acessa sua conta Temu ou TikTok.',
    fields: [
      { k: 'platform', l: 'Plataforma', t: 'text', ph: 'Temu, TikTok Shop…' }, { k: 'name', l: 'Campanha', t: 'text', req: 1 },
      { k: 'product', l: 'Produto', t: 'text' }, { k: 'deadline', l: 'Prazo', t: 'date' },
      { k: 'deliverables', l: 'Entregáveis', t: 'textarea' }, { k: 'content_link', l: 'Link do conteúdo', t: 'url' },
      { k: 'status', l: 'Status', t: 'select', opts: CAMP_STATUS, req: 1, def: 'Aguardando análise' }, { k: 'notes', l: 'Observações', t: 'textarea' }],
    chips: () => [{ l: 'Todas', f: () => true }, ...CAMP_STATUS.map((s) => ({ l: s, f: (r) => r.status === s }))],
    card: (r) => ({ t: r.name, s: [[r.platform, r.product].filter(Boolean).join(' · '), r.deadline ? 'Prazo: ' + dmyFull(r.deadline) : ''], pills: [pill(r.status, ['Necessita correção', 'Reprovado'].includes(r.status) ? 'warn' : r.status === 'Aprovado' ? 'shop' : '')] })
  },
  lives: {
    table: 'lives', title: 'Lives', one: 'Live', empty: 'Agende sua próxima live e organize o roteiro.',
    fields: [
      { k: 'title', l: 'Tema', t: 'text', req: 1 }, { k: 'live_date', l: 'Data', t: 'date', req: 1, def: 'today' }, { k: 'live_time', l: 'Horário', t: 'time' },
      { k: 'status', l: 'Status', t: 'select', opts: ['Agendada', 'Realizada', 'Cancelada'], req: 1, def: 'Agendada' },
      { k: 'products', l: 'Produtos, na ordem de apresentação (um por linha)', t: 'textarea' }, { k: 'offers', l: 'Ofertas', t: 'textarea' },
      { k: 'script', l: 'Roteiro', t: 'textarea' }, { k: 'welcome_phrases', l: 'Frases para receber novos espectadores', t: 'textarea' },
      { k: 'low_phrases', l: 'Frases para momentos de pouca audiência', t: 'textarea' }, { k: 'interaction', l: 'Chamadas para interação', t: 'textarea' },
      { k: 'buy_ctas', l: 'CTAs de compra', t: 'textarea' },
      { k: 'duration_min', l: 'Resultado: duração (min)', t: 'int' }, { k: 'views', l: 'Resultado: visualizações', t: 'int' },
      { k: 'peak_viewers', l: 'Resultado: pico de espectadores', t: 'int' }, { k: 'clicks', l: 'Resultado: cliques', t: 'int' },
      { k: 'sales_count', l: 'Resultado: vendas', t: 'int' }, { k: 'commission', l: 'Resultado: comissão (R$)', t: 'number' },
      { k: 'best_products', l: 'Resultado: produtos mais vendidos', t: 'text' }, { k: 'notes', l: 'Observações', t: 'textarea' }],
    chips: () => [{ l: 'Todas', f: () => true }, { l: 'Próximas', f: (r) => r.status === 'Agendada' && r.live_date >= todayStr(), sort: (a, b) => a.live_date.localeCompare(b.live_date) }, { l: 'Realizadas', f: (r) => r.status === 'Realizada' }],
    extra: () => '<button class="btn soft" type="button" data-act="live-tpl">Inserir frases prontas (modelos)</button>',
    card: (r) => ({ t: r.title, s: [`${dmyFull(r.live_date)}${r.live_time ? ' às ' + r.live_time.slice(0, 5) : ''}`, r.status === 'Realizada' ? [r.views != null ? r.views + ' views' : '', r.peak_viewers != null ? 'pico ' + r.peak_viewers : '', r.sales_count != null ? r.sales_count + ' vendas' : '', r.commission != null ? money(r.commission) : ''].filter(Boolean).join(' · ') : ''], pills: [pill(r.status, r.status === 'Realizada' ? 'shop' : '')] })
  },
  hooks: {
    table: 'hooks', title: 'Banco de ganchos', one: 'Gancho', empty: 'Salve aqui os ganchos que funcionam para você.',
    fields: [
      { k: 'text', l: 'Gancho', t: 'textarea', req: 1 }, { k: 'category', l: 'Categoria', t: 'select', opts: HOOK_CATS, req: 1, def: 'Curiosidade' },
      { k: 'product_name', l: 'Produto relacionado', t: 'text' }, { k: 'video_title', l: 'Vídeo relacionado', t: 'text' }],
    chips: () => [{ l: 'Todos', f: () => true }, { l: '★ Favoritos', f: (r) => r.is_favorite }, ...HOOK_CATS.map((c) => ({ l: c, f: (r) => r.category === c }))],
    after: () => hookTemplates(),
    card: (r) => ({
      t: r.text, s: [[r.product_name, r.video_title].filter(Boolean).join(' · ')], pills: [pill(r.category)],
      right: `<div style="display:flex;flex-direction:column;gap:6px"><button class="icon-btn sm" data-act="hook-fav" data-id="${r.id}" style="${r.is_favorite ? 'background:var(--blush)' : ''}" aria-label="Favoritar">${r.is_favorite ? ICON.starf : ICON.staro}</button><button class="icon-btn sm" data-act="hook-copy" data-id="${r.id}" aria-label="Copiar">${COPY}</button></div>`
    })
  },
  comments: {
    table: 'fan_comments', title: 'Comentários', one: 'Comentário', empty: 'Guarde comentários e dúvidas dos seguidores para virarem vídeos.',
    intro: 'Cadastro manual: o app não importa comentários do TikTok.',
    fields: [
      { k: 'body', l: 'Comentário', t: 'textarea', req: 1 }, { k: 'author', l: 'Quem comentou', t: 'text' },
      { k: 'kind', l: 'Tipo', t: 'select', opts: ['Pergunta', 'Elogio', 'Crítica', 'Pedido de vídeo', 'Dúvida de produto'], req: 1, def: 'Pergunta' },
      { k: 'video_ref', l: 'Em qual vídeo', t: 'text' }, { k: 'status', l: 'Status', t: 'select', opts: ['Novo', 'Respondido', 'Virou ideia'], req: 1, def: 'Novo' },
      { k: 'reply', l: 'Minha resposta', t: 'textarea' }, { k: 'notes', l: 'Observações', t: 'textarea' }],
    chips: () => [{ l: 'Todos', f: () => true }, { l: 'Perguntas', f: (r) => r.kind === 'Pergunta' || r.kind === 'Dúvida de produto' }, { l: 'Novos', f: (r) => r.status === 'Novo' }, { l: 'Repetidas', f: (r) => repeatCount(r) > 1 }],
    extra: (r) => (r ? `<button class="btn soft" type="button" data-act="comment-idea" data-id="${r.id}">Transformar em ideia de vídeo</button>` : ''),
    card(r) { const n = repeatCount(r); return { t: r.body.length > 120 ? r.body.slice(0, 120) + '…' : r.body, s: [[r.author, r.video_ref].filter(Boolean).join(' · ')], pills: [pill(r.kind), pill(r.status, r.status === 'Novo' ? 'warn' : ''), n > 1 ? pill('repetida ×' + n, 'shop') : ''] }; }
  },
  finance: {
    table: 'finance_entries', title: 'Lançamento', one: 'Lançamento', empty: '',
    fields: [
      { k: 'etype', l: 'Tipo', t: 'select', opts: ['Receita', 'Gasto'], req: 1, def: 'Receita' },
      { k: 'source', l: 'Origem', t: 'select', opts: [...FIN_REC, ...FIN_GAS], req: 1, def: 'Comissão TikTok Shop' },
      { k: 'description', l: 'Descrição', t: 'text' }, { k: 'amount', l: 'Valor (R$)', t: 'number', req: 1 },
      { k: 'entry_date', l: 'Data', t: 'date', req: 1, def: 'today' },
      { k: 'status', l: 'Situação', t: 'select', opts: ['Concluído', 'Pendente'], req: 1, def: 'Concluído' },
      { k: 'due_date', l: 'Data prevista do pagamento (se pendente)', t: 'date' }, { k: 'campaign', l: 'Campanha ou parceria', t: 'text' }, { k: 'notes', l: 'Observações', t: 'textarea' }]
  },
  reminders: {
    table: 'reminders', title: 'Lembretes', one: 'Lembrete', empty: '',
    fields: [
      { k: 'title', l: 'O que lembrar', t: 'text', req: 1 }, { k: 'remind_at', l: 'Quando', t: 'datetime', req: 1, def: 'now' },
      { k: 'kind', l: 'Tipo', t: 'select', opts: REM_KINDS, req: 1, def: 'Outro' }, { k: 'notes', l: 'Observações', t: 'textarea' }, { k: 'done', l: 'Já concluído', t: 'bool' }]
  },
  targets: {
    table: 'targets', title: 'Metas e oportunidades', one: 'Meta', empty: 'Crie metas de seguidores, vendas, lives e parcerias.',
    fields: [
      { k: 'title', l: 'Meta', t: 'text', req: 1, ph: 'Ex.: chegar a 5.000 seguidores' },
      { k: 'metric', l: 'Tipo', t: 'select', opts: ['Seguidores', 'Vídeos publicados', 'Lives', 'Parcerias', 'Vendas', 'Engajamento', 'Outra'], req: 1, def: 'Outra' },
      { k: 'target_value', l: 'Valor da meta', t: 'number', req: 1 }, { k: 'current_value', l: 'Valor atual', t: 'number', def: 0 },
      { k: 'deadline', l: 'Prazo (opcional)', t: 'date' }, { k: 'status', l: 'Situação', t: 'select', opts: ['Em andamento', 'Concluída', 'Pausada'], req: 1, def: 'Em andamento' },
      { k: 'history', l: 'Histórico (preenchido sozinho)', t: 'textarea' }, { k: 'notes', l: 'Observações', t: 'textarea' }],
    chips: () => [{ l: 'Todas', f: () => true }, { l: 'Em andamento', f: (r) => r.status === 'Em andamento' }, { l: 'Concluídas', f: (r) => r.status === 'Concluída' }],
    beforeSave(row, old) {
      if (!old || Number(old.current_value) !== Number(row.current_value)) {
        const d = new Date(); const line = `${pad(d.getDate())}/${pad(d.getMonth() + 1)}: ${row.current_value}`;
        row.history = [line, row.history || (old && old.history) || ''].filter(Boolean).join('\n');
      }
      if (Number(row.current_value) >= Number(row.target_value) && row.status === 'Em andamento') row.status = 'Concluída';
    },
    card(r) {
      const pct = r.target_value > 0 ? Math.min(100, Math.round((r.current_value / r.target_value) * 100)) : 0;
      return { t: r.title, s: [`${Number(r.current_value).toLocaleString('pt-BR')} de ${Number(r.target_value).toLocaleString('pt-BR')} (${pct}%)${r.deadline ? ' · até ' + dmyFull(r.deadline) : ''}`], html: `<div class="progress" style="margin-top:8px"><i style="width:${pct}%"></i></div>`, pills: [pill(r.status, r.status === 'Concluída' ? 'shop' : '')] };
    }
  }
};
CS.E = E;
Object.assign(CS, { money, num, copyText, pageHead, videosOf });
const repeatCount = (r) => { const k = norm(r.body); if (k.length < 6) return 1; return (S.ents.comments || []).filter((x) => norm(x.body) === k).length; };

/* ---------- motor genérico: lista, formulário, salvar, excluir ---------- */
const searchText = (e, r) => e.fields.filter((f) => ['text', 'textarea', 'url'].includes(f.t)).map((f) => r[f.k] || '').join(' ').toLowerCase();
function cardHtml(key, r) {
  const c = E[key].card(r);
  const img = c.img !== undefined ? CS.avatarHtml(c.img, c.t) : '';
  const lines = (c.s || []).filter(Boolean).map((x) => `<div class="meta">${esc(x)}</div>`).join('');
  const pills = (c.pills || []).filter(Boolean);
  return `<div class="item" data-act="ent-edit" data-e="${key}" data-id="${r.id}"><div class="row" style="align-items:flex-start">${img}<div class="grow"><div class="title">${esc(c.t)}</div>${lines}${c.html || ''}${pills.length ? `<div class="chips" style="margin-top:6px">${pills.join('')}</div>` : ''}</div>${c.right || ''}</div></div>`;
}
const emptyHtml = (e, key) => `<div class="card empty"><div class="big">${esc(getUi(key).q || getUi(key).chip ? 'Nada encontrado' : 'Nada por aqui ainda')}</div><p class="small">${esc(e.empty || '')}</p></div>`;
function entList(key) {
  const e = E[key];
  if (S.schema2Missing) return pageHead(e.title) + setupNotice();
  const u = getUi(key), chips = e.chips ? e.chips() : [];
  let rows = (S.ents[key] || []).slice();
  const ch = chips[u.chip] || null;
  if (ch) { rows = rows.filter(ch.f); if (ch.sort) rows.sort(ch.sort); }
  const q = u.q.trim().toLowerCase();
  if (q) rows = rows.filter((r) => searchText(e, r).includes(q));
  return `${pageHead(e.title, `<button class="icon-btn" data-act="ent-new" data-e="${key}" aria-label="Novo">${ICON.plus}</button>`)}
    ${e.intro ? `<p class="muted small" style="margin-top:6px">${esc(e.intro)}</p>` : ''}
    <input class="input ent-q" data-e="${key}" type="search" placeholder="Buscar" value="${esc(u.q)}" style="margin-top:12px">
    ${chips.length ? `<div class="chips" style="margin-top:10px">${chips.map((c, i) => `<button class="chip ${i === u.chip ? 'on' : ''}" data-act="ent-chip" data-e="${key}" data-i="${i}">${esc(c.l)}</button>`).join('')}</div>` : ''}
    <div style="margin-top:14px">${rows.length ? rows.map((r) => cardHtml(key, r)).join('') : emptyHtml(e, key)}</div>
    ${e.after ? e.after() : ''}`;
}
function fieldHtml(f, row) {
  let v = row ? row[f.k] : f.def;
  if (!row && f.def === 'today') v = todayStr();
  if (!row && f.def === 'now') { const d = new Date(Date.now() + 3600e3); d.setMinutes(0, 0, 0); v = d.toISOString(); }
  const val = v == null ? '' : v, L = esc(f.l);
  switch (f.t) {
    case 'textarea': return `<label class="field">${L}<textarea class="input" name="${f.k}" placeholder="${esc(f.ph || '')}">${esc(val)}</textarea></label>`;
    case 'select': return `<label class="field">${L}<select class="input" name="${f.k}">${f.req ? '' : '<option value="">—</option>'}${f.opts.map((o) => `<option ${o === val ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
    case 'bool': return `<label class="check"><input type="checkbox" name="${f.k}" ${val === true ? 'checked' : ''}> ${L}</label>`;
    case 'image': return `<div class="row" style="margin-top:14px">${CS.avatarHtml(val || null, '?', 'lg')}<div class="grow"><button type="button" class="btn soft sm" data-act="ent-img" data-k="${f.k}">${L}</button><div class="muted small" id="img-note-${f.k}" style="margin-top:6px">${val ? 'Foto salva.' : 'Opcional.'}</div></div></div>`;
    case 'datetime': return `<label class="field">${L}<input class="input" type="datetime-local" name="${f.k}" value="${val ? toLocalInput(val) : ''}"></label>`;
    case 'date': return `<label class="field">${L}<input class="input" type="date" name="${f.k}" value="${esc(val)}"></label>`;
    case 'time': return `<label class="field">${L}<input class="input" type="time" name="${f.k}" value="${esc(String(val).slice(0, 5))}"></label>`;
    case 'number': case 'int': return `<label class="field">${L}<input class="input" type="text" inputmode="${f.t === 'int' ? 'numeric' : 'decimal'}" autocomplete="off" name="${f.k}" value="${esc(val === '' ? '' : String(val).replace('.', f.t === 'int' ? '' : ','))}"></label>`;
    default: return `<label class="field">${L}<input class="input" name="${f.k}" value="${esc(val)}" ${f.t === 'url' ? 'inputmode="url" autocapitalize="none"' : ''} placeholder="${esc(f.ph || '')}"></label>`;
  }
}
function entSheet(key, row) {
  const e = E[key];
  window.__entImg = {};
  openSheet(`
    <div class="head"><h2>${row ? 'Editar' : 'Novo'} · ${esc(e.one.toLowerCase())}</h2><button class="icon-btn sm" data-act="close" aria-label="Fechar">${ICON.x}</button></div>
    <form data-form="ent" data-e="${key}" data-id="${row ? row.id : ''}">
      ${e.fields.map((f) => fieldHtml(f, row)).join('')}
      <div class="actions">
        <button class="btn" type="submit">Salvar</button>
        ${e.extra ? e.extra(row) : ''}
        ${row ? `<button class="btn danger" type="button" data-act="ent-del" data-e="${key}" data-id="${row.id}">Excluir</button>` : ''}
        <button class="btn ghost" type="button" data-act="close">Cancelar</button>
      </div>
    </form>`);
}
async function hydrate2() {
  const paths = [...(S.ents.products || []).map((p) => p.photo_path), ...S.contents.map((c) => c.cover_path)].filter(Boolean).filter((p) => !S.urls[p]);
  if (!paths.length) return;
  const { data } = await sb.storage.from('media').createSignedUrls(paths, 3600);
  (data || []).forEach((r) => { if (r.signedUrl) S.urls[r.path] = r.signedUrl; });
}
CS.hydrate2 = hydrate2;

ext.forms.ent = async (form) => {
  const key = form.dataset.e, id = form.dataset.id, e = E[key], f = form.elements;
  const old = id ? (S.ents[key] || []).find((r) => r.id === id) : null;
  const row = {};
  for (const fd of e.fields) {
    const el = f[fd.k];
    if (fd.t === 'bool') { row[fd.k] = el.checked; continue; }
    if (fd.t === 'image') {
      row[fd.k] = old ? old[fd.k] || null : null;
      if (window.__entImg && window.__entImg[fd.k]) {
        const np = await CS.uploadImage(window.__entImg[fd.k], key);
        if (old && old[fd.k]) await CS.removeFile(old[fd.k]);
        row[fd.k] = np;
      }
      continue;
    }
    const raw = el.value;
    let v;
    if (fd.t === 'number') v = num(raw);
    else if (fd.t === 'int') v = toInt(raw);
    else if (fd.t === 'datetime') v = raw ? new Date(raw).toISOString() : null;
    else if (fd.t === 'select') v = raw === '' ? null : raw;
    else v = nullIfEmpty(raw);
    if (fd.req && (v == null || v === '')) { toast(`Preencha: ${fd.l}`, true); return; }
    row[fd.k] = v;
  }
  if (e.beforeSave) e.beforeSave(row, old);
  const r = await dbSave(() => id ? sb.from(e.table).update(row).eq('id', id).select().single() : sb.from(e.table).insert(withUser(row)).select().single(), 'Salvo');
  if (!r) return;
  if (id) S.ents[key] = S.ents[key].map((x) => (x.id === id ? r.data : x)); else S.ents[key].unshift(r.data);
  await hydrate2(); closeSheet(); render();
};

/* ---------- carregar ---------- */
ext.loaders.push(async () => {
  S.schema2Missing = false;
  const keys = Object.keys(E);
  const res = await Promise.all([...keys.map((k) => sb.from(E[k].table).select('*').order('created_at', { ascending: false })), sb.from('follower_log').select('*').order('log_date', { ascending: true })]);
  for (const r of res) {
    if (r.error) { if (CS.isMissingTable(r.error)) { S.schema2Missing = true; keys.forEach((k) => { S.ents[k] = []; }); return; } throw r.error; }
  }
  keys.forEach((k, i) => { S.ents[k] = res[i].data; });
  S.followerLog = res[keys.length].data;
  await hydrate2();
});

ext.profileSaved = async (p, prev) => {
  if (S.schema2Missing || p.followers == null || p.followers === prev) return;
  const r = await sb.from('follower_log').insert(withUser({ followers: p.followers, log_date: todayStr() })).select().single();
  if (!r.error) S.followerLog.push(r.data);
};

/* ---------- conteúdo (planner): resultados, capa, lembrete, TikTok ---------- */
ext.contentExtras = (v) => {
  if (S.schema2Missing) return '';
  const nv = (x) => (x == null ? '' : x);
  const cov = v.cover_path && S.urls[v.cover_path];
  return `<details class="card" style="margin-top:14px"><summary style="font-weight:600;cursor:pointer">Resultados e capa</summary>
    <p class="muted small" style="margin-top:8px">Preencha depois de publicar. Esses números são informados por você.</p>
    <div class="row" style="gap:8px"><label class="field grow">Views<input class="input" type="number" inputmode="numeric" name="m_views" value="${nv(v.m_views)}"></label><label class="field grow">Curtidas<input class="input" type="number" inputmode="numeric" name="m_likes" value="${nv(v.m_likes)}"></label></div>
    <div class="row" style="gap:8px"><label class="field grow">Comentários<input class="input" type="number" inputmode="numeric" name="m_comments" value="${nv(v.m_comments)}"></label><label class="field grow">Compart.<input class="input" type="number" inputmode="numeric" name="m_shares" value="${nv(v.m_shares)}"></label></div>
    <label class="field">Vendas geradas<input class="input" type="number" inputmode="numeric" name="m_sales" value="${nv(v.m_sales)}"></label>
    <div class="row" style="margin-top:14px">${cov ? `<img src="${esc(cov)}" alt="" style="width:54px;height:96px;object-fit:cover;border-radius:10px">` : ''}<div class="grow"><button type="button" class="btn soft sm" data-act="content-cover">Escolher capa</button><div class="muted small" id="cover-note" style="margin-top:6px">${v.cover_path ? 'Capa salva.' : 'Opcional.'}</div></div></div></details>`;
};
ext.contentButtons = (c) => (c ? `<button class="btn ghost" type="button" data-act="content-remind" data-id="${c.id}">Criar lembrete de publicação</button><button class="btn ghost" type="button" data-act="open-tiktok">Abrir o TikTok</button>` : '');
ext.contentRow = async (f, existing) => {
  if (S.schema2Missing || !f.m_views) return {};
  const out = { m_views: toInt(f.m_views.value), m_likes: toInt(f.m_likes.value), m_comments: toInt(f.m_comments.value), m_shares: toInt(f.m_shares.value), m_sales: toInt(f.m_sales.value) };
  if (window.__coverFile) {
    out.cover_path = await CS.uploadImage(window.__coverFile, 'cover');
    if (existing && existing.cover_path) await CS.removeFile(existing.cover_path);
    window.__coverFile = null;
  }
  return out;
};

/* ---------- ações ---------- */
const findEnt = (key, id) => (S.ents[key] || []).find((r) => r.id === id);
Object.assign(ext.actions, {
  'ent-new': (el) => entSheet(el.dataset.e, null),
  'ent-edit': (el) => { const r = findEnt(el.dataset.e, el.dataset.id); if (r) entSheet(el.dataset.e, r); },
  'ent-chip': (el) => { getUi(el.dataset.e).chip = Number(el.dataset.i); render(); },
  'ent-img': async (el) => {
    const f = await CS.pickImage(); if (!f) return;
    window.__entImg[el.dataset.k] = f;
    const n = document.getElementById('img-note-' + el.dataset.k); if (n) n.textContent = 'Foto escolhida: será salva ao tocar em Salvar.';
  },
  'ent-del': async (el) => {
    const key = el.dataset.e, r = findEnt(key, el.dataset.id); if (!r) return;
    const ok = await confirmBox('Excluir?', 'Esse registro será removido. Não dá para desfazer.');
    if (!ok) return;
    const res = await dbSave(() => sb.from(E[key].table).delete().eq('id', r.id), 'Excluído');
    if (res) { if (r.photo_path) await CS.removeFile(r.photo_path); S.ents[key] = S.ents[key].filter((x) => x.id !== r.id); render(); }
  },
  'hist-today': () => {
    const ta = document.querySelector('form[data-form=ent] textarea[name=history]'); if (!ta) return;
    const d = new Date(); ta.value = `${pad(d.getDate())}/${pad(d.getMonth() + 1)} — \n${ta.value}`; ta.focus(); ta.setSelectionRange(8, 8);
  },
  'msg-templates': (el) => { const r = findEnt('partnerships', el.dataset.id); if (r) msgSheet(r); },
  'copy-msg': (el) => copyText(window.__msgs[Number(el.dataset.i)]),
  'live-tpl': () => {
    const f = document.querySelector('form[data-form=ent]'); if (!f) return;
    const T = {
      welcome_phrases: 'Oi, seja bem-vinda! Já já eu mostro o primeiro produto, fica comigo.\nQuem acabou de chegar, me conta de onde você está assistindo.\nBem-vinda! A gente tá só começando, ainda dá tempo de ver tudo.',
      low_phrases: 'Se você chegou agora, fica mais um pouquinho que eu separei coisa boa hoje.\nMe conta nos comentários qual produto você quer ver primeiro.\nVou repetir a demonstração pra quem acabou de entrar.',
      interaction: 'Quem já usa esse produto? Conta pra mim aqui nos comentários.\nDigita 1 se você quer ver de perto e 2 se quer ver outro.\nQual dúvida você tem? Eu respondo ao vivo.',
      buy_ctas: 'Toca na sacolinha pra ver o preço e garantir o seu.\nO preço da live é só agora, depois volta ao normal.\nTem poucas unidades, se gostou, não deixa pra depois.'
    };
    Object.keys(T).forEach((k) => { if (f.elements[k] && !f.elements[k].value.trim()) f.elements[k].value = T[k]; });
    toast('Modelos inseridos. Edite do seu jeito.');
  },
  'hook-fav': async (el) => {
    const r = findEnt('hooks', el.dataset.id); if (!r) return;
    const res = await dbSave(() => sb.from('hooks').update({ is_favorite: !r.is_favorite }).eq('id', r.id).select().single());
    if (res) { Object.assign(r, res.data); render(); }
  },
  'hook-copy': (el) => { const r = findEnt('hooks', el.dataset.id); if (r) copyText(r.text); },
  'hook-tpl-save': async (el) => {
    const t = HOOK_TPL[Number(el.dataset.i)];
    const res = await dbSave(() => sb.from('hooks').insert(withUser({ text: t[1], category: t[0] })).select().single(), 'Salvo nos seus ganchos');
    if (res) { S.ents.hooks.unshift(res.data); render(); }
  },
  'comment-idea': async (el) => {
    const r = findEnt('comments', el.dataset.id); if (!r) return;
    const res = await dbSave(() => sb.from('ideas').insert(withUser({ title: 'Responder: ' + (r.body.length > 80 ? r.body.slice(0, 80) + '…' : r.body), description: r.body, category: 'Outros', content_type: 'Resposta a comentário', notes: r.author ? 'Comentário de ' + r.author : null, source: 'manual' })).select().single());
    if (!res) return;
    S.ideas.unshift(res.data);
    const up = await dbSave(() => sb.from('fan_comments').update({ status: 'Virou ideia' }).eq('id', r.id).select().single(), 'Ideia criada em Minhas Ideias');
    if (up) Object.assign(r, up.data);
    closeSheet(); render();
  },
  'content-cover': async () => {
    const f = await CS.pickImage(); if (!f) return;
    window.__coverFile = f; const n = document.getElementById('cover-note'); if (n) n.textContent = 'Capa escolhida: será salva ao tocar em Salvar.';
  },
  'content-remind': async (el) => {
    const c = CS.findContent(el.dataset.id); if (!c) return;
    if ((S.ents.reminders || []).some((r) => r.content_id === c.id)) { toast('Esse vídeo já tem lembrete.'); return; }
    const at = new Date(`${c.planned_date}T${c.planned_time ? String(c.planned_time).slice(0, 5) : '09:00'}:00`);
    const res = await dbSave(() => sb.from('reminders').insert(withUser({ title: 'Publicar: ' + c.title, remind_at: at.toISOString(), kind: 'Publicar', content_id: c.id })).select().single(), 'Lembrete criado');
    if (res) S.ents.reminders.unshift(res.data);
  },
  'open-tiktok': () => { window.open('https://www.tiktok.com/', '_blank'); },
  'rem-toggle': async (el) => {
    const r = findEnt('reminders', el.dataset.id); if (!r) return;
    const res = await dbSave(() => sb.from('reminders').update({ done: !r.done }).eq('id', r.id).select().single());
    if (res) { Object.assign(r, res.data); render(); }
  },
  'notif-ask': async () => {
    if (!('Notification' in window)) { toast('Este navegador não oferece notificações.', true); return; }
    const p = await Notification.requestPermission();
    toast(p === 'granted' ? 'Notificações ativadas' : 'Permissão não concedida'); render();
  },
  'fin-shift': (el) => { const [y, m] = S.finMonth.split('-').map(Number); const d = new Date(y, m - 1 + Number(el.dataset.n), 1); S.finMonth = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; render(); }
});
document.addEventListener('input', (ev) => {
  const t = ev.target;
  if (t.classList && t.classList.contains('ent-q')) {
    getUi(t.dataset.e).q = t.value; const pos = t.selectionStart; render();
    const n = document.querySelector(`.ent-q[data-e="${t.dataset.e}"]`); if (n) { n.focus(); n.setSelectionRange(pos, pos); }
  }
});
document.addEventListener('change', (ev) => {
  const t = ev.target;
  if (t.name === 'etype' && t.closest('form[data-e=finance]')) {
    const s = t.closest('form').elements.source; const list = t.value === 'Receita' ? FIN_REC : FIN_GAS;
    s.innerHTML = list.map((o) => `<option>${esc(o)}</option>`).join('');
  }
});

/* ---------- mensagens modelo, ganchos modelo ---------- */
function msgSheet(r) {
  const b = r.brand, p = r.product_received || 'o produto';
  window.__msgs = [
    `Oi, tudo bem? Aqui é a Gabriele, criadora de conteúdo no TikTok. Gosto muito da ${b} e acho que meu público combina com a marca. Posso te mandar meu media kit e algumas ideias de vídeo?`,
    `Oi! Obrigada pelo retorno. Segue minha proposta para a ${b}: ${r.videos_qty || '[nº de]'} vídeo(s) no TikTok${r.value != null ? ' pelo valor de ' + money(r.value) : ''}, com prazo até ${r.deadline ? dmyFull(r.deadline) : '[data]'}. Se fizer sentido, ajusto o formato com vocês.`,
    `Oi, tudo bem? Passando para saber se vocês conseguiram ver minha proposta. Fico à disposição para ajustar o que for preciso.`,
    `Oi! Recebi ${p}, muito obrigada. Vou gravar e te aviso assim que o vídeo estiver pronto para aprovação.`,
    `Oi! O vídeo para a ${b} já está pronto. Segue para sua aprovação. Se quiser mudar algo, me avisa que eu ajusto.`,
    `Oi! O vídeo já foi publicado, segue o link: [link]. Quando puder, me confirma o pagamento combinado?`
  ];
  const names = ['Primeiro contato', 'Proposta comercial', 'Lembrete gentil', 'Produto recebido', 'Enviar para aprovação', 'Conteúdo publicado e pagamento'];
  openSheet(`<div class="head"><h2>Mensagens modelo</h2><button class="icon-btn sm" data-act="close">${ICON.x}</button></div><p class="muted small">Edite antes de enviar. Toque em copiar e cole na conversa.</p>
    ${window.__msgs.map((m, i) => `<div class="item"><div class="row between"><b>${names[i]}</b><button class="icon-btn sm" data-act="copy-msg" data-i="${i}" aria-label="Copiar">${COPY}</button></div><p class="small" style="margin-top:8px">${esc(m)}</p></div>`).join('')}`);
}
const HOOK_TPL = [
  ['Demonstração de produto', 'Eu fui testar [produto] pra você e olha no que deu'],
  ['Curiosidade', 'Ninguém me avisou que [produto] fazia isso'],
  ['Problema e solução', 'Se você também [problema], para tudo e assiste esse vídeo'],
  ['Identificação', 'POV: você finalmente achou o [produto] que resolve [problema]'],
  ['TikTok Shop', 'Gente, eu não esperava isso de um produto de [valor]'],
  ['Storytelling', 'O erro que eu cometi por meses e ninguém me contou'],
  ['Polêmica leve', 'Teve gente falando que isso é exagero, mas olha só'],
  ['Pets', 'Minha rotina de manhã com a [nome do pet], sem filtro'],
  ['Veterinária', 'Estudar veterinária me ensinou uma coisa que todo tutor deveria saber'],
  ['Beleza', 'Fica comigo: maquiagem em 3 minutos pra quem tá sempre atrasada'],
  ['Lifestyle', 'Um dia comigo organizando [coisa] do zero'],
  ['Demonstração de produto', 'Fiz um teste honesto: [produto] vale a pena?']
];
function hookTemplates() {
  return `<details class="card" style="margin-top:16px"><summary style="font-weight:600;cursor:pointer">Modelos prontos para adaptar</summary>
    <p class="muted small" style="margin-top:8px">Modelos genéricos, não são tendências nem dados seus. Troque o que está entre [colchetes].</p>
    ${HOOK_TPL.map((t, i) => `<div class="row" style="margin-top:10px;align-items:flex-start"><div class="grow"><div>${esc(t[1])}</div><div class="muted small">${esc(t[0])}</div></div><button class="btn soft sm" data-act="hook-tpl-save" data-i="${i}">Salvar</button></div>`).join('')}</details>`;
}

/* ---------- visões personalizadas ---------- */
['products', 'partnerships', 'campaigns', 'lives', 'hooks', 'comments'].forEach((k) => { ext.views['m:' + k] = () => entList(k); });
ext.views['m:targets'] = () => entList('targets');

function viewFinance() {
  if (S.schema2Missing) return pageHead('Financeiro') + setupNotice();
  const [y, m] = S.finMonth.split('-').map(Number), all = S.ents.finance || [];
  const inMonth = (r) => r.entry_date && r.entry_date.slice(0, 7) === S.finMonth;
  const rows = all.filter(inMonth).sort((a, b) => b.entry_date.localeCompare(a.entry_date));
  const cash = (r) => r.source !== 'Permuta';
  const rec = sum(rows.filter((r) => r.etype === 'Receita' && r.status === 'Concluído' && cash(r)), (r) => r.amount);
  const pend = sum(rows.filter((r) => r.etype === 'Receita' && r.status === 'Pendente' && cash(r)), (r) => r.amount);
  const gas = sum(rows.filter((r) => r.etype === 'Gasto' && r.status === 'Concluído'), (r) => r.amount);
  const perm = sum(rows.filter((r) => r.source === 'Permuta'), (r) => r.amount);
  const bySrc = {}; rows.filter((r) => r.etype === 'Receita' && r.status === 'Concluído' && cash(r)).forEach((r) => { bySrc[r.source] = (bySrc[r.source] || 0) + Number(r.amount); });
  const maxS = Math.max(1, ...Object.values(bySrc));
  const months = []; for (let i = 5; i >= 0; i--) { const d = new Date(y, m - 1 - i, 1); months.push(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`); }
  const perMonth = months.map((k) => sum(all.filter((r) => r.entry_date && r.entry_date.slice(0, 7) === k && r.etype === 'Receita' && r.status === 'Concluído' && cash(r)), (r) => r.amount));
  const maxM = Math.max(1, ...perMonth);
  const partnerPending = (S.ents.partnerships || []).filter((p) => p.payment_status === 'Pendente' && p.value != null);
  const res = rec - gas;
  return `${pageHead('Financeiro', `<button class="icon-btn" data-act="ent-new" data-e="finance" aria-label="Novo lançamento">${ICON.plus}</button>`)}
    <div class="datenav"><button class="icon-btn" data-act="fin-shift" data-n="-1">${ICON.left}</button><div class="label"><b>${CS.MONTHS[m - 1]} ${y}</b></div><button class="icon-btn" data-act="fin-shift" data-n="1">${ICON.right}</button></div>
    <div class="card"><div class="stats" style="grid-template-columns:1fr 1fr">
      <div class="stat"><b style="font-size:18px">${money(rec)}</b><span>recebido</span></div><div class="stat"><b style="font-size:18px">${money(pend)}</b><span>a receber</span></div>
      <div class="stat"><b style="font-size:18px">${money(gas)}</b><span>gastos</span></div><div class="stat"><b style="font-size:18px;color:${res < 0 ? 'var(--danger)' : 'inherit'}">${money(res)}</b><span>resultado do mês</span></div></div>
      ${perm ? `<p class="muted small" style="margin-top:10px">Permutas (valor estimado): ${money(perm)}. Não entram no resultado em dinheiro.</p>` : ''}</div>
    ${Object.keys(bySrc).length ? `<div class="section-title"><h2>Ganhos por origem</h2></div><div class="card">${Object.entries(bySrc).map(([k, v]) => `<div class="barrow"><span>${esc(k)}</span><div class="bar"><i style="width:${Math.round(v / maxS * 100)}%"></i></div><b>${money(v)}</b></div>`).join('')}</div>` : ''}
    <div class="section-title"><h2>Últimos 6 meses</h2></div>
    <div class="card"><div class="cols">${months.map((k, i) => `<div class="col"><div class="colbar"><i style="height:${Math.round(perMonth[i] / maxM * 100)}%"></i></div><span>${CS.MONTHS[Number(k.slice(5)) - 1].slice(0, 3)}</span></div>`).join('')}</div><p class="muted small" style="margin-top:8px">Recebido por mês, valores lançados por você.</p></div>
    ${partnerPending.length ? `<div class="notice">Parcerias com pagamento pendente: ${partnerPending.map((p) => esc(p.brand) + ' (' + money(p.value) + ')').join(', ')}. Lance a receita quando combinar a data.</div>` : ''}
    <div class="section-title"><h2>Lançamentos</h2></div>
    ${rows.length ? rows.map((r) => `<div class="item" data-act="ent-edit" data-e="finance" data-id="${r.id}"><div class="row"><div class="grow"><div class="title">${esc(r.description || r.source)}</div><div class="meta">${esc(r.source)} · ${dmy(r.entry_date)}${r.due_date && r.status === 'Pendente' ? ' · previsto ' + dmy(r.due_date) : ''}</div></div><div style="text-align:right"><b style="color:${r.etype === 'Gasto' ? 'var(--danger)' : 'var(--ok)'}">${r.etype === 'Gasto' ? '−' : '+'}${money(r.amount)}</b>${r.status === 'Pendente' ? '<div>' + pill('pendente', 'warn') + '</div>' : ''}</div></div></div>`).join('') : '<div class="card empty"><div class="big">Nenhum lançamento neste mês</div><p class="small">Toque em + para registrar comissões, parcerias e gastos.</p></div>'}`;
}
ext.views['m:finance'] = viewFinance;

function viewReminders() {
  if (S.schema2Missing) return pageHead('Lembretes') + setupNotice();
  const now = Date.now(), all = (S.ents.reminders || []).slice().sort((a, b) => a.remind_at.localeCompare(b.remind_at));
  const open = all.filter((r) => !r.done), late = open.filter((r) => new Date(r.remind_at).getTime() < now), next = open.filter((r) => new Date(r.remind_at).getTime() >= now);
  const done = all.filter((r) => r.done).slice(-8).reverse();
  const fmt = (iso) => { const d = new Date(iso); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const line = (r, warn) => `<div class="item"><div class="row"><button class="icon-btn sm" data-act="rem-toggle" data-id="${r.id}" aria-label="Concluir" style="${r.done ? 'background:var(--blush)' : ''}">${r.done ? '✓' : ''}</button><div class="grow" data-act="ent-edit" data-e="reminders" data-id="${r.id}"><div class="title" style="${r.done ? 'text-decoration:line-through;color:var(--muted)' : ''}">${esc(r.title)}</div><div class="meta">${fmt(r.remind_at)} · ${esc(r.kind)}</div></div>${warn ? pill('atrasado', 'warn') : ''}</div></div>`;
  const perm = 'Notification' in window ? Notification.permission : 'unsupported';
  return `${pageHead('Lembretes', `<button class="icon-btn" data-act="ent-new" data-e="reminders" aria-label="Novo">${ICON.plus}</button>`)}
    <div class="notice">Os avisos aparecem enquanto o app estiver aberto. Notificações com o app fechado precisam de um serviço extra, que ainda não está ligado. Os lembretes ficam salvos e aparecem como atrasados quando você abrir.</div>
    ${perm === 'default' ? '<button class="btn soft block" style="margin-top:12px" data-act="notif-ask">Ativar notificações no iPhone</button>' : ''}
    ${perm === 'denied' ? '<p class="muted small" style="margin-top:10px">Notificações bloqueadas nos ajustes do iPhone.</p>' : ''}
    ${late.length ? `<div class="section-title"><h2>Atrasados</h2></div>${late.map((r) => line(r, true)).join('')}` : ''}
    <div class="section-title"><h2>Próximos</h2></div>${next.length ? next.map((r) => line(r)).join('') : '<div class="card empty"><p class="small">Nenhum lembrete futuro.</p></div>'}
    ${done.length ? `<div class="section-title"><h2>Concluídos</h2></div>${done.map((r) => line(r)).join('')}` : ''}`;
}
ext.views['m:reminders'] = viewReminders;

/* avisos enquanto o app está aberto */
const notified = new Set();
function checkDue() {
  if (!S.user || S.schema2Missing) return;
  const now = Date.now();
  (S.ents.reminders || []).forEach((r) => {
    const t = new Date(r.remind_at).getTime();
    if (!r.done && !notified.has(r.id) && t <= now && now - t < 6 * 3600e3) {
      notified.add(r.id); toast('⏰ ' + r.title);
      if ('Notification' in window && Notification.permission === 'granted') {
        const opts = { body: r.kind, icon: 'icon-192.png' };
        if (navigator.serviceWorker) navigator.serviceWorker.ready.then((reg) => reg.showNotification(r.title, opts)).catch(() => { try { new Notification(r.title, opts); } catch (_) {} });
        else { try { new Notification(r.title, opts); } catch (_) {} }
      }
    }
  });
}
setInterval(checkDue, 30000);

/* ---------- menu Mais ---------- */
const MICON = { 'm:products': 'bag', 'm:partnerships': 'gift', 'm:campaigns': 'mega', 'm:lives': 'live', 'm:finance': 'cherry', 'm:hooks': 'hook', 'm:comments': 'comment', 'm:targets': 'flower', 'm:times': 'clock', 'm:energy': 'cloud', 'm:reminders': 'bell', 'm:mediakit': 'polaroid', 'm:cover': 'frame', 'profile': 'cat' };
const MORE = [
  ['m:products', 'Produtos', 'TikTok Shop'], ['m:partnerships', 'Parcerias', 'Marcas e lojas'], ['m:campaigns', 'Campanhas', 'Temu e outras'], ['m:lives', 'Lives', 'Roteiro e resultados'],
  ['m:finance', 'Financeiro', 'Ganhos e gastos'], ['m:hooks', 'Banco de ganchos', 'Biblioteca'], ['m:comments', 'Comentários', 'Dúvidas dos seguidores'], ['m:targets', 'Metas', 'Progresso e radar'],
  ['m:times', 'Melhores horários', 'Pelos seus dados'], ['m:energy', 'Energia e rotina', 'Dia leve ou cheio'], ['m:reminders', 'Lembretes', 'Gravar, publicar…'], ['m:mediakit', 'Media kit', 'PDF para marcas'],
  ['m:cover', 'Cover Studio', 'Capas dos vídeos'], ['profile', 'Meu perfil', 'Dados e foto']
];
ext.views.more = () => `<h1>Mais</h1><p class="muted small" style="margin-top:4px">Todas as suas ferramentas.</p>
  <div class="tiles" style="margin-top:14px">${MORE.map(([v, l, d], n) => `<button class="tile t${n % 4}" data-act="nav" data-v="${v}"><i class="ti">${ICON[MICON[v]] || ICON.sparkle}</i><b>${esc(l)}</b><span>${esc(d)}</span></button>`).join('')}</div>
  <div class="section-title"><h2>Em breve</h2></div>
  <div class="card"><p class="small muted">Precisam de inteligência artificial e de um backend seguro para a chave: gerador de ganchos e roteiros, Minha Rotina Vira Conteúdo, Trend Radar, Video Doctor, reaproveitamento e análise de criadores. Chegam na próxima etapa.</p></div>`;

/* ---------- início: alertas e resumo ---------- */
ext.homeExtra = () => {
  if (S.schema2Missing) return `<div class="notice" style="margin-top:16px"><b>Novas ferramentas disponíveis.</b> Rode o arquivo <b>schema2.sql</b> no Supabase (SQL Editor → New query → Run) e atualize o app para ativar produtos, parcerias, financeiro e mais.</div>`;
  const today = todayStr(), alerts = [];
  const noVideo = (S.ents.products || []).filter((p) => p.status === 'Recebido' && videosOf(p.name).length === 0);
  if (noVideo.length) alerts.push(['m:products', `${noVideo.length} produto${noVideo.length > 1 ? 's' : ''} recebido${noVideo.length > 1 ? 's' : ''} sem vídeo`]);
  const lateRem = (S.ents.reminders || []).filter((r) => !r.done && new Date(r.remind_at).getTime() < Date.now());
  if (lateRem.length) alerts.push(['m:reminders', `${lateRem.length} lembrete${lateRem.length > 1 ? 's' : ''} para ver`]);
  const fix = (S.ents.campaigns || []).filter((c) => c.status === 'Necessita correção');
  if (fix.length) alerts.push(['m:campaigns', `${fix.length} campanha${fix.length > 1 ? 's' : ''} precisa${fix.length > 1 ? 'm' : ''} de correção`]);
  const dl = (S.ents.partnerships || []).filter((p) => p.deadline && !PARTNER_DONE.includes(p.status) && p.deadline <= addDays(today, 3));
  if (dl.length) alerts.push(['m:partnerships', `${dl.length} parceria${dl.length > 1 ? 's' : ''} com prazo em até 3 dias`]);
  const pay = (S.ents.finance || []).filter((f) => f.etype === 'Receita' && f.status === 'Pendente' && f.due_date && f.due_date <= today);
  if (pay.length) alerts.push(['m:finance', `${pay.length} pagamento${pay.length > 1 ? 's' : ''} para conferir`]);
  const lv = (S.ents.lives || []).filter((l) => l.status === 'Agendada' && l.live_date === today);
  if (lv.length) alerts.push(['m:lives', `Live hoje: ${lv[0].title}`]);
  const month = today.slice(0, 7), pubs = S.contents.filter((c) => c.published_at && c.planned_date.slice(0, 7) === month);
  const withRes = pubs.filter((c) => c.m_views != null);
  const log = S.followerLog || [], first = log.find((x) => x.log_date.slice(0, 7) === month), last = log[log.length - 1];
  const recM = sum((S.ents.finance || []).filter((r) => r.entry_date.slice(0, 7) === month && r.etype === 'Receita' && r.status === 'Concluído' && r.source !== 'Permuta'), (r) => r.amount);
  const livesM = (S.ents.lives || []).filter((l) => l.status === 'Realizada' && l.live_date.slice(0, 7) === month).length;
  const mu = (f) => sum(withRes, f).toLocaleString('pt-BR');
  return `${alerts.length ? `<div class="section-title"><h2>Atenção</h2></div>${alerts.map(([v, t]) => `<div class="item" data-act="nav" data-v="${v}"><div class="row"><div class="grow">${esc(t)}</div>${ICON.right.replace('<svg', '<svg width="18" height="18"')}</div></div>`).join('')}` : ''}
    <div class="section-title"><h2>Este mês</h2><span class="tag-manual">dados informados por você</span></div>
    <div class="card"><div class="stats" style="grid-template-columns:repeat(3,1fr)">
      <div class="stat"><b>${pubs.length}</b><span>publicados</span></div><div class="stat"><b>${livesM}</b><span>lives</span></div><div class="stat"><b style="font-size:16px">${money(recM)}</b><span>recebido</span></div></div>
      ${withRes.length ? `<hr style="border:0;border-top:1px solid var(--line);margin:14px 0"><div class="stats" style="grid-template-columns:repeat(4,1fr)"><div class="stat"><b style="font-size:16px">${mu((c) => c.m_views)}</b><span>views</span></div><div class="stat"><b style="font-size:16px">${mu((c) => c.m_likes)}</b><span>curtidas</span></div><div class="stat"><b style="font-size:16px">${mu((c) => c.m_comments)}</b><span>coment.</span></div><div class="stat"><b style="font-size:16px">${mu((c) => c.m_shares)}</b><span>compart.</span></div></div><p class="muted small" style="margin-top:8px">Somando ${withRes.length} vídeo${withRes.length > 1 ? 's' : ''} com resultados preenchidos.</p>` : '<p class="muted small" style="margin-top:12px">Preencha os resultados de um vídeo publicado (Planner → abrir o vídeo → Resultados e capa) para ver views e curtidas aqui.</p>'}
      ${log.length >= 2 && first && first !== last ? `<p class="small" style="margin-top:12px">Seguidores no mês: ${last.followers - first.followers >= 0 ? '+' : ''}${(last.followers - first.followers).toLocaleString('pt-BR')} (de ${first.followers.toLocaleString('pt-BR')} para ${last.followers.toLocaleString('pt-BR')})</p>` : '<p class="muted small" style="margin-top:12px">Atualize os seguidores no Perfil de vez em quando para acompanhar o crescimento.</p>'}</div>`;
};
})();
