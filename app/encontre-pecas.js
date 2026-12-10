/* Landing "Encontre peças" — Autoford / Variados.
 * Animações: Motion (revelar ao rolar, magnético, FAQ) + anime.js (contadores, stagger, partículas, filtro).
 * Fundo de linhas fluidas inspirado no "Background Paths" do Kokonut UI (MIT, kokonutui.com), reescrito em JS puro. */
/* Configuração da loja (loja.config.json ao lado deste script, ou window.APC_CONFIG: objeto ou endereço do .json) */
async function carregarConfig() {
  let c = window.APC_CONFIG, url = new URL('./loja.config.json', import.meta.url).href;
  try {
    if (typeof c === 'string') { url = new URL(c, location.href).href; c = await (await fetch(url)).json(); }
    else if (!c) { const r = await fetch(url); c = r.ok ? await r.json() : {}; }
  } catch (e) { c = {}; }
  c = c || {};
  return { url: url, cfg: Object.assign({ base: '', catalogo: '', veiculos: 'cars.json', carrosVisiveis: null }, c, { loja: Object.assign({ nome: '', pagina3d: '/3d-carros/' }, c.loja || {}) }) };
}
const { url: CFG_URL, cfg: CFG } = await carregarConfig();
const relCfg = (u) => (u ? new URL(u, CFG_URL).href : '');
const BASE = (typeof window.EP_BASE === 'string') ? window.EP_BASE : (CFG.base ? relCfg(CFG.base).replace(/\/$/, '') : 'https://cdn.jsdelivr.net/gh/alexiskara/autoford-carros3d@303be88198918db7d067f38803c188f3d0642c7d');
const VISUALIZADOR = CFG.loja.pagina3d || '/3d-carros/';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const raiz = $('#ep');
if (!raiz) throw new Error('landing ausente');
const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;

let A = null, M = null;
try { A = await import('https://cdn.jsdelivr.net/npm/animejs@4.5.0/dist/bundles/anime.esm.min.js'); } catch (e) { A = null; }
try { M = await import('https://cdn.jsdelivr.net/npm/motion@12.43.0/+esm'); } catch (e) { M = null; }

/* ---------- visualizador 3D embutido (carregado sob demanda) ---------- */
const URL_VIEWER = new URL('./pagina.js', import.meta.url).href;
let viewerP = null;
function carregarViewer() {
  if (viewerP) return viewerP;
  viewerP = import(URL_VIEWER).then(() => new Promise((ok) => { if (window.__c3dAbrir) ok(); else window.addEventListener('c3d:pronto', () => ok(), { once: true }); })).catch((e) => { viewerP = null; throw e; });
  return viewerP;
}
function rolarAoViewer() { const s = $('#visualizador'); if (s) s.scrollIntoView({ behavior: reduz ? 'auto' : 'smooth', block: 'start' }); }
async function abrirNoViewer(d, rolar = true) {
  if (rolar) rolarAoViewer();
  try {
    await carregarViewer(); window.__c3dAbrir(d || {});
    if (rolar && d && (d.carro || d.veiculo || d.parte)) setTimeout(() => { const p = $('#c3d-palco'); if (p) p.scrollIntoView({ behavior: reduz ? 'auto' : 'smooth', block: 'center' }); }, 450);
  } catch (e) { location.href = '/3d-carros/' + (d && d.carro ? '?carro=' + d.carro : ''); }
}

function track(nome, dados) {
  try {
    const d = Object.assign({ event: nome }, dados || {});
    (window.dataLayer = window.dataLayer || []).push(d);
    if (typeof window.gtag === 'function') window.gtag('event', nome, dados || {});
  } catch (e) {}
}
const semAcento = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '');
const norm = (t) => semAcento(t).toLowerCase().replace(/[^a-z0-9]/g, '');

/* ---------- dados ---------- */
let carros = [], CAT = null;
const carregarJSON = async (u) => { try { const r = await fetch(u); return r.ok ? await r.json() : null; } catch (e) { return null; } };
{
  const c3d = await carregarJSON(BASE + '/' + (CFG.veiculos || 'cars.json'));
  const cat = CFG.catalogo ? await carregarJSON(relCfg(CFG.catalogo)) : null; CAT = cat;
  const m3d = new Map(((c3d && c3d.cars) || []).map((c) => [c.id, c]));
  const lista = [];
  ((cat && cat.veiculos) || []).forEach((v) => { const b = m3d.get(v.id) || {}; lista.push(Object.assign({}, b, { id: v.id, brand: v.marca || b.brand, model: v.modelo || b.model, category: v.categoria || b.category || '', imagem: v.imagem || '', file: v.arquivo3d || b.file || '' })); m3d.delete(v.id); });
  m3d.forEach((b) => lista.push(b));
  carros = lista.filter((c) => c.brand && c.model);
  carros = carros.filter((c) => c.file).concat(carros.filter((c) => !c.file)); /* com 3D próprio primeiro */
  if (Array.isArray(CFG.carrosVisiveis) && CFG.carrosVisiveis.length) { const f = carros.filter((c) => CFG.carrosVisiveis.includes(c.id)); if (f.length) carros = f; }
}
const nomeCarro = (c) => c.brand + ' ' + c.model;
const TIPO = { hatch: 'Hatch', sedan: 'Sedã', suv: 'SUV', pickup: 'Picape', van: 'Van', coupe: 'Cupê', wagon: 'Perua', sports: 'Esportivo' };
const PLURAL = { hatch: 'Hatches', sedan: 'Sedãs', suv: 'SUVs', pickup: 'Picapes', van: 'Vans', coupe: 'Cupês', wagon: 'Peruas', sports: 'Esportivos' };
/* silhueta simples para os veículos sem foto (vista lateral) */
const SIL = { hatch: 'M18 70Q18 54 42 50L68 31Q74 27 88 27H148Q164 27 174 40L184 50Q212 54 218 62L220 70Z', sedan: 'M12 70Q12 55 38 51L64 33Q70 29 84 29H138Q150 29 160 38L174 50L208 54Q224 56 226 66V70Z', suv: 'M16 71Q16 47 38 45L56 25Q60 21 74 21H168Q180 21 187 31L196 45Q218 49 221 60L222 71Z', pickup: 'M10 71V47H96L104 26Q107 21 119 21H156Q167 21 173 31L183 46Q215 50 220 60L222 71Z', van: 'M14 71V31Q14 21 28 21H168Q183 21 193 34L205 50Q220 54 222 62L223 71Z', coupe: 'M12 70Q12 59 38 55L78 37Q89 31 108 31H138Q158 33 176 48L210 54Q226 58 227 66V70Z' };
SIL.wagon = SIL.suv; SIL.sports = SIL.coupe;
const silhuetaSvg = (tipo) => '<svg class="ex-sil" viewBox="0 0 240 96" aria-hidden="true"><path class="c" d="' + (SIL[tipo] || SIL.hatch) + '"/><path class="ch" d="M6 84H234"/><circle class="r" cx="64" cy="71" r="14"/><circle class="r" cx="178" cy="71" r="14"/><circle class="a" cx="64" cy="71" r="5.5"/><circle class="a" cx="178" cy="71" r="5.5"/></svg>';

/* ---------- marcas (marquee) ---------- */
{
  const cont = {}; carros.forEach((c) => { cont[c.brand] = (cont[c.brand] || 0) + 1; });
  const itens = Object.keys(cont).sort().map((b) => '<span>' + b + ' <small>' + cont[b] + (cont[b] > 1 ? ' modelos' : ' modelo') + '</small></span>').join('');
  $('#ep-marq').innerHTML = itens + itens;
}

/* ---------- busca ---------- */
{
  $('#ep-lista-carros').innerHTML = carros.map((c) => '<option value="' + nomeCarro(c) + '">').join('');
  const abrir = (c, ano) => abrirNoViewer({ carro: c ? c.id : undefined, ano: ano || undefined });
  $('#ep-busca').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const txt = $('#ep-q').value.trim();
    const am = txt.match(/\b(?:19|20)\d{2}\b/), q = norm(txt.replace(/\b(?:19|20)\d{2}\b/, ''));
    const c = q ? carros.find((x) => norm(nomeCarro(x)).includes(q) || q.includes(norm(x.model))) : null;
    if (!c && q) { window.dispatchEvent(new CustomEvent('ep:fipe', { detail: { texto: txt } })); track('ep_busca_sem_modelo', { termo: txt.slice(0, 40) }); return; }
    explodir($('#ep-go'));
    setTimeout(() => abrir(c, am ? am[0] : ''), reduz ? 0 : 200);
  });
}

