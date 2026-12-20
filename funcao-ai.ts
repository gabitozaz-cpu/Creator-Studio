// Creator Studio · função de IA (roda no servidor do Supabase; a chave do Gemini fica só aqui).
// Segredos (Edge Functions → Secrets): GEMINI_API_KEY (obrigatório), GEMINI_MODEL (opcional), AI_DAILY_LIMIT (opcional)
// @ts-nocheck

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const env = (k) => (typeof Deno !== 'undefined' ? Deno.env.get(k) : process.env[k]);
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const fail = (status, code, message) => json({ error: code, message }, status);

/* ---------- Provedor de IA (troque aqui para usar outro no futuro) ---------- */
const providers = {
  async gemini({ system, parts, grounded, temperature }) {
    const key = env('GEMINI_API_KEY');
    if (!key) throw { status: 503, code: 'not_configured', message: 'A chave do Gemini ainda não foi configurada no servidor.' };
    const model = env('GEMINI_MODEL') || 'gemini-2.5-flash';
    const body = {
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts }],
      generationConfig: { temperature: temperature ?? 0.95, maxOutputTokens: 8192 }
    };
    if (grounded) body.tools = [{ google_search: {} }];
    else body.generationConfig.responseMimeType = 'application/json';
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body)
    });
    if (!r.ok) {
      if (r.status === 429) throw { status: 429, code: 'quota', message: 'O limite gratuito do Gemini foi atingido agora. Tente de novo em alguns minutos ou amanhã.' };
      if (r.status === 400 || r.status === 403) throw { status: 502, code: 'provider_key', message: 'O Gemini recusou o pedido. Confira se a chave está correta e ativa.' };
      throw { status: 502, code: 'provider', message: 'O Gemini não respondeu agora. Tente novamente em instantes.' };
    }
    const data = await r.json();
    const cand = data.candidates && data.candidates[0];
    if (!cand) throw { status: 502, code: 'blocked', message: 'O Gemini não devolveu resposta (conteúdo bloqueado ou vazio). Reescreva o pedido.' };
    const text = (cand.content && cand.content.parts ? cand.content.parts : []).map((p) => p.text || '').join('');
    const chunks = (cand.groundingMetadata && cand.groundingMetadata.groundingChunks) || [];
    const sources = chunks.map((c) => c.web).filter((w) => w && w.uri).map((w) => ({ url: w.uri, title: w.title || '' }));
    return { text, sources, model };
  }
};

/* ---------- Instruções ---------- */
const BASE = `Você é a assistente de criação de conteúdo da Gabriele, criadora brasileira (TikTok e TikTok Shop; também faz lives, campanhas Temu e estuda veterinária).
Escreva em português do Brasil falado: natural, espontâneo, frases curtas, como uma amiga contando. Nada de cara de IA ou de anúncio: evite "descubra", "você não vai acreditar", "revolucionário", excesso de emojis e frases genéricas.
Nunca invente características, preços, resultados, depoimentos, números, métricas ou promessas (principalmente de saúde, beleza e ganhos). Quando faltar informação, deixe um [campo entre colchetes] para ela completar.
Equilibre conteúdo comercial com pessoal, educativo, engraçado e de relacionamento. Responda SOMENTE com JSON válido, sem texto fora do JSON.`;

