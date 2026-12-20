/* Creator Studio · Cover Studio: capas dos vídeos, tudo no próprio aparelho (canvas) */
(() => {
'use strict';
const CS = window.CS, ext = CS.ext;
const { S, esc, ICON, toast, render } = CS;
const pageHead = CS.pageHead;

const TPL = {
  'Clean aesthetic': { bg: ['#FBF5F1', '#F4D6DC'], ink: '#5E4640', acc: '#C4748A', font: 'serif', tint: 0.18 },
  'Pinterest girl': { bg: ['#F6E3E3', '#E9C8CC'], ink: '#6B3F47', acc: '#FFFFFF', font: 'script', tint: 0.22 },
  'Bege minimalista': { bg: ['#F3EADF', '#E6D6C3'], ink: '#4B3A33', acc: '#A88B6A', font: 'sans', tint: 0.2 },
  'Beauty editorial': { bg: ['#FFFFFF', '#F7E4E8'], ink: '#2F2326', acc: '#C4748A', font: 'serif', tint: 0.1 },
  'Rosa delicado': { bg: ['#FADCE3', '#F2B9C7'], ink: '#FFFFFF', acc: '#FFF3D9', font: 'script', tint: 0.28 },
  'Fashion magazine': { bg: ['#FFFFFF', '#EFE4DA'], ink: '#1F1B1A', acc: '#C4748A', font: 'serif', tint: 0.05 },
  'Lifestyle': { bg: ['#F8F1EA', '#E9DCCB'], ink: '#5E4640', acc: '#7FA58B', font: 'sans', tint: 0.15 },
  'Pets': { bg: ['#FFF4E6', '#F6DDBF'], ink: '#6A4A33', acc: '#E3A5B4', font: 'sans', tint: 0.15 },
  'TikTok Shop': { bg: ['#FFF0F3', '#F4D6DC'], ink: '#8E3A52', acc: '#F3E3C8', font: 'sans', tint: 0.2 },
  'Veterinária': { bg: ['#F1F7F3', '#D9E9DF'], ink: '#35553F', acc: '#7FA58B', font: 'serif', tint: 0.15 },
  'Vlog': { bg: ['#FBEFE8', '#EBCFC2'], ink: '#5E4640', acc: '#FFFFFF', font: 'script', tint: 0.2 }
};
const FONTS = { serif: 'Georgia, "Times New Roman", serif', sans: '-apple-system, "Helvetica Neue", Arial, sans-serif', script: '"Snell Roundhand", "Apple Chancery", "Brush Script MT", cursive' };
const SIZES = { '9:16': [1080, 1920], '3:4': [1080, 1440] };
const C = window.__cover = window.__cover || null;
const st = () => (window.__cover = window.__cover || { tpl: 'Clean aesthetic', size: '9:16', title: 'Meu título', sub: '', color: '', fsize: 120, tx: 0.5, ty: 0.72, stars: true, img: null, tint: true });

function draw() {
  const cv = document.getElementById('cover-cv'); if (!cv) return;
  const s = st(), t = TPL[s.tpl], [w, h] = SIZES[s.size];
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d'); if (!ctx) return;
  const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, t.bg[0]); g.addColorStop(1, t.bg[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  if (s.img) {
    const r = Math.max(w / s.img.width, h / s.img.height), iw = s.img.width * r, ih = s.img.height * r;
    ctx.drawImage(s.img, (w - iw) / 2, (h - ih) / 2, iw, ih);
    if (s.tint) { ctx.fillStyle = t.bg[1]; ctx.globalAlpha = t.tint; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1; }
    const sh = ctx.createLinearGradient(0, h * 0.45, 0, h); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = sh; ctx.fillRect(0, 0, w, h);
  }
  if (s.stars) {
    [[0.12, 0.1, 40], [0.86, 0.17, 28], [0.9, 0.5, 20], [0.1, 0.42, 22], [0.78, 0.9, 34]].forEach(([x, y, r]) => star(ctx, x * w, y * h, r, t.acc));
  }
  const col = s.color || (s.img && t.ink !== '#FFFFFF' && ['#5E4640', '#2F2326', '#1F1B1A', '#4B3A33', '#6B3F47', '#6A4A33', '#8E3A52', '#35553F'].includes(t.ink) ? '#FFFFFF' : t.ink);
  ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (s.img) { ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 18; }
  ctx.font = `${t.font === 'script' ? '' : 'bold '}${s.fsize}px ${FONTS[t.font]}`;
  const lines = wrap(ctx, s.title, w * 0.84), lh = s.fsize * 1.15, y0 = s.ty * h - ((lines.length - 1) * lh) / 2;
  lines.forEach((l, i) => ctx.fillText(l, s.tx * w, y0 + i * lh));
  if (s.sub) {
    ctx.font = `${Math.round(s.fsize * 0.4)}px ${FONTS.sans}`;
    wrap(ctx, s.sub, w * 0.8).forEach((l, i) => ctx.fillText(l, s.tx * w, y0 + lines.length * lh + 10 + i * s.fsize * 0.5));
  }
  ctx.shadowBlur = 0;
}
function star(ctx, x, y, r, color) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = color; ctx.globalAlpha = 0.85; ctx.beginPath();
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); const b = a + Math.PI / 4; ctx.lineTo(Math.cos(b) * r * 0.25, Math.sin(b) * r * 0.25); }
  ctx.closePath(); ctx.fill(); ctx.restore();
}
function wrap(ctx, text, max) {
  const out = []; String(text || '').split('\n').forEach((para) => {
    let line = ''; para.split(/\s+/).filter(Boolean).forEach((w) => { const t = line ? line + ' ' + w : w; if (ctx.measureText && ctx.measureText(t).width > max && line) { out.push(line); line = w; } else line = t; }); out.push(line);
  }); return out.length ? out : [''];
}
const later = () => requestAnimationFrame(draw);