/* ---------- partes ---------- */
const PARTES = [
  ['capo', 'Capô', 'Frente do carro, sobre o motor'], ['parachoque-d', 'Para-choque dianteiro', 'Proteção e acabamento da frente'], ['farol', 'Faróis', 'Iluminação dianteira'],
  ['parabrisa', 'Parabrisa', 'Vidro dianteiro'], ['teto', 'Teto', 'Cobertura e acabamentos'], ['portas', 'Portas', 'Dianteiras e traseiras'],
  ['retrovisor', 'Retrovisores', 'Espelhos laterais'], ['rodas', 'Rodas', 'Aros, calotas e rodas'], ['portamalas', 'Porta-malas', 'Tampa traseira'],
  ['lanterna', 'Lanternas', 'Iluminação traseira'], ['parachoque-t', 'Para-choque traseiro', 'Proteção e acabamento de trás']
];
$('#ep-partes').innerHTML = PARTES.map((p, i) => '<a class="ep-pc" data-rv data-parte="' + p[0] + '" href="' + VISUALIZADOR + '?parte=' + p[0] + '"><span>' + String(i + 1).padStart(2, '0') + '</span><b>' + p[1] + '</b><small>' + p[2] + '</small><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7M8 7h9v9"/></svg></a>').join('');

/* ---------- modelos ---------- */
let gradeFiltro = 'todos', gradeMax = 16;
function cartaoModelo(c) {
  const tem3d = !!c.file, img = tem3d ? '<img loading="lazy" alt="' + nomeCarro(c) + '" src="' + (c.imagem || (BASE + '/posters/poster-' + c.id + '.webp')) + '">' : silhuetaSvg(c.category);
  return '<a class="ep-mc' + (tem3d ? '' : ' sem3d') + '" data-carro="' + c.id + '" href="' + VISUALIZADOR + '?carro=' + c.id + '">' + (tem3d ? '<span class="tag3d">3D</span>' : '') + img + '<div><span><small>' + c.brand + '</small><b>' + c.model + '</b></span><em>' + (tem3d ? 'Abrir 3D →' : 'Ver peças →') + '</em></div></a>';
}
function montarGrade(filtro, tudo) {
  gradeFiltro = filtro; if (!tudo) gradeMax = 16;
  const lista = carros.filter((c) => filtro === 'todos' || c.category === filtro), vis = lista.slice(0, gradeMax);
  $('#ep-grade').innerHTML = vis.map(cartaoModelo).join('');
  $$('#ep-grade img').forEach((im) => im.addEventListener('error', () => { const c = carros.find((x) => x.id === im.closest('.ep-mc').dataset.carro); const w = document.createElement('div'); w.innerHTML = silhuetaSvg(c && c.category); im.replaceWith(w.firstChild); }, { once: true }));
  let mais = $('#ep-mais'); if (!mais) { mais = document.createElement('div'); mais.id = 'ep-mais'; mais.className = 'ep-mais'; $('#ep-grade').after(mais); }
  mais.innerHTML = lista.length > vis.length ? '<button type="button" class="ep-btn sec">Ver mais ' + Math.min(24, lista.length - vis.length) + ' de ' + (lista.length - vis.length) + ' veículos</button>' : '';
  const b = $('button', mais); if (b) b.addEventListener('click', () => { gradeMax += 24; montarGrade(gradeFiltro, true); track('ep_grade_mais', { filtro: gradeFiltro }); });
  const cards = $$('.ep-mc');
  if (A && !reduz) A.animate(tudo ? cards.slice(gradeMax - 24) : cards, { opacity: [0, 1], translateY: [24, 0], scale: [0.96, 1], delay: A.stagger(tudo ? 25 : 45), duration: 650, ease: 'outExpo' });
  cards.forEach(inclinar);
}
function inclinar(el) {
  if (reduz || !matchMedia('(hover:hover)').matches) return;
  el.addEventListener('pointermove', (ev) => { const r = el.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width - 0.5, y = (ev.clientY - r.top) / r.height - 0.5; el.style.transform = 'perspective(800px) rotateX(' + (-y * 8).toFixed(2) + 'deg) rotateY(' + (x * 10).toFixed(2) + 'deg) translateZ(0)'; });
  el.addEventListener('pointerleave', () => { el.style.transform = ''; });
}
{
  const tipos = ['todos', ...new Set(carros.map((c) => c.category))];
  const fil = $('#ep-filtro');
  fil.innerHTML = tipos.map((t, i) => '<button type="button" data-t="' + t + '" aria-pressed="' + (i === 0) + '">' + (t === 'todos' ? 'Todos (' + carros.length + ')' : (PLURAL[t] || t) + ' (' + carros.filter((c) => c.category === t).length + ')') + '</button>').join('');
  fil.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) return; $$('button', fil).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); montarGrade(b.dataset.t); });
  montarGrade('todos');
}

/* ---------- cores ---------- */
{
  const CORES = [['Branco', '#e8e8e4'], ['Prata', '#8f98a3'], ['Preto', '#15161a'], ['Vermelho', '#d1102a'], ['Azul', '#1d3fd1'], ['Verde', '#0b7a3a'], ['Amarelo', '#f0b400']];
  const box = $('#ep-cores');
  if (box) box.innerHTML = CORES.map((c) => '<button type="button" aria-label="Cor ' + c[0] + '" style="background:' + c[1] + '" data-c="' + c[1] + '"></button>').join('');
  if (box) box.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) return; const alvo = $('#ep-sil'); if (A && !reduz) A.animate(alvo, { color: b.dataset.c, duration: 700, ease: 'outQuart' }); else alvo.style.color = b.dataset.c; });
}
{ const im = $('#ep-b-img'); const c = carros.find((x) => x.id === 'chevrolet-onix') || carros[0]; if (im && c) im.src = BASE + '/posters/poster-' + c.id + '.webp'; }

/* ---------- WhatsApp da loja ---------- */
{
  const h = $$('a[href]').map((x) => x.getAttribute('href') || '').find((u) => /wa\.me\/\d+|whatsapp\.com\/send\/?\?phone=\d+/.test(u));
  const m = h && h.match(/(\d{10,15})/);
  if (m) { const a = $('#ep-zap'); a.href = 'https://wa.me/' + m[1] + '?text=' + encodeURIComponent('Olá! Vim pela página de peças e preciso de ajuda para achar uma peça.'); a.hidden = false; }
}