const TASKS = {
  script: {
    build: (i) => ({
      prompt: `Crie material para UM vídeo.\nProduto/tema: ${i.product || '—'}\nCaracterísticas: ${i.features || '—'}\nPúblico: ${i.audience || '—'}\nProblema que resolve: ${i.problem || '—'}\nBenefícios: ${i.benefits || '—'}\nDuração: ${i.duration || '30 segundos'}\nObjetivo: ${i.goal || '—'}\nEstilo: ${i.style || 'Curiosidade'}\nTom: ${i.tone || 'natural e leve'}\nObservações: ${i.notes || '—'}\n${i.context || ''}\n\nFormato JSON: {"hooks":[{"text":"gancho de até 3 segundos, falado","why":"por que prende"}] (6 opções variadas),"script":{"title":"","scenes":[{"time":"0-3s","scene":"o que aparece","speech":"fala","onscreen":"texto na tela"}]},"captions":["2 legendas"],"ctas":["3 CTAs naturais"],"hashtags":["8 hashtags"],"edit_tips":["4 ideias de edição"]}`
    })
  },
  routine: {
    build: (i) => ({
      prompt: `Ela escreveu o que vai fazer hoje:\n"""${i.text}"""\nProdutos cadastrados dela (use só se encaixar naturalmente): ${(i.products || []).join(', ') || 'nenhum'}.\nParticipantes possíveis: ${(i.cast || []).join(', ') || 'nenhum'}.\n${i.context || ''}\nTransforme a rotina em ideias de vídeo, uma para cada abordagem: ${(i.approaches && i.approaches.length ? i.approaches : ['Vlog', 'Humor', 'Storytelling', 'Educativo', 'Comercial', 'Bastidores', 'Identificação']).join(', ')}.\nFormato JSON: {"ideas":[{"approach":"","title":"","hook":"","scenes":["cenas que ela pode gravar"],"caption":"","cta":"","products":[],"participants":[],"series":"ideia de série ou null"}]}`
    })
  },
  ideas: {
    build: (i) => ({
      prompt: `Gere ${Math.min(Number(i.count) || 8, 12)} ideias de vídeo.\nTipo: ${i.kind || 'variado'}\nFoco: ${i.focus || 'variado'}\nNichos dela: ${(i.niches || []).join(', ') || '—'}\nJá existem (não repita): ${(i.existing || []).slice(0, 25).join(' | ') || 'nenhuma'}.\n${i.context || ''}\nCategorias permitidas: TikTok Shop, Lifestyle, Beleza, Moda, Pets, Veterinária, Humor, Vlog, Storytelling, Parcerias, Tendências, Outros.\nFormato JSON: {"ideas":[{"title":"","description":"1-2 frases","category":"uma das permitidas","content_type":"formato","hook":""}]}`
    })
  },
  reuse: {
    build: (i) => ({
      prompt: `Conteúdo original:\nTítulo: ${i.title}\nGancho: ${i.hook || '—'}\nRoteiro/descrição: ${i.script || '—'}\nLegenda: ${i.caption || '—'}\nProduto: ${i.product || '—'}\nResultados informados por ela: ${i.results || 'não informados'}\n\nPreserve a ideia original e crie versões diferentes. Tipos: Novo gancho, Parte 2, Versão mais curta, Versão engraçada, Versão comercial, Versão educativa, Story, Vlog, Resposta a comentário.\nFormato JSON: {"versions":[{"type":"","title":"","hook":"","outline":"roteiro resumido em tópicos","caption":""}]}`
    })
  },
  cover_titles: {
    build: (i) => ({
      prompt: `Sugira 8 títulos curtos para a capa de um vídeo (máximo 5 palavras cada, que dê vontade de abrir).\nTema: ${i.topic}\nProduto: ${i.product || '—'}\nEstilo da capa: ${i.template || '—'}\nFormato JSON: {"titles":[{"title":"","subtitle":"opcional, até 6 palavras"}]}`
    })
  },
  comment_reply: {
    build: (i) => ({
      prompt: `Comentário de um seguidor (${i.kind || 'comentário'}): """${i.comment}"""\nCrie 3 respostas curtas em tons diferentes (carinhosa, divertida, direta) e uma ideia de vídeo em resposta.\nFormato JSON: {"replies":[{"tone":"","text":""}],"video_idea":{"title":"","hook":"","script":"roteiro curto"}}`
    })
  },
  fill: {
    build: (i) => ({
      prompt: `Vídeo planejado: "${i.title}". Tipo: ${i.kind || '—'}. Produto: ${i.product || '—'}. Descrição: ${i.description || '—'}.\n${i.context || ''}\nCrie gancho (até 3s), roteiro curto com cenas, legenda e CTA.\nFormato JSON: {"hook":"","script":"cena a cena, em linhas","caption":"","cta":""}`
    })
  },
  trends: {
    grounded: true,
    build: (i) => ({
      prompt: `Use a busca na web para encontrar tendências REAIS e recentes do TikTok no Brasil. Foco: ${i.focus || 'geral'}. Nicho: ${i.niche || 'todos'}.\nRegras: só inclua uma tendência se encontrou menção em fonte da busca. Não invente áudios, links, criadores ou números. Se a fonte não traz números, deixe evidence vazio. Se não achou nada confiável, devolva trends vazio e explique em note.\nstatus: "Encontrado" (fonte real descreve a tendência), "Em observação" (sinal fraco) ou "Inspiração" (ideia criativa sua, NÃO é tendência comprovada).\nstage (só se houver evidência suficiente, senão null): Emergente, Em crescimento, Consolidada ou Possivelmente saturada.\nFormato JSON: {"note":"limitações","trends":[{"name":"","description":"","niche":"","audio":null,"origin":null,"observed":"data se a fonte informar","evidence":"o que a fonte diz sobre popularidade","why":"","adaptation":"como a Gabriele adapta","status":"","stage":null,"source_urls":["URLs exatas vindas da busca"]}]}\nResponda apenas o JSON.`
    })
  },
  creator: {
    grounded: true,
    build: (i) => ({
      prompt: `Analise o criador público: ${i.handle || ''} ${i.link || ''}.\nNotas coladas pela Gabriele (observações dela sobre os vídeos): """${i.notes || 'nenhuma'}"""\nUse a busca na web só para dados públicos. Não invente métricas nem finja acesso ao perfil. Se não encontrou o perfil, found=false e baseie-se só nas notas dela (diga isso). Não sugira copiar conteúdo: sugira adaptações originais.\nFormato JSON: {"found":true,"summary":"","niche":"","formats":[],"frequency":"só se souber","hook_types":[],"themes":[],"style":"","top_observed":[],"opportunities":[{"idea":"","how_to_adapt":""}],"limits":"o que não deu para saber"}\nResponda apenas o JSON.`
    })
  },
  doctor: {
    build: (i) => {
      const parts = [];
      const add = (label, frames) => { (frames || []).slice(0, 10).forEach((f) => { parts.push({ text: `${label} · quadro em ${f.t}s` }); parts.push({ inlineData: { mimeType: 'image/jpeg', data: f.data } }); }); };
      add(i.frames_b ? 'VERSÃO A' : 'Vídeo', i.frames);
      if (i.frames_b) add('VERSÃO B', i.frames_b);
      return {
        parts,
        prompt: `Você recebeu quadros extraídos do vídeo (não há áudio: não avalie fala, música nem volume; diga que áudio não foi analisado). Modo: ${i.mode === 'shop' ? 'TikTok Shop / comercial' : 'conteúdo orgânico'}. Título: ${i.title || '—'}.\nRoteiro/transcrição colada por ela: """${i.transcript || 'não informado'}"""\nObservações: ${i.notes || '—'}\nAvalie só o que dá para ver nos quadros e no texto. Seja específica e honesta, sem prometer viralização e sem inventar o que não aparece. Indique o segundo do quadro quando apontar um problema.\nNotas de 0 a 10 por critério: Primeiros 3 segundos, Gancho, Clareza da proposta, Iluminação, Enquadramento, Legendas/texto na tela, Apresentação do produto, Demonstração dos benefícios, CTA, Encerramento. Se um critério não dá para avaliar, score null.\nFormato JSON: {"scores":[{"criterion":"","score":0,"note":"","time":"segundo ou null"}],"diagnosis":"","strengths":[],"weaknesses":[],"improvements":[],"cuts":[],"phrases":[],"scenes":[],"capcut":[],"compare":${i.frames_b ? '"qual versão está melhor e por quê"' : 'null'},"not_analyzed":["o que não foi analisado"]}`
      };
    }
  }
};