ext.views['m:cover'] = () => {
  const s = st();
  return `${pageHead('Cover Studio')}
    <p class="muted small" style="margin-top:6px">Crie a capa aqui mesmo. Tudo é feito no seu iPhone, a foto não é enviada a ninguém.</p>
    <div class="cover-wrap"><canvas id="cover-cv" class="cover-cv" data-size="${s.size}"></canvas></div>
    <p class="muted small" style="text-align:center">Arraste no desenho para mover o título.</p>
    <div class="chips" style="margin-top:12px">${Object.keys(TPL).map((k) => `<button class="chip ${k === s.tpl ? 'on' : ''}" data-act="cv-tpl" data-k="${esc(k)}">${esc(k)}</button>`).join('')}</div>
    <div class="seg" style="margin-top:14px">${Object.keys(SIZES).map((k) => `<button class="${k === s.size ? 'on' : ''}" data-act="cv-size" data-k="${k}">${k}</button>`).join('')}</div>
    <label class="field">Título<textarea class="input cv-in" data-f="title" rows="2">${esc(s.title)}</textarea></label>
    <label class="field">Subtítulo (opcional)<input class="input cv-in" data-f="sub" value="${esc(s.sub)}"></label>
    <label class="field">Tamanho do título<input type="range" class="cv-in" data-f="fsize" min="50" max="220" value="${s.fsize}"></label>
    <label class="field">Cor do texto<input type="color" class="cv-in" data-f="color" value="${s.color || '#5E4640'}" style="width:100%;height:44px;border:0;background:none"></label>
    <label class="check"><input type="checkbox" class="cv-in" data-f="stars" ${s.stars ? 'checked' : ''}> Estrelinhas decorativas</label>
    <label class="check"><input type="checkbox" class="cv-in" data-f="tint" ${s.tint ? 'checked' : ''}> Cor suave sobre a foto</label>
    <div class="actions"><button class="btn soft" data-act="cv-photo">Escolher foto de fundo</button>${s.img ? '<button class="btn ghost" data-act="cv-nophoto">Tirar foto</button>' : ''}<button class="btn" data-act="cv-export">Salvar / compartilhar capa</button></div>
    <p class="muted small" style="margin-top:10px">Para usar no TikTok, salve a imagem e escolha-a como capa ao postar. Se o vídeo já estiver no Planner, você também pode anexar a capa ali.</p>`;
};
const origRender = null; void origRender;
const mo = new MutationObserver(() => { if (document.getElementById('cover-cv') && !document.getElementById('cover-cv').__bound) bind(); });
function bind() {
  const cv = document.getElementById('cover-cv'); if (!cv) return; cv.__bound = true;
  let drag = false;
  const move = (e) => { if (!drag) return; const r = cv.getBoundingClientRect(), s = st(); s.tx = Math.min(0.95, Math.max(0.05, (e.clientX - r.left) / r.width)); s.ty = Math.min(0.95, Math.max(0.05, (e.clientY - r.top) / r.height)); draw(); };
  cv.addEventListener('pointerdown', (e) => { drag = true; try { cv.setPointerCapture(e.pointerId); } catch (_) {} move(e); });
  cv.addEventListener('pointermove', move);
  cv.addEventListener('pointerup', () => { drag = false; });
  cv.addEventListener('pointercancel', () => { drag = false; });
  later();
}
mo.observe(document.body, { childList: true, subtree: true });
document.addEventListener('input', (ev) => {
  const t = ev.target; if (!t.classList || !t.classList.contains('cv-in')) return;
  const s = st(), f = t.dataset.f;
  s[f] = t.type === 'checkbox' ? t.checked : t.type === 'range' ? Number(t.value) : t.value; later();
});
document.addEventListener('change', (ev) => { const t = ev.target; if (t.classList && t.classList.contains('cv-in') && t.type === 'checkbox') { st()[t.dataset.f] = t.checked; later(); } });

Object.assign(ext.actions, {
  'cv-tpl': (el) => { const s = st(); s.tpl = el.dataset.k; s.color = ''; render(); },
  'cv-size': (el) => { st().size = el.dataset.k; render(); },
  'cv-nophoto': () => { st().img = null; render(); },
  'cv-photo': async () => {
    const f = await CS.pickImage(); if (!f) return;
    const url = URL.createObjectURL(f), img = new Image();
    img.onload = () => { st().img = img; render(); };
    img.onerror = () => toast('Não consegui abrir essa foto.', true);
    img.src = url;
  },
  'cv-export': async () => {
    const cv = document.getElementById('cover-cv'); if (!cv) return;
    cv.toBlob(async (blob) => {
      if (!blob) { toast('Não consegui gerar a imagem.', true); return; }
      const file = new File([blob], 'capa.png', { type: 'image/png' });
      try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Capa' }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'capa.png'; document.body.appendChild(a); a.click(); a.remove();
      toast('Capa baixada');
    }, 'image/png');
  }
});
})();