/* ---------- carro 3D do hero ---------- */
{
  const alvo = $('#ep-car');
  const montar = async () => {
    const c = carros.find((x) => x.id === 'jeep-compass') || carros[0]; if (!c) return;
    await customElements.whenDefined('model-viewer').catch(() => {});
    const mv = document.createElement('model-viewer');
    mv.setAttribute('camera-controls', ''); mv.setAttribute('auto-rotate', ''); mv.setAttribute('auto-rotate-delay', '0'); mv.setAttribute('rotation-per-second', '18deg');
    mv.setAttribute('interaction-prompt', 'none'); mv.setAttribute('disable-zoom', ''); mv.setAttribute('shadow-intensity', '1.2'); mv.setAttribute('shadow-softness', '1');
    mv.setAttribute('exposure', '1.1'); mv.setAttribute('environment-image', 'neutral'); mv.setAttribute('camera-orbit', '35deg 76deg 92%'); mv.setAttribute('touch-action', 'pan-y');
    mv.setAttribute('alt', 'Carro em 3D que gira sozinho'); mv.setAttribute('reveal', 'auto');
    try { customElements.get('model-viewer').meshoptDecoderLocation = 'https://cdn.jsdelivr.net/npm/meshoptimizer@0.22.0/meshopt_decoder.js'; } catch (e) {}
    mv.poster = BASE + '/posters/poster-' + c.id + '.webp'; mv.src = BASE + '/assets/' + c.file;
    alvo.prepend(mv);
    mv.addEventListener('load', () => {
      try {
        const cen = mv.getBoundingBoxCenter(), dim = mv.getDimensions();
        /* posicoes medidas na superficie do modelo (raio a partir da tela), em fracao do tamanho do carro; recuadas 4 cm para fora da lataria */
        const ponto = (nome, fx, fy, fz, n, rotulo, parte) => {
          const b = document.createElement('button'); b.type = 'button'; b.slot = 'hotspot-' + nome; b.className = 'ep-hs'; b.dataset.parte = parte;
          const x = cen.x + fx * dim.x + n[0] * 0.04, y = cen.y + fy * dim.y + n[1] * 0.04, z = cen.z + fz * dim.z + n[2] * 0.04;
          b.setAttribute('data-position', x + 'm ' + y + 'm ' + z + 'm'); b.setAttribute('data-normal', n.join(' '));
          b.innerHTML = '<i></i>' + rotulo; mv.appendChild(b);
        };
        ponto('capo', 0, 0.135, 0.294, [0, 1, 0.1], 'Capô', 'capo');
        ponto('farol', 0.349, 0.003, 0.428, [0.76, 0.32, 0.57], 'Faróis', 'farol');
        ponto('roda', 0.416, -0.274, 0.287, [1, 0, 0.3], 'Rodas', 'rodas');
        /* visibilidade pelo angulo: o hotspot so aparece quando a superficie dele esta voltada para a camera (o model-viewer nao marca isso aqui) */
        const hs = [...mv.querySelectorAll('.ep-hs')];
        const normais = hs.map((h) => (h.getAttribute('data-normal') || '0 1 0').split(' ').map(Number));
        const atualiza = () => {
          const o = mv.getCameraOrbit(), th = o.theta - (mv.turntableRotation || 0), sp = Math.sin(o.phi), dx = Math.sin(th) * sp, dy = Math.cos(o.phi), dz = Math.cos(th) * sp;
          hs.forEach((h, i) => { const n = normais[i], d = (n[0] * dx + n[1] * dy + n[2] * dz) / (Math.hypot(n[0], n[1], n[2]) || 1); h.toggleAttribute('data-visible', d > 0.28); });
        };
        mv.addEventListener('camera-change', atualiza); atualiza();
      } catch (e) {}
    }, { once: true });
  };
  if ('IntersectionObserver' in window) { const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) { io.disconnect(); montar(); } }, { rootMargin: '200px' }); io.observe(alvo); } else montar();
}

