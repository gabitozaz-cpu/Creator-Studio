/* Creator Studio · extras: melhores horários, energia, media kit, radar de metas, organizar produção */
(() => {
'use strict';
const CS = window.CS, ext = CS.ext;
const { S, sb, esc, pad, todayStr, addDays, parseYmd, ICON, toast, openSheet, closeSheet, withUser, dbSave, nullIfEmpty, render, WD, WDS } = CS;
const money = CS.money, pageHead = CS.pageHead;
const sum = (a, f) => a.reduce((x, y) => x + (Number(f(y)) || 0), 0);
const dmyFull = (s) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '');
const notice = () => `<div class="card" style="margin-top:16px"><h3>Falta um passo ✨</h3><p class="muted" style="margin-top:6px">Rode o arquivo <b>schema2.sql</b> no Supabase e atualize o app.</p></div>`;

/* ---------- Melhores horários (somente dados informados por você) ---------- */
const SLOTS = [['Manhã (6h–11h)', 6, 11], ['Meio-dia (11h–14h)', 11, 14], ['Tarde (14h–18h)', 14, 18], ['Noite (18h–22h)', 18, 22], ['Madrugada (22h–6h)', 22, 30]];
const slotOf = (t) => { let h = Number(String(t).slice(0, 2)); if (h < 6) h += 24; return SLOTS.find((s) => h >= s[1] && h < s[2]) || SLOTS[4]; };
const conf = (n) => (n >= 15 ? 'alta' : n >= 5 ? 'média' : 'baixa');
function viewTimes() {
  if (S.schema2Missing) return pageHead('Melhores horários') + notice();
  const data = S.contents.filter((c) => c.published_at && c.planned_time && c.m_views != null);
  const groups = {};
  data.forEach((c) => {
    const wd = parseYmd(c.planned_date).getDay(), sl = slotOf(c.planned_time);
    const k = wd + '|' + sl[0];
    (groups[k] = groups[k] || { wd, slot: sl[0], v: [] }).v.push(c.m_views);
  });
  const rows = Object.values(groups).filter((g) => g.v.length >= 3).map((g) => ({ ...g, n: g.v.length, avg: Math.round(sum(g.v, (x) => x) / g.v.length) })).sort((a, b) => b.avg - a.avg);
  return `${pageHead('Melhores horários')}
    <div class="notice">Calculado só com os seus vídeos publicados que têm horário e views preenchidos por você. Não usa dados do TikTok nem de outras criadoras.</div>
    <p class="muted small" style="margin-top:10px">Vídeos com dados: <b>${data.length}</b>. Só mostro um horário quando há pelo menos 3 vídeos nele.</p>
    ${rows.length ? `<div style="margin-top:12px">${rows.slice(0, 8).map((g, i) => `<div class="item"><div class="row"><span class="num">${i + 1}</span><div class="grow"><div class="title">${WD[g.wd]}, ${esc(g.slot)}</div><div class="meta">média de ${g.avg.toLocaleString('pt-BR')} views · ${g.n} vídeos</div></div><span class="pill ${g.n >= 5 ? 'shop' : 'warn'}">confiança ${conf(g.n)}</span></div></div>`).join('')}</div>
      <p class="muted small" style="margin-top:10px">Confiança baixa: menos de 5 vídeos. Média: 5 a 14. Alta: 15 ou mais. Com poucos vídeos, o resultado pode ser coincidência.</p>`
      : `<div class="card empty" style="margin-top:14px"><div class="big">Ainda sem dados suficientes</div><p class="small">Ao planejar um vídeo, preencha o horário. Depois de publicar, preencha as views em “Resultados e capa”. Com 3 vídeos no mesmo dia e faixa de horário, o ranking aparece aqui.</p></div>`}`;
}
ext.views['m:times'] = viewTimes;

/* ---------- Energia e rotina ---------- */
const ENERGY = { baixa: 'Dia leve', media: 'Dia normal', alta: 'Dia de alta energia' };
S.energy = S.energy || 'media';
const defaultBlocks = () => [{ name: 'Gravação', start: '10:00', end: '12:00' }, { name: 'Edição', start: '14:00', end: '16:00' }];
const blocks = () => (S.goals && Array.isArray(S.goals.blocks) && S.goals.blocks.length ? S.goals.blocks : defaultBlocks());
function energyTasks() {
  const today = todayStr(), d = CS.dayProgress(today);
  const toRecord = S.contents.filter((c) => !c.recorded_at && c.planned_date <= today);
  const toEdit = S.contents.filter((c) => c.recorded_at && !c.edited_at);
  const toPub = S.contents.filter((c) => c.edited_at && !c.published_at);
  const remsLate = (S.ents.reminders || []).filter((r) => !r.done && new Date(r.remind_at).getTime() < Date.now());
  const comm = (S.ents.comments || []).filter((c) => c.status === 'Novo');
  const prods = (S.ents.products || []).filter((p) => p.status === 'Recebido' && !CS.videosOf(p.name).length);
  const out = { baixa: [], media: [], alta: [] };
  toPub.slice(0, 5).forEach((c) => out.baixa.push(`Publicar: ${c.title}`));
  remsLate.slice(0, 3).forEach((r) => out.baixa.push(`Lembrete: ${r.title}`));
  comm.slice(0, 3).forEach((c) => out.baixa.push(`Responder comentário: ${c.body.slice(0, 50)}`));
  out.baixa.push('Atualizar os números de um vídeo publicado');
  toEdit.slice(0, 5).forEach((c) => out.media.push(`Editar: ${c.title}`));
  toRecord.filter((c) => c.kind !== 'shop').slice(0, 3).forEach((c) => out.media.push(`Gravar (simples): ${c.title}`));
  out.media.push('Planejar a semana no Planner');
  toRecord.slice(0, 6).forEach((c) => out.alta.push(`Gravar: ${c.title}`));
  prods.slice(0, 3).forEach((p) => out.alta.push(`Gravar o primeiro vídeo de ${p.name}`));
  const lv = (S.ents.lives || []).filter((l) => l.status === 'Agendada' && l.live_date <= addDays(today, 2));
  lv.forEach((l) => out.alta.push(`Preparar a live: ${l.title}`));
  if (!out.alta.length) out.alta.push('Nenhum vídeo para gravar. Que tal criar ideias novas?');
  return { out, d };
}
function viewEnergy() {
  const { out } = energyTasks(), cur = S.energy, bl = blocks();
  return `${pageHead('Energia e rotina')}
    <p class="muted small" style="margin-top:6px">Escolha como você está hoje. A lista vem das suas próprias tarefas pendentes.</p>
    <div class="seg" style="margin-top:12px">${Object.entries(ENERGY).map(([k, l]) => `<button class="${cur === k ? 'on' : ''}" data-act="energy-set" data-k="${k}">${l}</button>`).join('')}</div>
    <div class="card" style="margin-top:14px"><h3>${ENERGY[cur]}</h3><ul class="plain">${out[cur].map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>
    <div class="section-title"><h2>Meus blocos de gravação</h2></div>
    <div class="card"><p class="muted small">Seus horários fixos de trabalho. Edite do seu jeito.</p>
      <form data-form="blocks">${bl.map((b, i) => `<div class="row" style="margin-top:10px;gap:6px"><input class="input" name="bn${i}" value="${esc(b.name)}" style="flex:2"><input class="input" type="time" name="bs${i}" value="${esc(b.start)}" style="flex:1.2"><input class="input" type="time" name="be${i}" value="${esc(b.end)}" style="flex:1.2"></div>`).join('')}
      <input type="hidden" name="count" value="${bl.length}">
      <div class="row" style="margin-top:14px"><button class="btn sm" type="submit">Salvar blocos</button><button class="btn soft sm" type="button" data-act="block-add">+ bloco</button>${bl.length > 1 ? '<button class="btn ghost sm" type="button" data-act="block-del">− último</button>' : ''}</div></form></div>`;
}
ext.views['m:energy'] = viewEnergy;
ext.actions['energy-set'] = (el) => { S.energy = el.dataset.k; render(); };
async function saveBlocks(list) {
  const r = await dbSave(() => sb.from('goals').update({ blocks: list }).eq('user_id', S.user.id).select().single(), 'Blocos salvos');
  if (r) { S.goals = { ...S.goals, ...r.data }; }
  render();
}
ext.forms.blocks = async (form) => {
  const f = form.elements, n = Number(f.count.value), list = [];
  for (let i = 0; i < n; i++) if (f['bn' + i].value.trim()) list.push({ name: f['bn' + i].value.trim(), start: f['bs' + i].value, end: f['be' + i].value });
  await saveBlocks(list);
};
ext.actions['block-add'] = () => saveBlocks([...blocks(), { name: 'Novo bloco', start: '09:00', end: '10:00' }]);
ext.actions['block-del'] = () => saveBlocks(blocks().slice(0, -1));

/* ---------- Media kit ---------- */
const MK = [['mk_bio', 'Sobre mim', 'textarea'], ['mk_avg_views', 'Média de views por vídeo (informe você)', 'text'], ['mk_engagement', 'Engajamento (informe você)', 'text'], ['mk_brands', 'Marcas com quem já trabalhei', 'textarea'], ['mk_works', 'Trabalhos anteriores', 'textarea'], ['mk_formats', 'Formatos que ofereço', 'textarea'], ['mk_prices', 'Valores (opcional)', 'textarea'], ['mk_contact', 'Contato', 'text']];
function viewMediaKit() {
  if (S.schema2Missing) return pageHead('Media kit') + notice();
  const p = S.profile || {};
  return `${pageHead('Media kit', '<button class="btn sm" data-act="mk-pdf">Gerar PDF</button>')}
    <div class="notice">Todos os números aqui são os que você informar. Nada é buscado automaticamente. Em “Gerar PDF”, escolha “Salvar em Arquivos” ou compartilhe.</div>
    <form data-form="mediakit">${MK.map(([k, l, t]) => `<label class="field">${esc(l)}${t === 'textarea' ? `<textarea class="input" name="${k}">${esc(p[k] || '')}</textarea>` : `<input class="input" name="${k}" value="${esc(p[k] || '')}">`}</label>`).join('')}
    <button class="btn block" style="margin-top:16px" type="submit">Salvar media kit</button></form>`;
}
ext.views['m:mediakit'] = viewMediaKit;
ext.forms.mediakit = async (form) => {
  const row = {}; MK.forEach(([k]) => { row[k] = nullIfEmpty(form.elements[k].value); });
  const r = await dbSave(() => sb.from('profiles').update(row).eq('user_id', S.user.id).select().single(), 'Media kit salvo');
  if (r) { S.profile = { ...S.profile, ...r.data }; render(); }
};
ext.actions['mk-pdf'] = () => {
  const p = S.profile || {}, line = (l, v) => (v ? `<h3>${esc(l)}</h3><p>${esc(v).replace(/\n/g, '<br>')}</p>` : '');
  let a = document.getElementById('print-area'); if (!a) { a = document.createElement('div'); a.id = 'print-area'; document.body.appendChild(a); }
  const links = p.links || {};
  a.innerHTML = `<h1>${esc(p.name || 'Criadora')}</h1><p class="sub">Criadora de conteúdo${(p.niches || []).length ? ' · ' + esc(p.niches.join(', ')) : ''}</p>
    ${p.followers != null ? `<p><b>${Number(p.followers).toLocaleString('pt-BR')}</b> seguidores (informado por mim)</p>` : ''}
    ${line('Sobre mim', p.mk_bio || p.bio)}${line('Média de views', p.mk_avg_views)}${line('Engajamento', p.mk_engagement)}${line('Marcas', p.mk_brands)}${line('Trabalhos anteriores', p.mk_works)}${line('Formatos', p.mk_formats)}${line('Valores', p.mk_prices)}${line('Contato', p.mk_contact)}
    ${Object.values(links).filter(Boolean).length ? `<h3>Links</h3><p>${Object.entries(links).filter(([, v]) => v).map(([k, v]) => esc(k) + ': ' + esc(v)).join('<br>')}</p>` : ''}`;
  setTimeout(() => window.print(), 50);
};

/* ---------- Metas: histórico de 30 dias e radar (regras sobre dados reais) ---------- */
ext.entityAfter = null;
CS.E.targets.after = () => {
  const today = todayStr(), days = [];
  for (let i = 29; i >= 0; i--) days.push(addDays(today, -i));
  let ok = 0, part = 0, none = 0, total = 0;
  days.forEach((d) => {
    const g = CS.goalFor(d); if (!g.active) return;
    const pub = S.contents.filter((c) => c.planned_date === d && c.published_at).length;
    total += pub; if (pub >= g.total) ok++; else if (pub > 0) part++; else none++;
  });
  const wk = S.contents.filter((c) => c.published_at && c.planned_date > addDays(today, -7) && c.planned_date <= today).length;
  const radar = [];
  const noV = (S.ents.products || []).filter((p) => p.status === 'Recebido' && !CS.videosOf(p.name).length);
  if (noV.length) radar.push(`Você tem ${noV.length} produto(s) recebido(s) sem vídeo: ${noV.slice(0, 3).map((p) => p.name).join(', ')}.`);
  const unanswered = (S.ents.comments || []).filter((c) => c.status === 'Novo' && (c.kind === 'Pergunta' || c.kind === 'Pedido de vídeo'));
  if (unanswered.length) radar.push(`${unanswered.length} comentário(s) com pergunta ou pedido de vídeo esperando você.`);
  const pend = (S.ents.partnerships || []).filter((p) => p.payment_status === 'Pendente');
  if (pend.length) radar.push(`${pend.length} parceria(s) com pagamento pendente.`);
  const stale = (S.ents.partnerships || []).filter((p) => ['Contato realizado', 'Aguardando resposta'].includes(p.status));
  if (stale.length) radar.push(`${stale.length} marca(s) aguardando resposta. Que tal um lembrete gentil?`);
  const best = {};
  S.contents.filter((c) => c.published_at && c.m_views != null && c.category).forEach((c) => { (best[c.category] = best[c.category] || []).push(c.m_views); });
  const top = Object.entries(best).filter(([, v]) => v.length >= 3).map(([k, v]) => [k, Math.round(sum(v, (x) => x) / v.length), v.length]).sort((a, b) => b[1] - a[1])[0];
  if (top) radar.push(`Seus vídeos de “${top[0]}” têm a maior média de views (${top[1].toLocaleString('pt-BR')}, em ${top[2]} vídeos).`);
  return `<div class="section-title"><h2>Últimos 30 dias</h2></div><div class="card"><div class="stats" style="grid-template-columns:repeat(3,1fr)"><div class="stat"><b>${ok}</b><span>metas cumpridas</span></div><div class="stat"><b>${part}</b><span>parciais</span></div><div class="stat"><b>${none}</b><span>sem publicação</span></div></div>
    <p class="small" style="margin-top:12px">${total} vídeos publicados · média de ${(total / 30).toFixed(1).replace('.', ',')} por dia · ${wk} nos últimos 7 dias</p><p class="muted small" style="margin-top:6px">Contado com a meta diária atual.</p></div>
    <div class="section-title"><h2>Radar de oportunidades</h2></div><div class="card"><p class="muted small">Sugestões a partir dos seus próprios dados. Não são tendências do TikTok.</p>${radar.length ? `<ul class="plain">${radar.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>` : '<p class="small" style="margin-top:8px">Nada em destaque agora.</p>'}</div>`;
};

/* ---------- Organizar minha produção ---------- */
const FORMATS = { shop: ['Demonstração', 'Review sincero', 'Problema e solução', 'Unboxing', 'Comparação', 'Benefícios', 'Storytelling', 'Humor', 'Uso real do produto'], organico: ['Vlog da rotina', 'Humor', 'Pets', 'Veterinária', 'Beleza', 'Papo com seguidores'], outra: ['Conteúdo da campanha'] };
function buildPlan(d) {
  const g = CS.goalFor(d), list = CS.dayContents(d);
  const have = { organico: 0, shop: 0, outra: 0 }; list.forEach((c) => { have[c.kind] = (have[c.kind] || 0) + 1; });
  const need = { organico: Math.max(0, g.organic - have.organico), shop: Math.max(0, g.shop - have.shop), outra: Math.max(0, g.other - have.outra) };
  const usedIdeas = new Set(S.contents.map((c) => c.idea_id).filter(Boolean));
  const recent = new Set(S.contents.filter((c) => c.planned_date >= addDays(d, -3) && c.planned_date <= d && c.product_name).map((c) => c.product_name.toLowerCase()));
  const existingKeys = new Set(list.map((c) => (c.title + '|' + (c.product_name || '')).toLowerCase()));
  const ideas = S.ideas.filter((i) => !usedIdeas.has(i.id));
  const prods = (S.ents.products || []).filter((p) => p.status !== 'Pausado').map((p) => ({ p, n: CS.videosOf(p.name).length })).sort((a, b) => a.n - b.n).map((x) => x.p);
  const plan = []; let fi = 0, pi = 0;
  const times = ['10:00', '12:00', '15:00', '18:00', '20:00', '21:30'];
  const nextTime = () => times[plan.length % times.length];
  ['shop', 'organico', 'outra'].forEach((kind) => {
    for (let i = 0; i < need[kind]; i++) {
      const fmts = FORMATS[kind], fmt = fmts[fi++ % fmts.length];
      let idea = null;
      if (kind !== 'outra') { const ix = ideas.findIndex((x) => (kind === 'shop') === (x.category === 'TikTok Shop' || !!x.product_name)); if (ix >= 0) idea = ideas.splice(ix, 1)[0]; }
      let title, product = null, idea_id = null;
      if (idea) { title = idea.title; product = idea.product_name; idea_id = idea.id; }
      else if (kind === 'shop' && prods.length) {
        let tries = 0, p; do { p = prods[pi++ % prods.length]; tries++; } while (recent.has(p.name.toLowerCase()) && tries < prods.length);
        product = p.name; title = `${fmt}: ${p.name}`; recent.add(p.name.toLowerCase());
      } else title = kind === 'shop' ? `${fmt} (escolha o produto)` : kind === 'outra' ? 'Conteúdo da campanha' : fmt;
      const key = (title + '|' + (product || '')).toLowerCase();
      if (existingKeys.has(key)) continue; existingKeys.add(key);
      plan.push({ kind, title, product_name: product, idea_id, time: nextTime(), fmt });
    }
  });
  return plan;
}
const KL = { organico: 'Orgânico', shop: 'TikTok Shop', outra: 'Campanha' };
function planHtml(d) {
  const plan = window.__plan;
  return `<div class="head"><h2>Organizar produção</h2><button class="icon-btn sm" data-act="close">${ICON.x}</button></div>
    <p class="muted small">${CS.longDate(d)} · sugestão com base na sua meta, ideias e produtos. Nada é adicionado até você confirmar. Gancho e roteiro ficam em branco por enquanto.</p>
    ${plan.length ? plan.map((x, i) => `<div class="item"><div class="row"><span class="pill ${x.kind}">${KL[x.kind]}</span><input class="input plan-t" data-i="${i}" value="${esc(x.title)}" style="flex:1"><button class="icon-btn sm" data-act="plan-rm" data-i="${i}" data-d="${d}" aria-label="Remover">${ICON.x}</button></div><div class="meta">${esc(x.time)}${x.product_name ? ' · ' + esc(x.product_name) : ''}${x.idea_id ? ' · de Minhas Ideias' : ''}</div></div>`).join('') : '<div class="card empty"><div class="big">Nada a organizar</div><p class="small">A meta do dia já está completa no planner.</p></div>'}
    <div class="actions">${plan.length ? `<button class="btn" data-act="plan-ok" data-d="${d}">Adicionar ${plan.length} ao planner</button>` : ''}<button class="btn ghost" data-act="close">Cancelar</button></div>`;
}
ext.actions.organize = (el) => { const d = el.dataset.d; window.__plan = buildPlan(d); openSheet(planHtml(d)); };
ext.actions['plan-rm'] = (el) => { window.__plan.splice(Number(el.dataset.i), 1); openSheet(planHtml(el.dataset.d)); };
document.addEventListener('input', (ev) => { const t = ev.target; if (t.classList && t.classList.contains('plan-t') && window.__plan) window.__plan[Number(t.dataset.i)].title = t.value; });
ext.actions['plan-ok'] = async (el) => {
  const d = el.dataset.d, plan = (window.__plan || []).filter((x) => x.title.trim());
  if (!plan.length) return;
  const base = CS.dayContents(d).length;
  const rows = plan.map((x, i) => withUser({ title: x.title.trim(), kind: x.kind, product_name: x.product_name, idea_id: x.idea_id, planned_date: d, planned_time: x.time, position: base + i, participants: [] }));
  const r = await dbSave(() => sb.from('contents').insert(rows).select(), `${rows.length} vídeo(s) adicionados`);
  if (!r) return;
  S.contents.push(...r.data); window.__plan = []; closeSheet(); render();
};
})();