/* ---------- Utilidades ---------- */
function parseJson(text) {
  let t = String(text || '').trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  try { return JSON.parse(t); } catch (_) { /* tenta recortar */ }
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch (_) { /* segue */ } }
  return null;
}
const sb = (path, init, token) => fetch(`${env('SUPABASE_URL')}${path}`, { ...init, headers: { apikey: env('SUPABASE_ANON_KEY'), Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(init && init.headers) } });

async function userFrom(token) {
  const r = await sb('/auth/v1/user', { method: 'GET' }, token);
  if (!r.ok) return null;
  const u = await r.json();
  return u && u.id ? u : null;
}
async function checkAndCount(token, uid) {
  const limit = Number(env('AI_DAILY_LIMIT')) || 60;
  const day = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10); // dia no horário de Brasília
  const g = await sb(`/rest/v1/ai_usage?select=calls&user_id=eq.${uid}&day=eq.${day}`, { method: 'GET' }, token);
  if (!g.ok) return { ok: true, used: 0, limit, skipped: true }; // tabela ainda não criada: não bloqueia
  const rows = await g.json();
  const used = rows[0] ? rows[0].calls : 0;
  if (used >= limit) return { ok: false, used, limit };
  await sb('/rest/v1/ai_usage?on_conflict=user_id,day', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify({ user_id: uid, day, calls: used + 1 }) }, token);
  return { ok: true, used: used + 1, limit };
}