/* ---------- hero: painel de varredura (Motion: entrada, parallax e saída por rolagem · anime.js: scan, contadores, digitação, texto embaralhado) ---------- */
{
  const hero = $('#hero');
  if (hero) {
    const palco = $('#hv-palco'), tilt = $('#hv-tilt'), txt = $('.hv-txt', hero), h1 = $('#ep-h1');
    const PEC = [
      { n: 'Capô', d: 'Motor, radiador e filtros', a: '#ff7a3d', b: '#ff3d6e' },
      { n: 'Faróis', d: 'Lâmpada, lente e refletor', a: '#4cc9ff', b: '#3d7bff' },
      { n: 'Rodas', d: 'Freios, discos e suspensão', a: '#ff4d6d', b: '#ff8a4c' },
      { n: 'Lanternas', d: 'Lente, LED e soquete', a: '#ffb43d', b: '#ff7a3d' },
      { n: 'Retrovisores', d: 'Espelho, capa e pisca', a: '#a06bff', b: '#3d7bff' }
    ];
    const mo = (el, kf, op) => { if (el && M && M.animate) { try { return M.animate(el, kf, op); } catch (e) {} } return null; };
    const esc = (n) => (M && M.stagger ? M.stagger(n) : 0);
    /* título dividido em palavras com máscara (a entrada sobe cada palavra) */
    $$('.hv-l', h1).forEach((l) => {
      const palavras = l.textContent.trim().split(/\s+/); l.textContent = '';
      palavras.forEach((p, i) => { const w = document.createElement('span'), s = document.createElement('span'); w.className = 'hv-w'; w.setAttribute('aria-hidden', 'true'); s.textContent = p; w.appendChild(s); l.appendChild(w); if (i < palavras.length - 1) l.appendChild(document.createTextNode(' ')); });
    });
    /* texto embaralhado (anime.js) */
    const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789';
    const embaralha = (el, texto) => {
      const tk = (el._tk = (el._tk || 0) + 1);
      if (!A || reduz) { el.textContent = texto; return; }
      const o = { p: 0 };
      try { A.animate(o, { p: 1, duration: 600, ease: 'linear', onUpdate: () => { if (el._tk !== tk) return; const n = Math.floor(o.p * texto.length); let s = texto.slice(0, n); for (let q = n; q < texto.length; q++) s += texto[q] === ' ' ? ' ' : ABC[(Math.random() * ABC.length) | 0]; el.textContent = s; }, onComplete: () => { if (el._tk === tk) el.textContent = texto; } }); } catch (e) { el.textContent = texto; }
    };
    /* sugestões de veículo e placeholder que digita sozinho */
    const inp = $('#ep-q'), form = $('#ep-busca'), sug = $('#hv-sug');
    if (sug && carros.length) {
      const s = document.createElement('small'); s.textContent = 'Populares'; sug.appendChild(s);
      carros.slice(0, 4).forEach((c) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = nomeCarro(c); b.addEventListener('click', () => { inp.value = nomeCarro(c); track('ep_hero_sug', { carro: c.id }); form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit', { cancelable: true })); }); sug.appendChild(b); });
    }
    const EX = (carros.length ? carros.slice(0, 4).map((c, i) => nomeCarro(c) + ' ' + [2019, 2021, 2018, 2020][i % 4]) : ['Argo 2019', 'Onix 2018', 'Compass 2020']).map((t) => 'Ex.: ' + t);
    let digita = 0, parou = false;
    const digitar = () => {
      if (parou || reduz || !A) return;
      const t = EX[digita++ % EX.length], o = { n: 0 };
      try { A.animate(o, { n: t.length, duration: 55 * t.length, ease: 'linear', onUpdate: () => { if (!parou) inp.placeholder = t.slice(0, Math.round(o.n)) + '|'; }, onComplete: () => { setTimeout(() => { if (!parou) apagar(t); }, 1500); } }); } catch (e) {}
    };
    const apagar = (t) => { const o = { n: t.length }; try { A.animate(o, { n: 5, duration: 28 * t.length, ease: 'linear', onUpdate: () => { if (!parou) inp.placeholder = t.slice(0, Math.round(o.n)) + '|'; }, onComplete: () => { if (!parou) setTimeout(digitar, 250); } }); } catch (e) {} };
    inp.addEventListener('focus', () => { parou = true; inp.placeholder = 'Qual é o seu carro? Ex.: Argo 2019'; });
    inp.addEventListener('blur', () => { if (!inp.value) { parou = false; digitar(); } });

    /* ciclo "peça detectada": muda a cor do hero, o painel e a etiqueta ativa */
    const tags = $$('.hv-tag', hero); let k = -1, timer = 0;
    const ciclo = () => {
      k = (k + 1) % PEC.length; const p = PEC[k];
      hero.style.setProperty('--hv-a', p.a); hero.style.setProperty('--hv-b', p.b);
      embaralha($('#hv-det'), p.n); $('#hv-det-d').textContent = p.d;
      tags.forEach((t, i) => t.classList.toggle('on', i === k));
    };
    const liga = () => { clearInterval(timer); timer = setInterval(() => { if (!document.hidden) ciclo(); }, 3400); };
    tags.forEach((t, i) => t.addEventListener('mouseenter', () => { k = i - 1; ciclo(); liga(); }));

    /* entrada */
    const entrada = () => {
      hero.classList.remove('hv-pre');
      if (reduz) return;
      mo($$('.hv-w > span', hero), { transform: ['translateY(112%) rotate(5deg)', 'translateY(0%) rotate(0deg)'] }, { duration: .95, ease: [0.16, 1, 0.3, 1], delay: esc(.075) });
      mo($('.ep-tag', hero), { opacity: [0, 1], transform: ['translateY(-14px)', 'translateY(0px)'] }, { duration: .6, ease: 'easeOut' });
      mo($$('.ep-sub, .ep-busca, .hv-sug, .hv-stats', hero), { opacity: [0, 1], transform: ['translateY(26px)', 'translateY(0px)'] }, { duration: .8, ease: [0.16, 1, 0.3, 1], delay: M && M.stagger ? M.stagger(.1, { startDelay: .45 }) : 0 });
      if (A) {
        try {
          palco.style.opacity = '1';
          A.animate(palco, { clipPath: ['circle(0% at 72% 50%)', 'circle(80% at 72% 50%)'], duration: 1500, ease: 'outExpo', onComplete: () => { palco.style.clipPath = 'none'; } });
          A.animate($$('.hv-colchetes path', hero), { strokeDashoffset: [1, 0], duration: 1300, delay: A.stagger(160, { start: 500 }), ease: 'inOutQuart' });
          A.animate('.hv-scan', { left: ['-8%', '100%'], duration: 4200, ease: 'inOutSine', loop: true, alternate: true });
          A.animate(tags, { translateY: [-5, 5], duration: 2900, delay: A.stagger(380), alternate: true, loop: true, ease: 'inOutSine' });
        } catch (e) {}
      }
      mo($$('.hv-tag, .hv-hud', hero), { opacity: [0, 1], transform: ['scale(.8)', 'scale(1)'] }, { duration: .6, ease: [0.34, 1.56, 0.64, 1], delay: M && M.stagger ? M.stagger(.09, { startDelay: .9 }) : 0 });
      setTimeout(digitar, 1800);
    };
    entrada(); ciclo(); liga();

    if (!reduz) {
      /* parallax do mouse: aurora, inclinação do palco e leitura de coordenadas */
      if (M && matchMedia('(hover: hover) and (pointer: fine)').matches) {
        const aur = $('.hv-aurora > div', hero), ex = $('#hv-x'), ey = $('#hv-y'); let aguarda = false;
        hero.addEventListener('pointermove', (e) => {
          if (aguarda) return; aguarda = true;
          requestAnimationFrame(() => {
            aguarda = false; const r = hero.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
            mo(aur, { transform: 'translate3d(' + (x * -50).toFixed(1) + 'px,' + (y * -36).toFixed(1) + 'px,0)' }, { duration: 1.2, ease: 'easeOut' });
            mo(tilt, { transform: 'perspective(1200px) rotateY(' + (x * 10).toFixed(2) + 'deg) rotateX(' + (-y * 8).toFixed(2) + 'deg)' }, { duration: .7, ease: 'easeOut' });
            if (ex) { ex.textContent = String(Math.round((x + .5) * 999)).padStart(3, '0'); ey.textContent = String(Math.round((y + .5) * 999)).padStart(3, '0'); }
          });
        });
        hero.addEventListener('pointerleave', () => { mo(tilt, { transform: 'perspective(1200px) rotateY(0deg) rotateX(0deg)' }, { duration: .9, ease: 'easeOut' }); });
      }
      /* saída por rolagem: o texto sobe e some, o palco recua */
      if (M && M.scroll) {
        try {
          M.scroll(M.animate(txt, { opacity: [1, 0], transform: ['translateY(0px)', 'translateY(-80px)'] }, { ease: 'linear' }), { target: hero, offset: ['start start', '75% start'] });
          M.scroll(M.animate(palco, { transform: ['scale(1)', 'scale(.9)'], opacity: [1, .25] }, { ease: 'linear' }), { target: hero, offset: ['start start', 'end start'] });
        } catch (e) {}
      }
    }
  }
}

/* ---------- fundo de linhas fluidas ---------- */
function linhas() {
  const cv = $('#ep-paths'); if (!cv) return; const ctx = cv.getContext('2d'); if (!ctx) return;
  const CAMADAS = [{ w: 1, o: 0.16, f: 0.6, v: 0.7 }, { w: 1.25, o: 0.26, f: 0.3, v: 0.85 }, { w: 1.5, o: 0.4, f: 0, v: 1 }];
  const N = 14, AM = 64, slope = Math.tan(-10 * Math.PI / 180);
  let w = 0, h = 0, t = 40, desenho = 0, raf = 0, visivel = true, ini = 0, ult = 0, cor = getComputedStyle(cv).color;
  const ptr = { x: 0, y: 0, a: 0, on: false };
  const redim = () => { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); w = r.width; h = r.height; cv.width = Math.round(w * d); cv.height = Math.round(h * d); ctx.setTransform(d, 0, 0, d, 0, 0); pinta(); };
  const y0 = (s, u, c, banda) => {
    const tt = t * c.v, x = u * w, centro = h * 0.55 + slope * (x - w / 2) + banda * 0.1 * Math.sin(Math.PI * 2 * (0.75 * u + 0.1) + c.f + tt * 0.35);
    const vira = 0.22 + 0.09 * Math.sin(tt * 0.21 + c.f), resp = 0.3 * Math.sin(tt * 0.5 + s * 4 + c.f), tw = Math.cos(Math.PI * (u - vira) + s * (0.6 + resp) + c.f);
    return centro + s * 0.95 * banda * tw;
  };
  function pinta() {
    ctx.clearRect(0, 0, w, h); ctx.strokeStyle = cor; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const banda = Math.min(h, w * 1.1) * 0.9, xs = new Float32Array(AM + 1), ys = new Float32Array(AM + 1), ate = Math.max(1, Math.ceil(AM * desenho));
    CAMADAS.forEach((c) => {
      ctx.lineWidth = c.w;
      for (let i = 0; i < N; i++) {
        const s = i / (N - 1) - 0.5;
        for (let k = 0; k <= ate; k++) {
          const u = -0.06 + (k / AM) * 1.12, x = u * w; let y = y0(s, u, c, banda);
          if (ptr.a > 0.001) { const dx = x - ptr.x, dy = y - ptr.y, f = Math.exp(-(dx * dx + dy * dy) / 22500); y += dy / (Math.abs(dy) + 24) * f * 52 * ptr.a; }
          xs[k] = x; ys[k] = y;
        }
        ctx.globalAlpha = c.o * (0.45 + 0.55 * (1 - Math.abs(s) * 2));
        ctx.beginPath(); ctx.moveTo(xs[0], ys[0]);
        for (let k = 1; k < ate; k++) ctx.quadraticCurveTo(xs[k], ys[k], (xs[k] + xs[k + 1]) / 2, (ys[k] + ys[k + 1]) / 2);
        ctx.lineTo(xs[ate], ys[ate]); ctx.stroke();
      }
    });
    ctx.globalAlpha = 1;
  }
  const quadro = (agora) => {
    raf = 0; if (!ini) { ini = agora; ult = agora; }
    const dt = Math.min((agora - ult) / 1000, 0.05); ult = agora; t += dt;
    desenho = Math.min(1, (agora - ini) / 1600); desenho = 1 - Math.pow(1 - desenho, 3);
    ptr.a += ((ptr.on ? 1 : 0) - ptr.a) * 0.08; pinta();
    if (visivel) raf = requestAnimationFrame(quadro);
  };
  const tocar = () => { if (!raf && visivel && !reduz) { ult = performance.now(); raf = requestAnimationFrame(quadro); } };
  desenho = reduz ? 1 : 0; redim(); if (reduz) return;
  new ResizeObserver(redim).observe(cv);
  new IntersectionObserver((e) => { visivel = e[0].isIntersecting && !document.hidden; if (visivel) tocar(); }).observe(cv);
  document.addEventListener('visibilitychange', () => { visivel = !document.hidden; if (visivel) tocar(); });
  const hero = cv.parentElement;
  hero.addEventListener('pointermove', (ev) => { const r = cv.getBoundingClientRect(); ptr.x = ev.clientX - r.left; ptr.y = ev.clientY - r.top; ptr.on = true; });
  hero.addEventListener('pointerleave', () => { ptr.on = false; });
  tocar();
}
linhas();

/* ---------- spotlight (cards) ---------- */
raiz.addEventListener('pointermove', (ev) => {
  const c = ev.target.closest && ev.target.closest('.ep-b, .ep-pc'); if (!c) return;
  const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (ev.clientX - r.left) + 'px'); c.style.setProperty('--my', (ev.clientY - r.top) + 'px');
});

/* ---------- partículas ao clicar nos botões ---------- */
function explodir(btn) {
  if (!A || reduz || !btn) return;
  const r = btn.getBoundingClientRect(), pai = document.body, n = 16, ps = [];
  for (let i = 0; i < n; i++) { const p = document.createElement('i'); p.className = 'ep-part'; p.style.cssText = 'position:fixed;left:' + (r.left + r.width / 2) + 'px;top:' + (r.top + r.height / 2) + 'px;width:6px;height:6px;border-radius:50%;pointer-events:none;z-index:99999;background:' + (i % 2 ? '#ff7a3d' : '#7aa5ff'); pai.appendChild(p); ps.push(p); }
  A.animate(ps, { translateX: () => (Math.random() - 0.5) * 220, translateY: () => (Math.random() - 0.7) * 180, scale: [1, 0], opacity: [1, 0], duration: 760, delay: A.stagger(8), ease: 'outExpo', onComplete: () => ps.forEach((p) => p.remove()) });
}
/* cliques em [data-abrir], [data-parte] e [data-carro]: abrem no visualizador embutido */
raiz.addEventListener('click', (ev) => {
  const el = ev.target.closest && ev.target.closest('[data-abrir],[data-parte],[data-carro]'); if (!el) return;
  if (ev.defaultPrevented || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button) return;
  ev.preventDefault();
  track(el.dataset.parte ? 'ep_parte' : el.dataset.carro ? 'ep_modelo' : 'ep_abrir_3d', { parte: el.dataset.parte || '', carro: el.dataset.carro || '' });
  if (el.id === 'ep-cta' || el.hasAttribute('data-abrir')) explodir(el);
  abrirNoViewer({ carro: el.dataset.carro, parte: el.dataset.parte });
});

/* ---------- botão magnético (Motion) ---------- */
if (M && !reduz && matchMedia('(hover:hover)').matches) {
  $$('.ep-btn', raiz).forEach((b) => {
    b.addEventListener('pointermove', (ev) => { const r = b.getBoundingClientRect(); M.animate(b, { x: (ev.clientX - r.left - r.width / 2) * 0.18, y: (ev.clientY - r.top - r.height / 2) * 0.25 }, { duration: 0.25, ease: 'easeOut' }); });
    b.addEventListener('pointerleave', () => M.animate(b, { x: 0, y: 0 }, { type: 'spring', stiffness: 300, damping: 18 }));
  });
}

/* ---------- tema global: títulos por palavra, holofote nos cartões, aurora com parallax, risco SVG (Motion + anime.js) ---------- */
{
  const CARD_SEL = '.ep-passo,.ep-b,.ep-recs article,.ep-chk article,.ep-pc,.ep-mc,.ep-prod,.ep-conf a,.ep-n,.ep-v,.ep-cmp>div,.ep-faq details';
  /* holofote que segue o mouse dentro dos cartões */
  raiz.addEventListener('pointermove', (e) => {
    const c = e.target.closest && e.target.closest(CARD_SEL); if (!c) return;
    const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px'); c.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px');
  }, { passive: true });
  /* títulos revelados palavra a palavra (preserva <em>) */
  const dividir = (el) => {
    if (el.classList.contains('dividido')) return;
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    const anda = (no) => [...no.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const fr = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((p) => { if (!p) return; if (/^\s+$/.test(p)) { fr.appendChild(document.createTextNode(' ')); return; } const w = document.createElement('span'), s = document.createElement('span'); w.className = 'hv-w'; w.setAttribute('aria-hidden', 'true'); s.textContent = p; w.appendChild(s); fr.appendChild(w); });
        n.replaceWith(fr);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') anda(n);
    });
    anda(el); el.classList.add('dividido');
  };
  const titulos = $$('.ep-cab h2, .ep-cta h2, #visualizador .c3d h2', raiz);
  titulos.forEach((t) => { t.removeAttribute('data-rv'); dividir(t); });
  /* risco SVG sob o cabeçalho de cada seção */
  const NS = 'http://www.w3.org/2000/svg';
  const riscos = $$('.ep-cab', raiz).map((cab) => { const sv = document.createElementNS(NS, 'svg'); sv.setAttribute('class', 'ep-risco'); sv.setAttribute('viewBox', '0 0 400 12'); sv.setAttribute('aria-hidden', 'true'); const p = document.createElementNS(NS, 'path'); p.setAttribute('pathLength', '1'); p.setAttribute('d', 'M2 6H150L162 2H398'); sv.appendChild(p); cab.appendChild(sv); return p; });
  if (M && !reduz) {
    raiz.classList.add('ep-js');
    M.inView(titulos, (el) => { el.classList.add('ok'); M.animate($$('.hv-w > span', el), { transform: ['translateY(112%) rotate(5deg)', 'translateY(0%) rotate(0deg)'] }, { duration: .95, ease: [0.16, 1, 0.3, 1], delay: M.stagger(.055) }); }, { margin: '0px 0px -10% 0px' });
    if (A) riscos.forEach((p) => { p.style.strokeDashoffset = '1'; M.inView(p.ownerSVGElement, () => { try { A.animate(p, { strokeDashoffset: [1, 0], duration: 1500, ease: 'inOutQuart' }); } catch (e) { p.style.strokeDashoffset = '0'; } }, { margin: '0px 0px -5% 0px' }); });
    /* aurora de cada seção desliza com a rolagem */
    if (M.scroll) $$('.ep-sec', raiz).forEach((s) => { if (s.classList.contains('ep-hero')) return; try { M.scroll((p) => s.style.setProperty('--par', ((p - .5) * -110).toFixed(1) + 'px'), { target: s, offset: ['start end', 'end start'] }); } catch (e) {} });
  }
}

/* ---------- revelar ao rolar (Motion) ---------- */
if (M && !reduz) {
  const itens = $$('[data-rv]', raiz);
  itens.forEach((el) => { el.style.transform = 'translateY(42px) scale(.96)'; el.style.filter = 'blur(8px)'; });
  const vistos = new Map();
  M.inView(itens, (el) => {
    const irmaos = [...el.parentElement.children].filter((x) => x.hasAttribute('data-rv')), i = Math.max(0, irmaos.indexOf(el));
    M.animate(el, { opacity: 1, transform: 'translateY(0px) scale(1)', filter: 'blur(0px)' }, { duration: 0.9, delay: Math.min(i, 8) * 0.08, ease: [0.16, 1, 0.3, 1] });
  }, { margin: '0px 0px -8% 0px' });
  /* trilha entre os passos */
  const trilha = $('.ep-linha'); if (trilha) { trilha.style.clipPath = 'inset(0 100% 0 0)'; M.inView(trilha, () => { M.animate(trilha, { clipPath: ['inset(0 100% 0 0)', 'inset(0 0% 0 0)'] }, { duration: 1.6, ease: [0.22, 1, 0.36, 1] }); }); }
}

/* ---------- contadores (anime.js) ---------- */
{
  const alvos = $$('[data-conta]', raiz).filter((e) => !e.classList.contains('ep-big') || true);
  const roda = (el) => {
    const fim = Number(el.dataset.conta) || 0, suf = el.dataset.suf || '';
    if (!A || reduz) { el.textContent = fim + suf; return; }
    const o = { v: 0 }; A.animate(o, { v: fim, duration: 1800, ease: 'outExpo', onUpdate: () => { el.textContent = Math.round(o.v) + suf; } });
  };
  if (M && !reduz) M.inView(alvos, (el) => { roda(el); }); else alvos.forEach(roda);
}

/* ---------- pins do hero flutuando (anime.js) ---------- */
if (A && !reduz) A.animate('.ep-pin', { translateY: [-6, 6], duration: 2600, delay: A.stagger(380), alternate: true, loop: true, ease: 'inOutSine' });

/* ---------- FAQ animado (Motion) ---------- */
$$('#ep-faq details').forEach((d) => {
  const resp = $('.resp', d), sum = $('summary', d);
  sum.addEventListener('click', (ev) => {
    if (!M || reduz) return; ev.preventDefault();
    if (d.open) { M.animate(resp, { height: [resp.offsetHeight + 'px', '0px'] }, { duration: 0.35, ease: 'easeInOut' }).finished.then(() => { d.open = false; resp.style.height = ''; }); }
    else { d.open = true; const alt = resp.scrollHeight; M.animate(resp, { height: ['0px', alt + 'px'] }, { duration: 0.4, ease: [0.22, 1, 0.36, 1] }).finished.then(() => { resp.style.height = ''; }); }
  });
});