/* ---------- Entrada ---------- */
export async function handler(req) {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return fail(405, 'method', 'Método não permitido.');
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return fail(401, 'auth', 'Entre na sua conta para usar a IA.');
  const user = await userFrom(token);
  if (!user) return fail(401, 'auth', 'Sua sessão expirou. Entre de novo.');
  let payload;
  try { payload = await req.json(); } catch (_) { return fail(400, 'bad_json', 'Pedido inválido.'); }
  if (payload && payload.ping) return json({ ok: true, configured: !!env('GEMINI_API_KEY') });
  const task = payload && Object.prototype.hasOwnProperty.call(TASKS, payload.task) ? TASKS[payload.task] : null;
  if (!task) return fail(400, 'task', 'Tarefa desconhecida.');
  const input = (payload.input && typeof payload.input === 'object') ? payload.input : {};
  if (JSON.stringify(input).length > 6_000_000) return fail(413, 'too_big', 'Pedido grande demais.');
  const usage = await checkAndCount(token, user.id);
  if (!usage.ok) return fail(429, 'daily_limit', `Você chegou ao limite de ${usage.limit} pedidos de IA de hoje. Volta amanhã ✨`);
  try {
    const built = task.build(input);
    const parts = [...(built.parts || []), { text: built.prompt }];
    const providerName = env('AI_PROVIDER') || 'gemini';
    const out = await providers[providerName]({ system: BASE, parts, grounded: !!task.grounded, temperature: task.grounded ? 0.3 : 0.95 });
    const data = parseJson(out.text);
    if (!data) return fail(502, 'parse', 'A IA respondeu de um jeito que não consegui ler. Tente de novo.');
    if (task.grounded) {
      const valid = new Set(out.sources.map((s) => s.url));
      if (Array.isArray(data.trends)) {
        data.trends = data.trends.map((t) => {
          const urls = (t.source_urls || []).filter((u) => valid.has(u));
          // sem fonte verificável vinda da busca = nunca pode ser "Encontrado" nem ter classificação
          if (!urls.length) { t.status = 'Inspiração'; t.stage = null; t.evidence = ''; }
          return { ...t, source_urls: urls };
        });
      }
      data.sources = out.sources;
      data.grounded = out.sources.length > 0;
    }
    return json({ ok: true, task: payload.task, data, usage: { used: usage.used, limit: usage.limit }, provider: providerName, model: out.model });
  } catch (e) {
    if (e && e.status) return fail(e.status, e.code, e.message);
    return fail(500, 'internal', 'Algo deu errado no servidor de IA.');
  }
}
if (typeof Deno !== 'undefined') Deno.serve(handler);