/* ---------- menu fixo: barra de progresso (Motion) e seção ativa ---------- */
{
  const barra = $('#ep-prog');
  if (M && barra && !reduz && M.scroll) { try { M.scroll(M.animate(barra, { scaleX: [0, 1] }, { ease: 'linear' })); } catch (e) {} }
  else if (barra) { addEventListener('scroll', () => { const h = document.documentElement; barra.style.transform = 'scaleX(' + Math.min(1, h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) + ')'; }, { passive: true }); }
  const links = $$('.ep-nav nav a');
  /* todas as seções são observadas: as que não têm item próprio no menu acendem o item do assunto mais próximo (ou nenhum) */
  const GRUPO = { giro: 'visualizador', partes: 'visualizador', comparativo: 'visualizador', recursos: 'como', compra: 'como' };
  const alvos = $$('section[id]', raiz).filter((s) => s.id !== 'c3d');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; const id = '#' + (GRUPO[e.target.id] || e.target.id); links.forEach((a) => { const on = a.getAttribute('href') === id; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); }), { rootMargin: '-45% 0px -50% 0px' });
    alvos.forEach((s) => io.observe(s));
  }
}

/* ---------- visualizador: carrega perto da tela, esconde a gaveta fora dela, abre links antigos ---------- */
{
  const sec = $('#visualizador');
  if ('IntersectionObserver' in window && sec) {
    new IntersectionObserver((es) => { if (es[0].isIntersecting) carregarViewer().catch(() => {}); }, { rootMargin: '700px 0px' }).observe(sec);
    const marca = () => { const c = $('.c3d'); if (!c) { setTimeout(marca, 800); return; } new IntersectionObserver((es) => c.classList.toggle('ep-fora', !es[0].isIntersecting), { threshold: 0.05 }).observe(c); };
    marca();
  } else carregarViewer().catch(() => {});
  /* links antigos de /3d-carros/?carro=...&parte=... agora apontam para esta pagina */
  if (/[?&](carro|parte)=/.test(location.search)) setTimeout(rolarAoViewer, 900);
}

/* ---------- busca rápida: peças mais procuradas (busca da própria loja: /q?keywords=) ---------- */
{
  const box = $('#ep-termos');
  if (box) box.innerHTML = ['Capô', 'Para-choque', 'Farol', 'Lanterna', 'Retrovisor', 'Roda', 'Porta', 'Parabrisa', 'Grade', 'Tampa traseira', 'Paralama', 'Maçaneta'].map((p) => '<a href="/q?keywords=' + encodeURIComponent(p) + '">' + p + '</a>').join('');
}

/* ---------- cada lado do carro: peças em 3D guiadas pela rolagem (Motion: scroll, spring, stagger) ---------- */
{
  const sec = $('#giro'), stage = $('#ep-giro-carro');
  const caps = $$('.gp-cap', sec || document), pills = $$('.gp-trilho li', sec || document), num = $('.gp-num', sec || document), numW = $('.gp-num-w', sec || document), chip = $('.gp-chip', sec || document), palco = $('.gp-palco3d', sec || document);
  if (sec && stage && caps.length && !reduz) {
    const N = caps.length;
    const CAP = [{"tipo":"farol","a":"#4cc9ff","b":"#3d7bff","passos":["lente-farol","refletor","lampada-farol"],"nomes":{"lente-farol":"Lente do farol","moldura-farol":"Moldura do farol","projetor-farol":"Projetor do farol","refletor":"Refletor do farol","lampada-farol":"Lâmpada do farol"},"nomesPasso":{"lente-farol":"Lente do farol","moldura-farol":"Moldura do farol","projetor-farol":"Projetor do farol","refletor":"Refletor do farol","lampada-farol":"Lâmpada do farol"}},{"tipo":"motor-v6","a":"#ff7a3d","b":"#ff3d6e","passos":["cabecote-v6","bobina-v6","bomba-agua-v6"],"nomes":{"coletor-admissao":"Coletor de admissão","corpo-borboleta":"Corpo de borboleta","tampa-valvulas":"Tampa de válvulas","cabecote-v6":"Cabeçote","bobina-v6":"Bobinas de ignição","bomba-agua-v6":"Bomba d’água","resfriador-v6":"Resfriador de óleo","carter-v6":"Cárter","sensor-oleo-v6":"Sensor de óleo"},"nomesPasso":{"coletor-admissao":"Coletor de admissão","corpo-borboleta":"Corpo de borboleta","tampa-valvulas":"Tampa de válvulas","cabecote-v6":"Cabeçote","bobina-v6":"Bobinas de ignição","bomba-agua-v6":"Bomba d’água","resfriador-v6":"Resfriador de óleo","carter-v6":"Cárter","sensor-oleo-v6":"Sensor de óleo"}},{"tipo":"freios","a":"#ff4d6d","b":"#ff8a4c","passos":["disco-freio","pastilha","pinca"],"nomes":{"disco-freio":"Disco de freio","pastilha":"Pastilhas de freio","pinca":"Pinça de freio","cubo-roda":"Cubo de roda","flexivel-freio":"Flexível de freio"},"nomesPasso":{"disco-freio":"Disco de freio","pastilha":"Pastilhas de freio","pinca":"Pinça de freio","cubo-roda":"Cubo de roda","flexivel-freio":"Flexível de freio"}},{"tipo":"suspensao","a":"#2fd18b","b":"#3dd6c6","passos":["amortecedor","mola","bandeja"],"nomes":{"amortecedor":"Amortecedor","mola":"Mola helicoidal","batente":"Kit batente e coifa","coxim":"Coxim do amortecedor","manga":"Manga de eixo","pivo":"Pivô de suspensão","bandeja":"Bandeja","estabilizadora":"Barra estabilizadora","bieleta":"Bieleta"},"nomesPasso":{"amortecedor":"Amortecedor","mola":"Mola helicoidal","batente":"Kit batente e coifa","coxim":"Coxim do amortecedor","manga":"Manga de eixo","pivo":"Pivô de suspensão","bandeja":"Bandeja","estabilizadora":"Barra estabilizadora","bieleta":"Bieleta"}},{"tipo":"escapamento","a":"#ffb43d","b":"#ff7a3d","passos":["catalisador","silencioso","ponteira"],"nomes":{"coletor-esc":"Coletor de escape","sonda":"Sonda lambda","catalisador":"Catalisador","flexivel-esc":"Flexível","silencioso-int":"Silencioso intermediário","silencioso":"Silencioso traseiro","ponteira":"Ponteira","coxim-esc":"Coxim do escapamento"},"nomesPasso":{"coletor-esc":"Coletor de escape","sonda":"Sonda lambda","catalisador":"Catalisador","flexivel-esc":"Flexível","silencioso-int":"Silencioso intermediário","silencioso":"Silencioso traseiro","ponteira":"Ponteira","coxim-esc":"Coxim do escapamento"}},{"tipo":"alternador","a":"#a06bff","b":"#3d7bff","passos":["estator","rotor-alt","regulador"],"nomes":{"carcaca-alt":"Carcaça","estator":"Estator","rotor-alt":"Rotor","polia-alt":"Polia","regulador":"Regulador de voltagem","retificador":"Ponte retificadora","escovas":"Porta-escovas"},"nomesPasso":{"carcaca-alt":"Carcaça","estator":"Estator","rotor-alt":"Rotor","polia-alt":"Polia","regulador":"Regulador de voltagem","retificador":"Ponte retificadora","escovas":"Porta-escovas"}}];
    const estreito = () => innerWidth < 760, leve = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 700;
    const anim = (el, kf, op) => {
      if (!el || (el.length === 0)) return;
      if (M && M.animate) { try { return M.animate(el, kf, op); } catch (e) {} }
      const fim = {}; Object.keys(kf).forEach((k) => { const v = kf[k]; fim[k] = Array.isArray(v) ? v[v.length - 1] : v; });
      (el.length != null ? [...el] : [el]).forEach((x) => Object.assign(x.style, fim));
    };
    const esc = (n) => (M && M.stagger ? M.stagger(n) : 0);
    /* título dividido em letras para a entrada */
    caps.forEach((c) => { const t = $('.gp-tit', c), tx = t.textContent; t.setAttribute('aria-label', tx); t.textContent = ''; [...tx].forEach((ch) => { const s = document.createElement('span'); s.className = 'gp-l'; s.setAttribute('aria-hidden', 'true'); s.textContent = ch; t.appendChild(s); }); });

    let ativo = -1, hl = -2, inst = null, cena = null, seqM = 0, modP = null, explodido = false, tLoc = 0, visivel = false;
    const modulo = () => modP || (modP = import(new URL('./maquinas3d.js', import.meta.url).href));
    const nomeDe = (c, k) => (k ? (c.nomes[k] || k) : 'Peças separadas');
    /* anime.js: texto que "embaralha" até resolver */
    const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789';
    const embaralha = (el, texto) => {
      const tk = (el._tk = (el._tk || 0) + 1);
      if (!A) { el.textContent = texto; return; }
      const o = { p: 0 };
      try {
        A.animate(o, { p: 1, duration: 650, ease: 'linear', onUpdate: () => {
          if (el._tk !== tk) return;
          const n = Math.floor(o.p * texto.length); let s = texto.slice(0, n);
          for (let q = n; q < texto.length; q++) s += texto[q] === ' ' ? ' ' : ABC[(Math.random() * ABC.length) | 0];
          el.textContent = s;
        }, onComplete: () => { if (el._tk === tk) el.textContent = texto; } });
      } catch (e) { el.textContent = texto; }
    };
    const chipTexto = (c, k) => { const b = $('b', chip); if (!b) return; embaralha(b, nomeDe(c, k)); anim(chip, { transform: ['scale(.94)', 'scale(1)'] }, { duration: .35, ease: 'easeOut' }); };
    /* anime.js: rajada de faíscas na cor do capítulo */
    const fxBox = $('.gp-fx', sec), moldura = $('.gp-moldura rect', sec);
    const rajada = (cor) => {
      if (!A || !fxBox) return;
      const ps = [], fr = document.createDocumentFragment();
      for (let q = 0; q < 24; q++) { const d = document.createElement('i'); d.style.background = cor; d.style.color = cor; fr.appendChild(d); ps.push(d); }
      fxBox.appendChild(fr);
      try { A.animate(ps, { translateX: () => (Math.random() - .5) * 560, translateY: () => (Math.random() - .5) * 380, scale: [1.5, 0], opacity: [1, 0], duration: 1100, delay: A.stagger(14, { from: 'center' }), ease: 'outExpo', onComplete: () => ps.forEach((p) => p.remove()) }); } catch (e) { ps.forEach((p) => p.remove()); }
    };
    /* anime.js: timeline de entrada do capítulo (linha do rótulo + moldura SVG se desenhando) */
    const entradaTl = (el) => {
      if (!A || !A.createTimeline) return;
      try {
        const linha = $('.gp-reg i', el), tl = A.createTimeline({ defaults: { ease: 'outExpo' } });
        if (linha) tl.add(linha, { scaleX: [0, 1], duration: 900 }, 0);
        if (moldura) tl.add(moldura, { strokeDashoffset: [1, 0], duration: 1500, ease: 'inOutQuart' }, 0);
      } catch (e) {}
    };
    /* anime.js: contador do capítulo (01 → 02 ...) */
    const contar = (de, para) => {
      if (!num) return; const pad = (n) => String(n).padStart(2, '0');
      if (!A || de < 0) { num.textContent = pad(para + 1); return; }
      const o = { v: de + 1 };
      try { A.animate(o, { v: para + 1, duration: 800, ease: 'outExpo', onUpdate: () => { num.textContent = pad(Math.round(o.v)); } }); } catch (e) { num.textContent = pad(para + 1); }
    };

    const montar = async (i) => {
      const meu = ++seqM, c = CAP[i], velha = cena, instVelha = inst;
      inst = null; cena = null; hl = -2; explodido = false;
      if (velha) { anim(velha, { opacity: [1, 0], transform: ['scale(1)', 'scale(1.07)'], filter: ['blur(0px)', 'blur(10px)'] }, { duration: .38, ease: 'easeIn' }); setTimeout(() => { try { instVelha && instVelha.destruir(); } catch (e) {} velha.remove(); }, 420); }
      const div = document.createElement('div'); div.className = 'gp-cena'; div.style.opacity = '0'; stage.appendChild(div); cena = div;
      try {
        const mod = await modulo(); if (meu !== seqM) { div.remove(); return; }
        const mapa = {}; Object.keys(c.nomes).forEach((k) => { mapa[k] = { nome: c.nomes[k] }; });
        const nova = mod.montarMaquina(div, c.tipo, { qualidade: leve ? 'leve' : 'alta', rotulos: mapa, rotulosLigados: !estreito(), atraso: 1e9 });
        if (meu !== seqM) { try { nova.destruir(); } catch (e) {} div.remove(); return; }
        inst = nova;
        anim(div, { opacity: [0, 1], transform: ['scale(.9)', 'scale(1)'], filter: ['blur(14px)', 'blur(0px)'] }, { duration: .9, ease: [0.16, 1, 0.3, 1] });
        aplica(true);
      } catch (e) { div.remove(); track('ep_giro_erro', { tipo: c.tipo }); }
    };

    let ultimo = -1;
    const entrar = (i) => {
      const c = CAP[i], el = caps[i], ant = ultimo; ultimo = i;
      caps.forEach((x, n) => x.classList.toggle('on', n === i));
      pills.forEach((x, n) => { x.classList.toggle('on', n === i); x.classList.toggle('ok', n < i); });
      sec.style.setProperty('--gp-a', c.a); sec.style.setProperty('--gp-b', c.b);
      anim($$('.gp-l', el), { opacity: [0, 1], transform: ['translateY(44px) rotate(7deg)', 'translateY(0px) rotate(0deg)'], filter: ['blur(12px)', 'blur(0px)'] }, { duration: .75, ease: [0.16, 1, 0.3, 1], delay: esc(.032) });
      anim($$('.gp-reg, .gp-desc, .gp-link', el), { opacity: [0, 1], transform: ['translateY(18px)', 'translateY(0px)'] }, { duration: .6, ease: 'easeOut', delay: esc(.09) });
      anim($$('.gp-pecas li', el), { opacity: [0, 1], transform: ['translateY(14px) scale(.9)', 'translateY(0px) scale(1)'] }, { duration: .5, ease: 'easeOut', delay: esc(.07) });
      contar(ant, i); entradaTl(el); setTimeout(() => rajada(c.a), 260);
      if (num) { anim(num, { opacity: [0, .55], transform: ['translateY(60px) scale(.88)', 'translateY(0px) scale(1)'], filter: ['blur(10px)', 'blur(0px)'] }, { duration: .9, ease: [0.16, 1, 0.3, 1] }); }
      chipTexto(c, null);
      montar(i);
      track('ep_giro_passo', { passo: i, parte: c.tipo });
    };

    const aplica = (forca) => {
      if (!inst || ativo < 0) return;
      const c = CAP[ativo], quer = tLoc > .2;
      if (forca || quer !== explodido) { explodido = quer; try { inst.explodir(quer); } catch (e) {} }
      let k = -1; if (tLoc > .42) k = Math.min(c.passos.length - 1, Math.floor((tLoc - .42) / (.58 / c.passos.length)));
      if (forca || k !== hl) {
        hl = k;
        try { inst.selecionar(k >= 0 ? c.passos[k] : null); } catch (e) {}
        $$('.gp-pecas li', caps[ativo]).forEach((li) => li.classList.toggle('hl', k >= 0 && li.dataset.k === c.passos[k]));
        chipTexto(c, k >= 0 ? c.passos[k] : null);
      }
    };

    const prog = () => { const r = sec.getBoundingClientRect(), tot = Math.max(1, sec.offsetHeight - innerHeight); return Math.min(1, Math.max(0, -r.top / tot)); };
    let pAtual = 0;
    const aoRolar = (p) => {
      pAtual = p; if (!visivel) return;
      const f = Math.min(N - 1e-6, Math.max(0, p * N)), i = Math.floor(f); tLoc = f - i;
      if (i !== ativo) { ativo = i; entrar(i); }
      aplica(false);
      pills[i].style.setProperty('--t', tLoc.toFixed(3));
      if (numW) numW.style.setProperty('--py', ((0.5 - p) * 40).toFixed(1) + 'px');
    };
    if (M && M.scroll) { try { M.scroll((p) => aoRolar(typeof p === 'number' ? p : 0), { target: sec, offset: ['start start', 'end end'] }); } catch (e) { addEventListener('scroll', () => aoRolar(prog()), { passive: true }); } }
    else addEventListener('scroll', () => aoRolar(prog()), { passive: true });
    if ('IntersectionObserver' in window) new IntersectionObserver((es) => { visivel = es[0].isIntersecting; if (visivel) aoRolar(prog()); }, { rootMargin: '500px 0px' }).observe(sec); else { visivel = true; aoRolar(prog()); }

    /* trilho: clique leva ao capítulo */
    pills.forEach((li, n) => { const b = $('button', li); if (b) b.addEventListener('click', () => { const topo = sec.getBoundingClientRect().top + scrollY + ((n + .55) / N) * (sec.offsetHeight - innerHeight); scrollTo({ top: topo, behavior: 'smooth' }); }); });

    /* inclinação suave do palco com o mouse (só com ponteiro fino) */
    if (palco && M && matchMedia('(hover: hover) and (pointer: fine)').matches) {
      let aguarda = false;
      palco.addEventListener('pointermove', (e) => {
        if (aguarda) return; aguarda = true;
        requestAnimationFrame(() => { aguarda = false; const r = palco.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; anim(stage, { transform: 'perspective(1100px) rotateY(' + (x * 9).toFixed(2) + 'deg) rotateX(' + (-y * 7).toFixed(2) + 'deg)' }, { duration: .6, ease: 'easeOut' }); });
      });
      palco.addEventListener('pointerleave', () => anim(stage, { transform: 'perspective(1100px) rotateY(0deg) rotateX(0deg)' }, { duration: .8, ease: 'easeOut' }));
    }
  }
}

/* ---------- vitrine: produtos reais da loja (le a pagina de resultados da busca, como o visualizador faz) ---------- */
{
  const sec = $('#vitrine'), tabs = $('#ep-vtabs'), grid = $('#ep-vgrid'), mais = $('#ep-vmais');
  const TERMOS = ['Capô', 'Farol', 'Para-choque', 'Retrovisor', 'Roda', 'Lanterna'];
  const cacheV = {};
  const buscaProdutos = async (q) => {
    if (cacheV[q]) return cacheV[q];
    const r = await fetch('/q?keywords=' + encodeURIComponent(q), { credentials: 'same-origin' });
    if (!r.ok) throw new Error('http-' + r.status);
    const buf = await r.arrayBuffer(); let html;
    try { html = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { html = new TextDecoder('windows-1252').decode(buf); }
    const d = new DOMParser().parseFromString(html, 'text/html');
    const tx = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : '');
    const img = (e) => { const i = e && e.querySelector('img'); return i ? (i.getAttribute('data-src') || i.getAttribute('src') || '') : ''; };
    const lista = [...d.querySelectorAll('article.isb-card')].slice(0, 8).map((c) => {
      const a = c.querySelector('a.isb-card__name') || c.querySelector('a[href]'); if (!a) return null;
      return { nome: tx(a), url: a.getAttribute('href') || '', img: img(c), preco: tx(c.querySelector('.isb-price__now')), de: tx(c.querySelector('.isb-price s, .isb-price del, .isb-price__old, .isb-price__was')) };
    }).filter(Boolean);
    cacheV[q] = lista; return lista;
  };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const mostra = async (q, btn) => {
    $$('button', tabs).forEach((b) => b.setAttribute('aria-selected', String(b === btn)));
    mais.href = '/q?keywords=' + encodeURIComponent(q);
    grid.innerHTML = '<div class="ep-sk"></div>'.repeat(4);
    try {
      const lista = await buscaProdutos(q);
      if (!lista.length) { grid.innerHTML = '<p class="ep-vvazio">Nenhum produto encontrado agora para "' + esc(q) + '". Veja todas as peças na loja.</p>'; return; }
      grid.innerHTML = lista.map((p) => '<a class="ep-prod" href="' + esc(p.url) + '" data-termo="' + esc(q) + '">' + (p.img ? '<img loading="lazy" alt="' + esc(p.nome) + '" src="' + esc(p.img) + '" data-orig="' + esc(p.img.replace(/thumb_d+-d+-/, '')) + '">' : '') + '<div><b>' + esc(p.nome) + '</b><p>' + (p.de ? '<s>' + esc(p.de) + '</s>' : '') + '<span>' + esc(p.preco) + '</span></p></div></a>').join('');
      /* miniaturas do tema sao criadas sob demanda: tenta o gerador do tema (createThumb) e, se falhar, usa a imagem original */
      $$('.ep-prod img', grid).forEach((im) => {
        im.addEventListener('error', () => {
          if (!im.dataset.t1 && typeof window.createThumb === 'function') { im.dataset.t1 = '1'; try { window.createThumb(im); return; } catch (e) {} }
          if (!im.dataset.t2 && im.dataset.orig && im.src !== im.dataset.orig) { im.dataset.t2 = '1'; im.src = im.dataset.orig; return; }
          im.style.visibility = 'hidden';
        });
        if (im.complete && im.naturalWidth === 0) im.dispatchEvent(new Event('error'));
      });
      if (A && !reduz) A.animate($$('.ep-prod', grid), { opacity: [0, 1], translateY: [20, 0], delay: A.stagger(60), duration: 600, ease: 'outExpo' });
    } catch (e) { grid.innerHTML = '<p class="ep-vvazio">Não foi possível carregar os produtos agora. <a href="/q?keywords=' + encodeURIComponent(q) + '">Ver na loja</a>.</p>'; }
  };
  if (sec && tabs) {
    tabs.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) return; track('ep_vitrine_aba', { termo: b.dataset.q }); mostra(b.dataset.q, b); });
    grid.addEventListener('click', (ev) => { const a = ev.target.closest('a.ep-prod'); if (a) track('ep_vitrine_produto', { termo: a.dataset.termo, url: a.getAttribute('href') }); });
    const primeira = async () => {
      /* testa todos os termos e mostra so as abas que têm produto */
      const res = await Promise.all(TERMOS.map((q) => buscaProdutos(q).then((l) => l.length).catch(() => 0)));
      const com = TERMOS.filter((q, i) => res[i] > 0);
      if (!com.length) { sec.hidden = true; return; }
      tabs.innerHTML = com.map((q, i) => '<button type="button" role="tab" data-q="' + q + '" aria-selected="' + (i === 0) + '">' + q + '</button>').join('');
      sec.hidden = false; mostra(com[0], tabs.firstElementChild);
    };
    if ('IntersectionObserver' in window) { const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { io.disconnect(); primeira(); } }, { rootMargin: '500px 0px' }); io.observe(sec.hidden ? $('#modelos') : sec); } else primeira();
  }
}

/* ---------- medição: busca rápida, FAQ, seções vistas ---------- */
{
  const bq = $('.ep-bq'); if (bq) bq.addEventListener('submit', () => track('ep_busca_rapida', { termo: (bq.querySelector('input').value || '').slice(0, 60) }));
  const tm = $('#ep-termos'); if (tm) tm.addEventListener('click', (ev) => { const a = ev.target.closest('a'); if (a) track('ep_termo', { termo: a.textContent }); });
  $$('#ep-faq details').forEach((d) => d.addEventListener('toggle', () => { if (d.open) track('ep_faq', { pergunta: (d.querySelector('summary').textContent || '').slice(0, 80) }); }));
  if ('IntersectionObserver' in window) {
    const vistas = new Set(), io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && !vistas.has(e.target.id)) { vistas.add(e.target.id); track('ep_secao', { secao: e.target.id }); } }), { threshold: 0.35 });
    ['como', 'giro', 'checagens', 'comparativo', 'partes', 'modelos', 'vitrine', 'busca-rapida', 'confianca', 'visualizador', 'faq'].forEach((id) => { const s = document.getElementById(id); if (s) io.observe(s); });
  }
}

/* ---------- blocos extras (Tabela FIPE, catálogo, revisão, luzes, tipos de peça) ---------- */
window.__ep = { $, $$, carros, CAT, A, reduz, track, norm, abrirNoViewer };
import(new URL('./extras.js', import.meta.url).href).catch((e) => { console.warn('extras.js não carregou', e); });
