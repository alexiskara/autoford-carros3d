/* Endereço do catálogo (cars.json) e dos arquivos .glb. No ambiente local de testes, window.C3D_BASE substitui este valor. */
/* Configuração da loja (loja.config.json): identidade, plataforma, catálogo e veículos.
   window.APC_CONFIG (objeto ou endereço do .json) substitui o arquivo padrão que fica ao lado deste script. */
const CFG_URL_PADRAO = new URL('./loja.config.json', import.meta.url).href;
async function carregarConfig() {
  let c = window.APC_CONFIG, url = CFG_URL_PADRAO;
  try {
    if (typeof c === 'string') { url = new URL(c, location.href).href; c = await (await fetch(url)).json(); }
    else if (!c) { const r = await fetch(url); c = r.ok ? await r.json() : {}; }
  } catch (e) { c = {}; }
  c = c || {};
  return { url: url, cfg: Object.assign({ plataforma: 'iset', base: '', catalogo: '', veiculos: 'cars.json', carrosVisiveis: null, buscaUrl: '', moeda: 'BRL' }, c, { loja: Object.assign({ nome: '', whatsapp: '', pagina3d: '' }, c.loja || {}) }) };
}
const { url: CFG_URL, cfg: CFG } = await carregarConfig();
const relCfg = (u) => (u ? new URL(u, CFG_URL).href : '');
const BASE = (typeof window.C3D_BASE === 'string') ? window.C3D_BASE : (CFG.base ? relCfg(CFG.base).replace(/\/$/, '') : 'https://cdn.jsdelivr.net/gh/alexiskara/autoford-carros3d@303be88198918db7d067f38803c188f3d0642c7d');
const ZONAS = {
  'capo': { nome: 'Capô', termo: 'capô', cam: [0, 52, 70] },
  'parachoque-d': { nome: 'Para-choque dianteiro', termo: 'para-choque dianteiro', cam: [0, 78, 75] },
  'farol': { nome: 'Faróis', termo: 'farol', cam: [35, 78, 70] },
  'parabrisa': { nome: 'Parabrisa', termo: 'parabrisa', cam: [0, 60, 80] },
  'teto': { nome: 'Teto', termo: 'teto', cam: [0, 25, 95] },
  'portas': { nome: 'Portas', termo: 'porta', cam: [90, 80, 85] },
  'retrovisor': { nome: 'Retrovisores', termo: 'retrovisor', cam: [70, 75, 60] },
  'rodas': { nome: 'Rodas', termo: 'roda', cam: [90, 85, 65] },
  'portamalas': { nome: 'Porta-malas', termo: 'tampa traseira', cam: [180, 55, 75] },
  'lanterna': { nome: 'Lanternas', termo: 'lanterna', cam: [180, 78, 70] },
  'parachoque-t': { nome: 'Para-choque traseiro', termo: 'para-choque traseiro', cam: [180, 80, 75] },
  /* partes mecânicas: sem destaque no 3D, só enquadram a câmera e buscam o termo na loja */
  'motor': { nome: 'Motor', termo: 'motor', cam: [0, 52, 70] },
  'radiador': { nome: 'Radiador', termo: 'radiador', cam: [0, 70, 72] },
  'cambio': { nome: 'Câmbio', termo: 'câmbio', cam: [30, 85, 80] },
  'suspensao': { nome: 'Suspensão', termo: 'suspensão', cam: [90, 85, 65] },
  'freios': { nome: 'Freios', termo: 'freio', cam: [90, 85, 65] },
  'escapamento': { nome: 'Escapamento', termo: 'escapamento', cam: [180, 85, 75] },
  'embreagem': { nome: 'Embreagem', termo: 'embreagem', cam: [0, 75, 75] },
  'turbo': { nome: 'Turbo', termo: 'turbina', cam: [0, 52, 70] },
  'alternador': { nome: 'Alternador', termo: 'alternador', cam: [0, 52, 70] },
  'bateria': { nome: 'Bateria', termo: 'bateria', cam: [0, 52, 70] },
  'partida': { nome: 'Motor de partida', termo: 'motor de partida', cam: [0, 52, 70] },
  'bomba-comb': { nome: 'Bomba de combustível', termo: 'bomba de combustível', cam: [0, 52, 70] },
  'direcao': { nome: 'Direção', termo: 'caixa de direção', cam: [0, 52, 70] },
  'limpador': { nome: 'Limpador de parabrisa', termo: 'limpador parabrisa', cam: [0, 60, 80] },
  'distribuicao': { nome: 'Kit de distribuição', termo: 'kit de distribuição', cam: [0, 52, 70] },
  'motor-v6': { nome: 'Motor V6 (3.6) explodido', termo: 'motor v6', cam: [0, 52, 70] },
  'arrefecimento': { nome: 'Arrefecimento animado', termo: 'arrefecimento', cam: [0, 52, 70] },
  'lift': { nome: 'Kit lift antes/depois', termo: 'kit lift', cam: [0, 52, 70] },
  'corte-termostato': { nome: 'Termostato em corte', termo: 'válvula termostática', cam: [0, 52, 70] },
  'corte-borboleta': { nome: 'Borboleta em corte', termo: 'corpo de borboleta', cam: [0, 52, 70] },
  'corte-solenoide': { nome: 'Solenoide em corte', termo: 'válvula solenoide', cam: [0, 52, 70] },
  'corte-sensor-oleo': { nome: 'Sensor de óleo em corte', termo: 'sensor pressão óleo', cam: [0, 52, 70] },
  /* peças do motor: só aparecem dentro do motor 3D (clicáveis nele) e nos atalhos de "Motor" */
  'cabecote': { nome: 'Cabeçote', termo: 'cabeçote', cam: [0, 52, 70], oculta: 1 },
  'valvulas': { nome: 'Válvulas', termo: 'válvula', cam: [0, 52, 70], oculta: 1 },
  'comando': { nome: 'Comando de válvulas', termo: 'comando de válvulas', cam: [0, 52, 70], oculta: 1 },
  'pistao': { nome: 'Pistão e bielas', termo: 'pistão', cam: [0, 52, 70], oculta: 1 },
  'virabrequim': { nome: 'Virabrequim', termo: 'virabrequim', cam: [0, 52, 70], oculta: 1 },
  'volante': { nome: 'Volante do motor', termo: 'volante', cam: [0, 52, 70], oculta: 1 },
  'correia': { nome: 'Correia e polias', termo: 'correia dentada', cam: [0, 52, 70], oculta: 1 },
  'vela': { nome: 'Velas', termo: 'vela', cam: [0, 52, 70], oculta: 1 },
  'coletor': { nome: 'Coletor de escape', termo: 'coletor escape', cam: [0, 52, 70], oculta: 1 },
  'carter': { nome: 'Cárter', termo: 'carter', cam: [0, 52, 70], oculta: 1 },
  'bloco': { nome: 'Bloco do motor', termo: 'bloco motor', cam: [0, 52, 70], oculta: 1 },
  'junta': { nome: 'Junta do cabeçote', termo: 'junta cabeçote', cam: [0, 52, 70], oculta: 1 },
  'bomba-agua': { nome: "Bomba d'água", termo: "bomba d'agua", cam: [0, 52, 70], oculta: 1 },
  'filtro-oleo': { nome: 'Filtro de óleo', termo: 'filtro de oleo', cam: [0, 52, 70], oculta: 1 }
};
/* Motor 3D (teardown), carregado só quando alguém escolhe "Motor". window.C3D_MOTOR_JS substitui o endereço em testes locais. */
const MOTOR_JS = (typeof window.C3D_MOTOR_JS === 'string') ? window.C3D_MOTOR_JS : new URL('./motor3d.js', import.meta.url).href;
const MAQUINAS_JS = (typeof window.C3D_MAQUINAS_JS === 'string') ? window.C3D_MAQUINAS_JS : new URL('./maquinas3d.js', import.meta.url).href;
/* Carros exibidos no seletor (ids do cars.json). Vazio = mostra todos. */
const CARROS_EXEMPLO = ['chevrolet-onix'];
const CORES = [['Original', null], ['Branco', [.9, .9, .88]], ['Prata', [.56, .59, .63]], ['Preto', [.02, .02, .025]], ['Vermelho', [.62, .0, .03]], ['Azul', [.02, .12, .52]], ['Verde', [.0, .26, .11]], ['Amarelo', [.96, .66, .0]]];
const TETA = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 };
const PLACA_API = '';
const WHATSAPP = String(CFG.loja.whatsapp || '').replace(/\D/g, '') || zapLoja();
const $ = (id) => document.getElementById(id);
const semAcento = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const semHifen = (t) => t.replace(/-/g, '');
const SESSAO = (function () { try { let v = sessionStorage.getItem('apc_sessao'); if (!v) { v = Math.random().toString(36).slice(2, 10); sessionStorage.setItem('apc_sessao', v); } return v; } catch (e) { return 'anon'; } })();
function track(nome, dados) {
  try {
    const d = Object.assign({ event: nome }, dados || {});
    (window.dataLayer = window.dataLayer || []).push(d);
    if (typeof window.gtag === 'function') window.gtag('event', nome, dados || {});
    if (typeof window.fbq === 'function') window.fbq('trackCustom', nome, dados || {});
    const an = CFG.analytics;
    if (an && an.endpoint) {
      const corpo = JSON.stringify(Object.assign({ t: new Date().toISOString(), ev: nome, loja: CFG.loja.nome || '', s: SESSAO, token: an.token || '' }, dados || {}));
      if (navigator.sendBeacon) navigator.sendBeacon(an.endpoint, new Blob([corpo], { type: 'text/plain;charset=UTF-8' }));
      else fetch(an.endpoint, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: corpo, keepalive: true }).catch(() => {});
    }
  } catch (e) {}
}
function setAnoSel() { $('c3d-ano').value = ano || 'todos'; }
function guardar(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
function ler(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function faixaAno(nome) {
  const f = (x) => { x = +x; return x < 100 ? (x > 40 ? 1900 + x : 2000 + x) : x; };
  const m = nome.match(/\b((?:19|20)\d{2}|\d{2})\s*(?:a|à|ao|até|-|\/)\s*((?:19|20)\d{2}|\d{2})\b/i);
  if (m) return [f(m[1]), f(m[2])];
  const u = nome.match(/\b(?:19|20)\d{2}\b/);
  return u ? [+u[0], +u[0]] : null;
}
function numPreco(t) { const m = String(t || '').replace(/\./g, '').match(/(\d+),(\d{2})/); return m ? parseFloat(m[1] + '.' + m[2]) : null; }
function sincronizarUrl(parte) {
  try {
    const u = new URL(location.href);
    if (atual) u.searchParams.set('carro', atual.id);
    if (parte) u.searchParams.set('parte', parte); else u.searchParams.delete('parte');
    if (ano) u.searchParams.set('ano', ano); else u.searchParams.delete('ano');
    history.replaceState(null, '', u.toString());
  } catch (e) {}
  atualizarCompartilhar();
}
function atualizarCompartilhar() {
  if (!atual) return;
  const t = 'Veja as peças para ' + atual.brand + ' ' + atual.model + (zonaAtual ? ' (' + ZONAS[zonaAtual].nome + ')' : '') + ': ' + location.href;
  $('c3d-zap').href = 'https://wa.me/?text=' + encodeURIComponent(t);
}
const mv = $('c3d-mv');
const seguro = (u) => typeof u === 'string' && /^(https?:\/\/|\/)/.test(u);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const reduz = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let carros = [], atual = null, zonaAtual = null, seq = 0, arrasto = null, ano = ''; /* ano do veículo desativado: o seletor foi removido e o ano nunca filtra a busca */
const cache = {};

let MOTION = null;
try { MOTION = await import('https://cdn.jsdelivr.net/npm/motion@12.43.0/+esm'); } catch (e) { MOTION = null; }
await customElements.whenDefined('model-viewer');
customElements.get('model-viewer').meshoptDecoderLocation = 'https://cdn.jsdelivr.net/npm/meshoptimizer@0.22.0/meshopt_decoder.js';
if (reduz) mv.removeAttribute('auto-rotate');

/* Configuração da busca da loja (API de sugestões do tema; no ambiente local usa window.C3D_API) */
function apiBusca() {
  const w = document.querySelector('.isb-header__search[data-sug-url]');
  if (w) return { url: w.getAttribute('data-sug-url'), token: w.getAttribute('data-sug-token') || '' };
  return window.C3D_API || null;
}
function urlBusca(q) {
  const padrao = { shopify: '/search?q={q}', woocommerce: '/?s={q}&post_type=product' }[CFG.plataforma];
  const padraoBusca = CFG.buscaUrl || padrao;
  if (padraoBusca) return padraoBusca.replace('{q}', encodeURIComponent(q));
  const f = document.getElementById('frmbusca');
  const base = (f && f.getAttribute('action')) || '/q';
  return base + (base.indexOf('?') >= 0 ? '&' : '?') + 'keywords=' + encodeURIComponent(q);
}
/* Busca normal da loja: lê a página de resultados (lista de cards) ou a página do produto, quando há um único resultado */
async function buscarHTML(q) {
  const r = await fetch(urlBusca(q), { credentials: 'same-origin' });
  if (!r.ok) throw new Error('http-' + r.status);
  const buf = await r.arrayBuffer(); let html;
  try { html = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { html = new TextDecoder('windows-1252').decode(buf); }
  const d = new DOMParser().parseFromString(html, 'text/html');
  const txt = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : '');
  const imgDe = (e) => { const i = e && e.querySelector('img'); if (!i) return ''; return i.getAttribute('data-src') || i.getAttribute('src') || ''; };
  const caminho = new URL(r.url, location.href).pathname;
  if (d.querySelector('.isb-empty')) return [];
  if (r.redirected && !/\/q\/?$/.test(caminho)) {
    const nome = txt(d.querySelector('h1'));
    if (!nome) return [];
    const og = d.querySelector('meta[property="og:image"]');
    return [{ nome: nome, url: caminho, img: (og && og.getAttribute('content')) || imgDe(d.querySelector('main,article,body')), preco: txt(d.querySelector('.isb-price__now')), preco_de: txt(d.querySelector('.isb-price s, .isb-price del, .isb-price__old, .isb-price__was')) }];
  }
  return [...d.querySelectorAll('article.isb-card')].slice(0, 12).map((c) => {
    const a = c.querySelector('a.isb-card__name') || c.querySelector('a[href]');
    if (!a) return null;
    return { nome: txt(a), url: a.getAttribute('href') || '', img: imgDe(c), preco: txt(c.querySelector('.isb-price__now')), preco_de: txt(c.querySelector('.isb-price s, .isb-price del, .isb-price__old, .isb-price__was')) };
  }).filter(Boolean);
}
async function buscarAPI(q) {
  const api = apiBusca();
  if (!api || !api.url) throw new Error('sem-api');
  const r = await fetch(api.url + '?q=' + encodeURIComponent(q) + '&n=12&min=2', { headers: { 'X-Isb-Busca': '1', 'X-Isb-Token': api.token, 'Accept': 'application/json' }, credentials: 'same-origin' });
  if (!r.ok) throw new Error('http-' + r.status);
  const d = await r.json();
  return (d && d.produtos) || [];
}
async function buscarShopify(q) {
  const r = await fetch('/search/suggest.json?q=' + encodeURIComponent(q) + '&resources[type]=product&resources[limit]=12');
  if (!r.ok) throw new Error('http-' + r.status);
  const d = await r.json(); const ps = (((d.resources || {}).results || {}).products) || [];
  return ps.map((x) => ({ nome: x.title, url: x.url, img: x.image || (x.featured_image && x.featured_image.url) || '', preco: fmtPreco(x.price) }));
}
async function buscarWoo(q) {
  const r = await fetch('/wp-json/wc/store/v1/products?search=' + encodeURIComponent(q) + '&per_page=12');
  if (!r.ok) throw new Error('http-' + r.status);
  const ps = await r.json();
  return ps.map((x) => { const pr = x.prices || {}, f = Math.pow(10, pr.currency_minor_unit == null ? 2 : pr.currency_minor_unit); return { nome: x.name, url: x.permalink, img: (x.images && x.images[0] && x.images[0].src) || '', preco: pr.price ? fmtPreco(pr.price / f) : '' }; });
}
async function buscar(q) {
  if (cache[q]) return cache[q];
  let lista;
  if (CFG.plataforma === 'shopify') lista = await buscarShopify(q);
  else if (CFG.plataforma === 'woocommerce') lista = await buscarWoo(q);
  else if (CFG.plataforma === 'generica') lista = [];
  else { try { lista = await buscarHTML(q); } catch (e) { lista = await buscarAPI(q); } }
  cache[q] = lista;
  return lista;
}

/* Catálogo */
const carregarJSON = async (u) => { try { const r = await fetch(u); return r.ok ? await r.json() : null; } catch (e) { return null; } };
const cat3d = await carregarJSON(BASE + '/' + (CFG.veiculos || 'cars.json'));
/* catalogo.json: { veiculos: [...], produtos: [...] } gerado pelo catálogo da loja (veja ferramentas/gerar-catalogo.mjs) */
const CAT = CFG.catalogo ? await carregarJSON(relCfg(CFG.catalogo)) : null;
const mapa3d = new Map(((cat3d && cat3d.cars) || []).map((c) => [c.id, c]));
/* Carroceria ilustrativa: veículo sem .glb próprio usa o modelo 3D de um carro da mesma categoria, pintado de cinza */
const GENERICOS = { hatch: 'chevrolet-onix', sedan: 'volkswagen-polo', coupe: 'volkswagen-polo', sports: 'volkswagen-polo', wagon: 'chevrolet-onix', suv: 'hyundai-creta', van: 'hyundai-creta', pickup: 'toyota-hilux' };
const NOME_CAT = { hatch: 'hatch', sedan: 'sedã', suv: 'SUV', pickup: 'picape', wagon: 'perua', coupe: 'cupê', sports: 'esportivo', van: 'van' };
function vestirGenerico(c) {
  if (c.file || !cat3d || !cat3d.cars) return c;
  const d = cat3d.cars.find((x) => x.id === (GENERICOS[c.category] || GENERICOS.hatch)); if (!d) return c;
  c.generico = true; c.base = d.id; c.file = d.file; c.frente = d.frente; c.paint = d.paint; c.credit = d.credit; return c;
}
/* veículos que o cliente escolheu na Tabela FIPE: ficam salvos no navegador (até 8) */
function limparMeu(v) {
  if (!v || typeof v !== 'object') return null;
  const s = (x, n) => String(x == null ? '' : x).replace(/[<>"]/g, '').trim().slice(0, n);
  const brand = s(v.brand, 40), model = s(v.model, 60); if (!brand || !model) return null;
  const id = /^fipe-[a-z0-9-]{3,80}$/.test(String(v.id || '')) ? String(v.id) : 'fipe-' + semAcento(brand + ' ' + model).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70);
  const an = Array.isArray(v.anos) && v.anos.length === 2 && v.anos.every((a) => a > 1950 && a < 2100) ? [Math.min(+v.anos[0], +v.anos[1]), Math.max(+v.anos[0], +v.anos[1])] : null;
  return { id: id, brand: brand, model: model, category: NOME_CAT[v.category] ? v.category : 'hatch', anos: an, motor: s(v.motor, 60), meu: true };
}
function lerMeus() { try { const l = JSON.parse(ler('apc_meus_veiculos') || '[]'); return Array.isArray(l) ? l.map(limparMeu).filter(Boolean).slice(0, 8) : []; } catch (e) { return []; } }
const listaV = [];
const doCatalogo = (v, b) => Object.assign({}, b, { id: v.id, brand: v.marca || b.brand, model: v.modelo || b.model, category: b.category || v.categoria || '', anos: v.anos || null, motor: v.motor || '', imagem: v.imagem || '', file: v.arquivo3d || b.file || '' });
{
  const catV = new Map(((CAT && CAT.veiculos) || []).map((v) => [v.id, v]));
  /* primeiro os veículos com carroceria 3D própria (na ordem do cars.json), depois os que só existem no catálogo */
  mapa3d.forEach((b, id) => { const v = catV.get(id); listaV.push(v ? doCatalogo(v, b) : b); catV.delete(id); });
  catV.forEach((v) => listaV.push(doCatalogo(v, {})));
  lerMeus().forEach((m) => { if (!listaV.some((c) => c.id === m.id)) listaV.push(m); });
}
carros = listaV.filter((c) => c.brand && c.model).map(vestirGenerico);
if (Array.isArray(CFG.carrosVisiveis) && CFG.carrosVisiveis.length) { const f = carros.filter((c) => CFG.carrosVisiveis.includes(c.id)); if (f.length) carros = f; }
const marcas = [...new Set(carros.map((c) => c.brand))];
const fmtPreco = (v) => { if (v == null || v === '') return ''; if (typeof v === 'string' && /[^\d.,-]/.test(v)) return v; const n = typeof v === 'number' ? v : parseFloat(String(v).replace(/\./g, '').replace(',', '.')); if (!isFinite(n)) return String(v); try { return n.toLocaleString('pt-BR', { style: 'currency', currency: (CAT && CAT.moeda) || CFG.moeda || 'BRL' }); } catch (e) { return String(n); } };
/* Produtos do catálogo para uma parte: respeita a compatibilidade com o veículo aberto.
   _c: 2 = serve neste veículo, 1 = universal, 0 = sem informação de compatibilidade */
function chavesDaZona(z) { return [z].concat((typeof GRUPO_CHAVES !== 'undefined' && GRUPO_CHAVES[z]) || []); }
/* garagem do cliente: veículo, ano, motor e CEP, lembrados em todas as páginas da loja */
function lerGaragem() { try { return JSON.parse(ler('apc_garagem_v1') || '{}') || {}; } catch (e) { return {}; } }
function salvarGaragem(pt) { const g = Object.assign(lerGaragem(), pt); guardar('apc_garagem_v1', JSON.stringify(g)); return g; }
const normMotor = (t) => semAcento(String(t || '')).toLowerCase().replace(/[^a-z0-9.]/g, '');
let mostrarIncomp = false;
/* serve | universal | confira | nao: cruza o produto com o veículo, o ano e o motor da garagem */
function statusCompat(pr) {
  if (pr.universal) return { st: 'universal', msg: 'Universal' };
  if (!atual) return { st: 'confira', msg: 'Confira a compatibilidade' };
  if (!(pr.veiculos && pr.veiculos.length)) return { st: 'confira', msg: 'Confira a compatibilidade' };
  if (pr.veiculos.indexOf(atual.id) < 0) return { st: 'nao', msg: 'Não serve no ' + atual.model };
  const g = lerGaragem(), faixa = pr.anos && pr.anos.length ? pr.anos[0] + (pr.anos[1] && pr.anos[1] !== pr.anos[0] ? '\u2013' + pr.anos[1] : '') : '';
  if (g.ano && pr.anos && pr.anos.length && (g.ano < pr.anos[0] || g.ano > (pr.anos[1] || pr.anos[0]))) return { st: 'nao', msg: 'Não serve em ' + g.ano + ' (' + faixa + ')' };
  if (g.motor && pr.motores && pr.motores.length && !pr.motores.some((m) => normMotor(m) === normMotor(g.motor))) return { st: 'nao', msg: 'Não serve no motor ' + g.motor };
  if (pr.motores && pr.motores.length && !g.motor) return { st: 'confira', msg: 'Confira o motor: ' + pr.motores.join(' / ') };
  return { st: 'serve', msg: 'Serve no ' + atual.model + (g.ano ? ' ' + g.ano : (faixa ? ' \u00b7 ' + faixa : '')) };
}
function produtosDaZona(z) {
  if (!CAT || !CAT.produtos) return [];
  const ks = chavesDaZona(z), out = []; let ocultos = 0;
  CAT.produtos.forEach((pr) => {
    const alvo = (pr.pecas || []).concat(pr.sistemas || []);
    if (!ks.some((k) => alvo.indexOf(k) >= 0)) return;
    const sc = statusCompat(pr);
    if (sc.st === 'nao' && !mostrarIncomp) { ocultos++; return; }
    out.push({ pr: pr, sc: sc });
  });
  const ordem = { serve: 0, universal: 1, confira: 2, nao: 3 };
  out.sort((a, b) => ordem[a.sc.st] - ordem[b.sc.st]);
  const lista = out.map((o) => Object.assign({}, o.pr, { img: o.pr.img || o.pr.imagem || '', preco: fmtPreco(o.pr.preco), preco_de: fmtPreco(o.pr.preco_de), _st: o.sc.st, _msg: o.sc.msg }));
  lista.ocultos = ocultos; return lista;
}
let memoContagem = {};
function limparMemoContagem() { memoContagem = {}; }
function contagemZona(z) { if (!CAT) return null; const g = lerGaragem(), k = (atual ? atual.id : '') + '|' + (g.ano || '') + '|' + (g.motor || '') + '|' + z; if (memoContagem[k] == null) memoContagem[k] = produtosDaZona(z).length; return memoContagem[k]; }
/* frete estimado por UF (tabela da loja em loja.config.json → "frete") */
function freteDe(pr) {
  const f = CFG.frete; if (!f) return '';
  const g = lerGaragem(); if (!g.uf) return '';
  const t = (f.tabela && f.tabela[g.uf]) || f.padrao; if (!t) return '';
  const v = numPreco(pr.preco), gratis = f.gratis_acima && v && v >= f.gratis_acima;
  return 'Entrega para ' + (g.cidade || g.uf) + ': ' + (gratis ? 'frete grátis' : 'R$ ' + Number(t.valor).toFixed(2).replace('.', ',')) + (t.prazo ? ' \u00b7 ' + t.prazo : '');
}
function refrescarPainel() { limparMemoContagem(); atualizarContagens(); if (zonaAtual && !emDiag) mostrarPecas(zonaAtual); else if (!zonaAtual) painelInicial(sistemaAtual); }
function desenharGaragem() {
  let b = $('c3d-gar2'); const c = atual;
  const anos = c && c.anos && c.anos.length ? c.anos : null, motores = c && c.motor ? String(c.motor).split(/\s*[\/,;]\s*/).filter(Boolean) : [];
  if (!c || (!anos && !motores.length && !CFG.frete)) { if (b) b.hidden = true; return; }
  if (!b) { b = el('div', 'c3d-gar2'); b.id = 'c3d-gar2'; const alvo = $('c3d-garagem') || document.querySelector('.c3d-topo'); alvo.insertAdjacentElement('afterend', b); }
  b.hidden = false; b.textContent = '';
  const g = lerGaragem();
  b.appendChild(el('b', null, 'Meu veículo')); b.appendChild(el('span', 'nome', c.brand + ' ' + c.model));
  const mudou = (nome, valor) => { const o = {}; o[nome] = valor; salvarGaragem(o); track('c3d_garagem', { veiculo: c.id, ano: lerGaragem().ano || '', motor: lerGaragem().motor || '' }); refrescarPainel(); };
  if (anos) {
    const lb = el('label'); lb.appendChild(el('span', null, 'Ano')); const sel = document.createElement('select'); sel.setAttribute('aria-label', 'Ano do veículo');
    sel.appendChild(new Option('Todos', '')); for (let a = anos[1]; a >= anos[0]; a--) sel.appendChild(new Option(String(a), String(a)));
    sel.value = g.ano && g.ano >= anos[0] && g.ano <= anos[1] ? String(g.ano) : ''; sel.onchange = () => mudou('ano', sel.value ? +sel.value : null); lb.appendChild(sel); b.appendChild(lb);
  }
  if (motores.length) {
    const lb = el('label'); lb.appendChild(el('span', null, 'Motor')); const sel = document.createElement('select'); sel.setAttribute('aria-label', 'Motor do veículo');
    sel.appendChild(new Option('Todos', '')); motores.forEach((m) => sel.appendChild(new Option(m, m))); sel.value = g.motor && motores.indexOf(g.motor) >= 0 ? g.motor : ''; sel.onchange = () => mudou('motor', sel.value); lb.appendChild(sel); b.appendChild(lb);
  }
  if (CFG.frete) {
    const lb = el('label'); lb.appendChild(el('span', null, 'CEP')); const inp = document.createElement('input'); inp.setAttribute('inputmode', 'numeric'); inp.maxLength = 9; inp.placeholder = '00000-000'; inp.value = g.cep || ''; inp.setAttribute('aria-label', 'CEP para estimar o frete');
    const info = el('span', 'cep-info', g.uf ? (g.cidade || '') + '/' + g.uf : ''); inp.oninput = () => {
      const d = inp.value.replace(/\D/g, '').slice(0, 8); inp.value = d.length > 5 ? d.slice(0, 5) + '-' + d.slice(5) : d;
      if (d.length === 8) fetch('https://viacep.com.br/ws/' + d + '/json/').then((r) => r.json()).then((j) => { if (j && !j.erro) { salvarGaragem({ cep: d, uf: j.uf, cidade: j.localidade }); info.textContent = j.localidade + '/' + j.uf; track('c3d_garagem', { veiculo: c.id, cep: d.slice(0, 3) }); refrescarPainel(); } else info.textContent = 'CEP não encontrado'; }).catch(() => { info.textContent = 'Não foi possível consultar o CEP'; });
    };
    lb.appendChild(inp); lb.appendChild(info); b.appendChild(lb);
  }
}

function montarMarcas() {
  const box = $('c3d-marcas'); box.textContent = '';
  marcas.forEach((m) => {
    const b = el('button', 'c3d-pill'); b.type = 'button'; b.dataset.m = m;
    b.appendChild(document.createTextNode(m)); b.appendChild(el('small', null, String(carros.filter((c) => c.brand === m).length)));
    b.onclick = () => { const p = carros.find((c) => c.brand === m); abrir(p); };
    box.appendChild(b);
  });
}
function montarModelos(marca) {
  const box = $('c3d-modelos'); box.textContent = '';
  const nomes = { hatch: 'Hatch', sedan: 'Sedã', suv: 'SUV', pickup: 'Picape', wagon: 'Perua', coupe: 'Cupê', sports: 'Esportivo', van: 'Van' };
  const mistura = carros.some((c) => c.generico);
  carros.filter((c) => c.brand === marca).forEach((c) => {
    const b = el('button', 'c3d-card'); b.type = 'button'; b.dataset.id = c.id;
    const rot = el('span', null, nomes[c.category] || c.category); if (mistura && !c.generico) rot.appendChild(el('i', 'c3d-tag3d', '3D próprio')); else if (c.meu) rot.appendChild(el('i', 'c3d-tag3d meu', 'FIPE'));
    b.appendChild(rot); b.appendChild(el('strong', null, c.model));
    b.onclick = () => abrir(c);
    box.appendChild(b);
  });
}
function marcarAtivos() {
  document.querySelectorAll('#c3d-marcas .c3d-pill').forEach((b) => b.setAttribute('aria-pressed', b.dataset.m === atual.brand));
  document.querySelectorAll('#c3d-modelos .c3d-card').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === atual.id));
}

function abrir(c) {
  const trocouMarca = !atual || atual.brand !== c.brand;
  desfazerExplosao(); atual = c; zonaAtual = null; seq++; irGaveta('peek');
  { const gg = lerGaragem(); if (gg.v !== c.id) salvarGaragem({ v: c.id, ano: null, motor: '' }); limparMemoContagem(); }
  if (trocouMarca) montarModelos(c.brand);
  marcarAtivos();
  $('c3d-marca-nome').textContent = c.brand; $('c3d-modelo-nome').textContent = c.model;
  document.querySelectorAll('.c3d-pino').forEach((n) => n.remove());
  $('c3d-palco').classList.toggle('c3d-sem-carro', !c.file);
  if (c.file) { $('c3d-carga').classList.remove('off'); $('c3d-barra').style.width = '0'; } else $('c3d-carga').classList.add('off');
  $('c3d-carga-txt').textContent = 'Carregando ' + c.brand + ' ' + c.model + '\u2026';
  mv.querySelector('.c3d-pin').hidden = true;
  if (c.file) {
    const urlGlb = BASE + '/assets/' + c.file;
    mv.poster = c.generico ? '' : BASE + '/posters/poster-' + c.id + '.webp';
    if (mv.getAttribute('src') === urlGlb && mv.loaded) setTimeout(aoCarregarModelo, 0); else mv.src = urlGlb;
  }
  atualizarSemCarro(c);
  const cr = c.credit || {};
  const p = $('c3d-credito'); p.textContent = (c.generico ? 'Carroceria ilustrativa (' + (NOME_CAT[c.category] || 'carro') + ' genérico, não é o ' + c.model + '). ' : '') + 'Modelo 3D: ' + (cr.sourceName || c.model) + ' por ';
  const a = el('a', null, cr.author || 'autor'); if (seguro(cr.authorUrl)) { a.href = cr.authorUrl; a.target = '_blank'; a.rel = 'noopener'; } p.appendChild(a);
  p.appendChild(document.createTextNode(' · ' + (cr.license || '') + ' · '));
  const f = el('a', null, 'fonte'); if (seguro(cr.sourceUrl)) { f.href = cr.sourceUrl; f.target = '_blank'; f.rel = 'noopener'; } p.appendChild(f);
  p.appendChild(document.createTextNode('. Marcas e logos pertencem às respectivas fabricantes; imagens ilustrativas.'));
  montarCores(); painelInicial(); atualizarSemCarro(c); atualizarContagens();
  $('c3d-dica').classList.remove('off'); $('c3d-dica').textContent = 'Toque no capô, nos faróis ou nas rodas';
  guardar('c3d_carro', c.id); mostrarGaragem(); sincronizarUrl(null); document.title = c.brand + ' ' + c.model + ' - Peças em 3D';
  track('c3d_carro', { carro: c.id, marca: c.brand, modelo: c.model });
}
function mostrarGaragem() {
  const g = $('c3d-garagem'); if (g) g.hidden = true; /* a barra "Meu veículo" substitui a antiga garagem */
  desenharGaragem();
}

function montarCores() {
  /* seletor de cor removido a pedido: o carro mantém a cor original */
  const box = $('c3d-cores'); box.textContent = ''; box.hidden = true; return;
  box.appendChild(el('i', null, 'Cor'));
  const tem = atual.paint && atual.paint.materials && atual.paint.materials.length;
  box.hidden = !tem; if (!tem) return;
  CORES.forEach(([nome, rgb]) => {
    const s = el('button', 'c3d-cor'); s.type = 'button'; s.title = nome; s.setAttribute('aria-label', 'Cor ' + nome); s.setAttribute('aria-pressed', nome === 'Original');
    s.style.background = rgb ? 'rgb(' + rgb.map((v) => Math.round(v * 255)).join(',') + ')' : 'conic-gradient(#e33,#fc3,#3b5,#37d,#e33)';
    s.onclick = () => pintar(nome, rgb);
    box.appendChild(s);
  });
}
const originais = new WeakMap();
/* Modelos sem textura (argila) ganham um acabamento padrão de pintura metálica para a forma aparecer */
function aplicarAcabamento() {
  const a = atual && atual.acabamento; if (!a || !mv.model) return;
  const alvos = new Set(atual.paint.materials);
  mv.model.materials.filter((m) => alvos.has(m.name)).forEach((m) => { const p = m.pbrMetallicRoughness; p.setBaseColorFactor([a.rgb[0], a.rgb[1], a.rgb[2], 1]); p.setMetallicFactor(a.metal); p.setRoughnessFactor(a.rough); });
}
function pintar(nome, rgb) {
  document.querySelectorAll('#c3d-cores .c3d-cor').forEach((x) => x.setAttribute('aria-pressed', x.title === nome));
  if (!mv.model) return;
  if (explo.ativa && zonaAtual) setTimeout(() => { try { destacarZona(zonaAtual); } catch (er) {} }, 30);
  const alvos = new Set(atual.paint.materials);
  mv.model.materials.filter((m) => alvos.has(m.name)).forEach((m) => {
    const pbr = m.pbrMetallicRoughness;
    if (!originais.has(m)) originais.set(m, { c: pbr.baseColorFactor.slice(), t: pbr.baseColorTexture && pbr.baseColorTexture.texture, me: pbr.metallicFactor, ro: pbr.roughnessFactor });
    const o = originais.get(m);
    /* tinta de carro: cor lisa, metalica e brilhante (sem a textura original, que deixava a cor suja e fosca) */
    if (rgb) { try { if (pbr.baseColorTexture) pbr.baseColorTexture.setTexture(null); } catch (er) {} pbr.setBaseColorFactor([rgb[0], rgb[1], rgb[2], 1]); pbr.setMetallicFactor(0.62); pbr.setRoughnessFactor(0.2); }
    else if (atual.acabamento) aplicarAcabamento();
    else { try { if (pbr.baseColorTexture) pbr.baseColorTexture.setTexture(o.t || null); } catch (er) {} pbr.setBaseColorFactor(o.c); pbr.setMetallicFactor(o.me); pbr.setRoughnessFactor(o.ro); }
  });
}

mv.addEventListener('progress', (e) => { $('c3d-barra').style.width = Math.round((e.detail.totalProgress || 0) * 100) + '%'; });
/* centraliza a camera no carro de verdade: alguns modelos trazem pecas soltas que deslocam o centro automatico */
let alvoCarro = 'auto auto auto';
function centralizarModelo() {
  alvoCarro = 'auto auto auto';
  try {
    try { mv.cameraTarget = 'auto auto auto'; } catch (e) {}
    const sy = Object.getOwnPropertySymbols(mv).find((q) => q.description === 'scene'), sc = mv[sy], tg = sc.getObjectByName('Target');
    if (!tg) return;
    /* o giro automático roda o modelo (não a câmera): volta ao ângulo zero antes de medir, senão o centro sai deslocado ao trocar de carro */
    try { mv.resetTurntableRotation(0); } catch (e) {}
    sc.updateMatrixWorld(true);
    /* mede no espaço do próprio modelo (inversa do nó Target): o resultado não depende do giro nem do alvo anterior da câmera */
    const inv = tg.matrixWorld.clone().invert();
    const amo = [[], [], []];
    tg.traverse((o) => {
      if (!o.isMesh || !o.visible || !o.geometry || !o.geometry.attributes.position) return;
      const p = o.geometry.attributes.position, e = inv.clone().multiply(o.matrixWorld).elements;
      for (let i = 0; i < p.count; i += 2) {
        const x = p.getX(i), y = p.getY(i), w = p.getZ(i);
        amo[0].push(e[0] * x + e[4] * y + e[8] * w + e[12]); amo[1].push(e[1] * x + e[5] * y + e[9] * w + e[13]); amo[2].push(e[2] * x + e[6] * y + e[10] * w + e[14]);
      }
    });
    if (amo[0].length < 100) return;
    const c = amo.map((v) => { v.sort((p, q) => p - q); const n = v.length; return (v[Math.floor(n * 0.004)] + v[Math.ceil(n * 0.996) - 1]) / 2; });
    const t = c;
    alvoCarro = t[0] + 'm ' + t[1] + 'm ' + t[2] + 'm';
    mv.cameraTarget = alvoCarro; mv.jumpCameraToGoal();
  } catch (e) {}
}
/* selo e pintura neutra da carroceria ilustrativa; ao voltar para um carro com 3D próprio, devolve a pintura original */
let pintouIlustrativo = false;
function aplicarGenerico() {
  const palco = $('c3d-palco'); let s = $('c3d-ilus');
  if (!s) { s = el('div', 'c3d-ilus'); s.id = 'c3d-ilus'; palco.appendChild(s); }
  const g = !!(atual && atual.generico); s.hidden = !g;
  if (g) {
    s.textContent = ''; s.appendChild(el('b', null, 'Carroceria ilustrativa'));
    s.appendChild(el('span', null, (NOME_CAT[atual.category] || 'carro') + ' genérico \u00b7 as peças são do ' + atual.model));
    try { argila(true); pintouIlustrativo = true; } catch (e) {}
  } else if (pintouIlustrativo) { pintouIlustrativo = false; try { argila(false); } catch (e) {} }
}
/* Acabamento de estúdio (argila) da carroceria ilustrativa: tira texturas, logotipos, placa e cores do carro doador.
   Vidros ficam escuros e translúcidos, pneus e frisos em grafite, o resto em cinza acetinado. Desfeito ao voltar para um carro com 3D próprio. */
const argilaOrig = new WeakMap();
function argila(ligar) {
  if (!mv.model) return;
  mv.model.materials.forEach((m) => {
    const p = m.pbrMetallicRoughness;
    if (!argilaOrig.has(m)) { const or = originais.get(m); argilaOrig.set(m, { c: or ? or.c.slice() : p.baseColorFactor.slice(), t: or ? or.t : (p.baseColorTexture && p.baseColorTexture.texture), me: or ? or.me : p.metallicFactor, ro: or ? or.ro : p.roughnessFactor, em: m.emissiveFactor ? m.emissiveFactor.slice() : null, et: m.emissiveTexture && m.emissiveTexture.texture }); }
    const o = argilaOrig.get(m);
    if (!ligar) {
      try { if (p.baseColorTexture) p.baseColorTexture.setTexture(o.t || null); } catch (e) {}
      p.setBaseColorFactor(o.c); p.setMetallicFactor(o.me); p.setRoughnessFactor(o.ro);
      try { if (o.em) m.setEmissiveFactor(o.em); if (m.emissiveTexture && o.et) m.emissiveTexture.setTexture(o.et); } catch (e) {}
      return;
    }
    const lum = 0.2126 * o.c[0] + 0.7152 * o.c[1] + 0.0722 * o.c[2];
    const nome = String(m.name || ''), lataria = !!(atual && atual.paint && atual.paint.materials || []).includes(nome);
    let vidro = /glass|vidro|window/i.test(nome); try { vidro = vidro || m.getAlphaMode() === 'BLEND' || o.c[3] < 0.9; } catch (e) {}
    const roda = /tire|tyre|pneu|rubber|wheel/i.test(nome);
    try { if (p.baseColorTexture) p.baseColorTexture.setTexture(null); } catch (e) {}
    try { m.setEmissiveFactor([0, 0, 0]); if (m.emissiveTexture) m.emissiveTexture.setTexture(null); } catch (e) {}
    if (vidro) { p.setBaseColorFactor([0.05, 0.08, 0.13, Math.max(0.55, o.c[3])]); p.setMetallicFactor(0.2); p.setRoughnessFactor(0.15); }
    else if (!lataria && (roda || (!o.t && lum < 0.12))) { p.setBaseColorFactor([0.1, 0.11, 0.13, 1]); p.setMetallicFactor(0.1); p.setRoughnessFactor(0.75); }
    else { p.setBaseColorFactor([0.4, 0.44, 0.52, 1]); p.setMetallicFactor(0.35); p.setRoughnessFactor(0.4); }
  });
}
/* vista inicial: três quartos de frente, já com o enquadramento refeito para o alvo novo (sem isso o carro aparece minúsculo ao trocar de modelo) */
function vistaInicial() { mv.cameraOrbit = vista(32, 74, 105); mv.jumpCameraToGoal(); }
function aoCarregarModelo() {
  const s = seq;
  centralizarModelo(); prePrecarregar(); aplicarAcabamento(); aplicarGenerico(); vistaInicial();
  let pr = null; try { pr = mv.updateFraming(); } catch (e) {}
  Promise.resolve(pr).catch(() => {}).then(() => { if (s !== seq) return; if (zonaAtual) focarZona(zonaAtual); else vistaInicial(); $('c3d-carga').classList.add('off'); });
}
mv.addEventListener('load', aoCarregarModelo);
mv.addEventListener('error', () => { $('c3d-carga-txt').textContent = 'Não foi possível carregar este modelo.'; $('c3d-barra').style.width = '0'; });

function prePrecarregar() {
  const vizinhos = carros.filter((c) => c.brand === atual.brand && c.id !== atual.id).slice(0, 2);
  setTimeout(() => vizinhos.filter((c) => c.file).forEach((c) => { try { fetch(BASE + '/assets/' + c.file, { priority: 'low' }).catch(() => {}); } catch (e) {} }), 2500);
}
function frenteTheta() { return TETA[(atual && atual.frente) || '+z']; }
function vista(dTheta, phi, raio) { return (frenteTheta() + dTheta) + 'deg ' + phi + 'deg ' + raio + '%'; }

/* Classifica o ponto clicado em uma zona do carro (coordenadas normalizadas no eixo do carro) */
function classificar(pos, nor) { return classificarBase(pos, nor, mv.getBoundingBoxCenter(), mv.getDimensions()); }
function classificarBase(pos, nor, c, d, estrito) {
  const f = (atual && atual.frente) || '+z';
  const ex = f[1] === 'x', sg = f[0] === '+' ? 1 : -1;
  const ln = ex ? d.x : d.z, la = ex ? d.z : d.x;
  const u = sg * ((ex ? pos.x - c.x : pos.z - c.z) / (ln / 2));
  const w = (ex ? pos.z - c.z : pos.x - c.x) / (la / 2);
  const v = (pos.y - (c.y - d.y / 2)) / d.y;
  const nu = sg * (ex ? nor.x : nor.z), nw = ex ? nor.z : nor.x, ny = nor.y;
  const lat = Math.abs(w), top = ny > 0.5;
  if (v < 0.42 && lat > 0.7 && Math.abs(nw) > 0.45 && Math.abs(u) > 0.22 && (!estrito || (lat > 0.8 && Math.abs(nw) > 0.7 && Math.abs(u) > 0.3 && Math.abs(u) < 0.85 && v < 0.4))) return 'rodas';
  if (u > 0.7 && v < 0.5 && nu > 0.25) return 'parachoque-d';
  if (u > 0.66 && v >= 0.38 && v < 0.74 && nu > 0.25 && lat > 0.35) return 'farol';
  if (u < -0.7 && v < 0.5 && nu < -0.25) return 'parachoque-t';
  if (u < -0.66 && v >= 0.38 && v < 0.78 && nu < -0.25) return 'lanterna';
  if (lat > 0.78 && v > 0.55 && v < 0.8 && u > 0.05 && u < 0.45 && Math.abs(nw) > 0.35) return 'retrovisor';
  if (top && v > 0.82) return 'teto';
  if (u > -0.05 && u < 0.5 && v > 0.55 && ny > 0.15 && ny <= 0.62 && nu > 0.2) return 'parabrisa';
  if (top && u > 0.2) return (estrito && lat > 0.78) ? null : 'capo';
  if (u < -0.25 && (top || nu < -0.3)) return (estrito && lat > 0.78) ? null : 'portamalas';
  if (Math.abs(nw) > 0.55) return (estrito && !(Math.abs(u) < 0.5 && v > 0.28 && v < 0.82)) ? null : 'portas';
  return estrito ? null : (u > 0 ? 'capo' : 'portamalas');
}

/* Clique x arraste: só conta como clique se o ponteiro quase não se moveu */
mv.addEventListener('pointerdown', (e) => { arrasto = { x: e.clientX, y: e.clientY, t: Date.now() }; });
mv.addEventListener('pointerup', (e) => {
  if (!arrasto || !mv.model) return;
  const dx = e.clientX - arrasto.x, dy = e.clientY - arrasto.y, dt = Date.now() - arrasto.t; arrasto = null;
  if (dx * dx + dy * dy > 36 || dt > 600) return;
  const r = mv.getBoundingClientRect();
  const hit = mv.positionAndNormalFromPoint(e.clientX - r.left, e.clientY - r.top);
  if (!hit) return;
  const z = classificar(hit.position, hit.normal);
  const pin = mv.querySelector('.c3d-pin'); pin.hidden = false;
  mv.updateHotspot({ name: 'hotspot-pin', position: hit.position.toString(), normal: hit.normal.toString() });
  escolher(z, false);
});

const explo = { ativa: false, zona: null, restauros: [], pecas: [], mats: new Map(), ctl: null, pulso: null, offMundo: null };
const EXPL = {
  'capo': { u: 0.08, v: 0.62, w: 0 }, 'parabrisa': { u: 0.1, v: 0.55, w: 0 }, 'teto': { u: 0, v: 0.7, w: 0 }, 'portamalas': { u: -0.12, v: 0.62, w: 0 },
  'rodas': { u: 0, v: 0, w: 0.42 }, 'parachoque-d': { u: 0.45, v: 0, w: 0 }, 'parachoque-t': { u: -0.45, v: 0, w: 0 }, 'portas': { u: 0, v: 0.02, w: 0.5 }, 'retrovisor': { u: 0.05, v: 0.12, w: 0.35 }, 'farol': { u: 0.22, v: 0.08, w: 0.2 }, 'lanterna': { u: -0.2, v: 0.06, w: 0.12 }
};
const REGIAO = {
  'parachoque-d': (u, v, w, nu, ny) => u > 0.72 && v < 0.5 && (nu > 0.3 || (u > 0.84 && Math.abs(w) > 0.45)),
  'parachoque-t': (u, v, w, nu, ny) => u < -0.72 && v < 0.5 && (nu < -0.3 || (u < -0.84 && Math.abs(w) > 0.45)),
  'portas': (u, v, w, nu, ny, nw) => u > -0.34 && u < 0.3 && v > 0.36 && v < 0.8 && Math.abs(w) > 0.55 && Math.abs(nw) > 0.72 && ny < 0.55,
  'capo': (u, v, w, nu, ny) => u > 0.2 && u < 0.72 && Math.abs(w) < 0.7 && v > 0.5 && ny > 0.35,
  'teto': (u, v, w, nu, ny) => v > 0.8 && u > -0.62 && u < 0.28 && Math.abs(w) < 0.82 && ny > 0.4,
  'parabrisa': (u, v, w, nu, ny) => u > 0 && u < 0.46 && v > 0.55 && Math.abs(w) < 0.8 && ny > 0.12 && ny < 0.78 && nu > 0.15,
  'farol': (u, v, w, nu, ny) => u > 0.72 && v > 0.4 && v < 0.74 && Math.abs(w) > 0.3 && nu > 0.25,
  'lanterna': (u, v, w, nu, ny) => u < -0.72 && v > 0.4 && v < 0.78 && Math.abs(w) > 0.3 && nu < -0.25,
  'portamalas': (u, v, w, nu, ny) => u < -0.26 && u > -0.8 && Math.abs(w) < 0.76 && v > 0.45 && (ny > 0.35 || nu < -0.45)
};
const ILHA = {
  'parachoque-d': (i) => i.n > 60 && i.cu > 0.62 && i.cv < 0.5 && i.sW > 0.55 * i.W && i.sV < 0.42 * i.H && i.sU < 0.3 * i.L,
  'parachoque-t': (i) => i.n > 60 && i.cu < -0.62 && i.cv < 0.5 && i.sW > 0.55 * i.W && i.sV < 0.42 * i.H && i.sU < 0.3 * i.L,
  'rodas': (i) => i.n > 40 && i.gy < 0.1 * i.H && i.sV > 0.22 * i.H && i.sV < 0.62 * i.H && i.sV / (i.sU || 1) > 0.7 && i.sV / (i.sU || 1) < 1.35 && i.sW < 0.8 * i.sV && i.cv < 0.42 && Math.abs(i.cw) > 0.55,
  'retrovisor': (i) => i.n > 10 && Math.abs(i.cw) > 0.6 && i.cv > 0.45 && i.cv < 0.92 && i.cu > -0.1 && i.cu < 0.62 && i.sU < 0.28 * i.L && i.sV < 0.3 * i.H,
  'farol': (i) => i.n > 20 && i.cu > 0.6 && i.cv > 0.35 && i.cv < 0.8 && Math.abs(i.cw) > 0.3 && i.sU < 0.3 * i.L && i.sV < 0.3 * i.H,
  'lanterna': (i) => i.n > 20 && i.cu < -0.6 && i.cv > 0.35 && i.cv < 0.8 && Math.abs(i.cw) > 0.3 && i.sU < 0.3 * i.L && i.sV < 0.3 * i.H
};
const LABEL_ZONA = { 'parachoque-d': 'Para-choque dianteiro', 'parachoque-t': 'Para-choque traseiro', 'portas': 'Portas', 'capo': 'Capô', 'teto': 'Teto', 'parabrisa': 'Parabrisa', 'portamalas': 'Porta-malas', 'rodas': 'Rodas', 'retrovisor': 'Retrovisores', 'farol': 'Faróis', 'lanterna': 'Lanternas' };
function simboloMV(nome) { return Object.getOwnPropertySymbols(mv).find((s) => s.description === nome); }
function renderizar() { const s = simboloMV('needsRender'); if (s && typeof mv[s] === 'function') { try { mv[s](); } catch (e) {} } }
const VIDRO = { 'capo': 'excluir', 'teto': 'excluir', 'portamalas': 'excluir', 'parachoque-d': 'incluir', 'parachoque-t': 'incluir', 'parabrisa': 'so', 'portas': 'incluir' };
function ehVidro(m) {
  const mt = Array.isArray(m.material) ? m.material[0] : m.material; if (!mt) return false;
  const nome = (mt.name || '') + ' ' + (m.name || '');
  return /glass|vidro|window|windshield|cristal|parabr|lens|lente|visor/i.test(nome) || !!mt.transparent || (mt.opacity !== undefined && mt.opacity < 0.95) || (mt.transmission || 0) > 0.2;
}
function malhas() {
  const s = simboloMV('scene'); const cena = s && mv[s]; const l = [];
  if (cena && cena.traverse) cena.traverse((o) => { if (o.isMesh && o.geometry && o.geometry.attributes && o.geometry.attributes.position && !(o.userData && o.userData.c3dPeca)) l.push(o); });
  return l;
}
function numero(de, para, opc, fn) {
  if (MOTION && MOTION.animate) return MOTION.animate(de, para, Object.assign({ onUpdate: fn }, opc));
  const t0 = performance.now(), dur = ((opc && (opc.duration || opc.visualDuration)) || 0.8) * 1000; let parado = false;
  const passo = (agora) => { if (parado) return; const k = Math.min(1, (agora - t0) / dur), e = 1 - Math.pow(1 - k, 3); fn(de + (para - de) * e); if (k < 1) requestAnimationFrame(passo); };
  requestAnimationFrame(passo); return { stop() { parado = true; } };
}
/* posicao do no 'Target' do model-viewer: mundo = modelo + Target.position (o cameraTarget apenas translada o modelo) */
function posAlvo() { try { const sy = Object.getOwnPropertySymbols(mv).find((s) => s.description === 'scene'), tg = mv[sy].getObjectByName('Target'); if (tg) return tg.position; } catch (e) {} return { x: 0, y: 0, z: 0 }; }
function desfazerExplosao() {
  explo.zonaPend = null;
  if (explo.ctl) { try { explo.ctl.stop(); } catch (e) {} explo.ctl = null; }
  if (explo.pulso) { try { explo.pulso.stop(); } catch (e) {} explo.pulso = null; }
  explo.pecas.forEach((p) => { if (p.peca.parent) p.peca.parent.remove(p.peca); try { p.peca.geometry.dispose(); p.peca.material.dispose(); } catch (e) {} });
  explo.restauros.forEach((r) => { if (r.indice !== undefined) r.malha.geometry.setIndex(r.indice); if (r.visivel !== undefined) r.malha.visible = r.visivel; });
  explo.mats.forEach((o, m) => { const on = MASC_ON.get(m); if (on) on.value = 0; m.transparent = o.transparent; m.opacity = o.opacity; m.depthWrite = o.depthWrite; m.needsUpdate = true; });
  const tinha = explo.ativa;
  if (explo.mascara) { explo.mascara.uSt.value = [0, 1]; explo.mascara = null; }
  explo.mascMats = [];
  explo.pecas = []; explo.restauros = []; explo.mats = new Map(); explo.ativa = false; explo.zona = null; explo.offMundo = null;
  const et = mv.querySelector('.c3d-etq'); if (et) et.hidden = true;
  if (tinha) { try { mv.cameraTarget = alvoCarro; } catch (e) {} renderizar(); }
}
const PELE = {
  'capo': { eixo: 'y', tol: 0.05, b: { u: [0.22, 0.74], v: [0.4, 1.1], aw: [0, 0.72] }, normal: (nu, ny) => ny > 0.55 },
  'teto': { eixo: 'y', tol: 0.05, b: { u: [-0.6, 0.28], v: [0.76, 1.1], aw: [0, 0.84] }, normal: (nu, ny) => ny > 0.6 },
  'parabrisa': { eixo: 'y', tol: 0.06, b: { u: [0.02, 0.5], v: [0.52, 1.1], aw: [0, 0.82] }, normal: (nu, ny) => ny > 0.1 && ny < 0.85 && nu > 0.12 },
  'portamalas': { eixo: 'y', tol: 0.05, b: { u: [-0.8, -0.26], v: [0.44, 1.1], aw: [0, 0.78] }, normal: (nu, ny) => ny > 0.55 || nu < -0.5 },
  'portas': { eixo: 'w', tol: 0.07, b: { u: [-0.34, 0.3], v: [0.3, 0.92], aw: [0.45, 1.3] }, normal: (nu, ny, nw, lado) => nw * lado > 0.25 },
  'parachoque-d': { eixo: 'u', sinal: 1, tol: 0.04, b: { u: [0.72, 1.3], v: [-0.1, 0.5], aw: [0, 1.3] }, normal: (nu) => nu > 0.2 },
  'parachoque-t': { eixo: 'u', sinal: -1, tol: 0.04, b: { u: [-1.3, -0.72], v: [-0.1, 0.5], aw: [0, 1.3] }, normal: (nu) => nu < -0.2 },
  'farol': { eixo: 'u', sinal: 1, tol: 0.04, b: { u: [0.72, 1.3], v: [0.4, 0.74], aw: [0.3, 1.3] }, normal: (nu) => nu > 0.2 },
  'lanterna': { eixo: 'u', sinal: -1, tol: 0.04, b: { u: [-1.3, -0.72], v: [0.4, 0.78], aw: [0.3, 1.3] }, normal: (nu) => nu < -0.2 }
};
function emBox(b, q, mg) { const aw = Math.abs(q[2]); return q[0] > b.u[0] - mg && q[0] < b.u[1] + mg && q[1] > b.v[0] - mg && q[1] < b.v[1] + mg && aw > b.aw[0] - mg && aw < b.aw[1] + mg; }
function cortar(mat, mn3, mx3, base3) {
  const un = { uMn: { value: mn3 }, uMx: { value: mx3 }, uBase: { value: base3 } };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, un);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vC3d;\nuniform vec3 uBase;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC3d = (modelMatrix * vec4(transformed, 1.0)).xyz - (modelMatrix[3].xyz - uBase);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC3d;\nuniform vec3 uMn;\nuniform vec3 uMx;').replace('void main() {', 'void main() {\nvec3 pc = vC3d;\nif (pc.x < uMn.x || pc.y < uMn.y || pc.z < uMn.z || pc.x > uMx.x || pc.y > uMx.y || pc.z > uMx.z) discard;');
  };
  mat.customProgramCacheKey = () => 'c3dcorte'; mat.needsUpdate = true;
  return un;
}
function vizinhosTri(idx, nTri, id) {
  const viz = new Int32Array(nTri * 3).fill(-1), mapa = new Map(), nV = id.length;
  for (let t = 0; t < nTri; t++) for (let j = 0; j < 3; j++) {
    const a = id[idx ? idx[t * 3 + j] : t * 3 + j], b = id[idx ? idx[t * 3 + (j + 1) % 3] : t * 3 + (j + 1) % 3];
    const k = a < b ? a * nV + b : b * nV + a, o = mapa.get(k);
    if (o === undefined) mapa.set(k, t * 3 + j); else { viz[t * 3 + j] = (o / 3) | 0; viz[o] = t; mapa.delete(k); }
  }
  return viz;
}
function dilatar(a, viz, limite, nTri) {
  const b = a.slice();
  for (let t = 0; t < nTri; t++) { if (a[t] || !limite[t]) continue; for (let k = 0; k < 3; k++) { const o = viz[t * 3 + k]; if (o >= 0 && a[o]) { b[t] = 1; break; } } }
  return b;
}
function erodir(a, viz, nTri) {
  const b = a.slice();
  for (let t = 0; t < nTri; t++) { if (!a[t]) continue; for (let k = 0; k < 3; k++) { const o = viz[t * 3 + k]; if (o >= 0 && !a[o]) { b[t] = 0; break; } } }
  return b;
}
function limparBorda(sel, viz, permitido, nTri) {
  let s = sel;
  for (let i = 0; i < 2; i++) s = dilatar(s, viz, permitido, nTri);
  for (let i = 0; i < 2; i++) s = erodir(s, viz, nTri);
  const fechado = s;
  for (let i = 0; i < 2; i++) s = erodir(s, viz, nTri);
  for (let i = 0; i < 2; i++) s = dilatar(s, viz, fechado, nTri);
  return s;
}
function soldar(w) {
  const n = w.length / 3, id = new Int32Array(n), mapa = new Map();
  for (let i = 0; i < n; i++) { const k = Math.round(w[i * 3] * 10000) + '|' + Math.round(w[i * 3 + 1] * 10000) + '|' + Math.round(w[i * 3 + 2] * 10000); let r = mapa.get(k); if (r === undefined) { r = i; mapa.set(k, i); } id[i] = r; }
  return id;
}
function componentes(idx, nTri, id, lista) {
  const nV = id.length, pai = new Int32Array(nV); for (let i = 0; i < nV; i++) pai[i] = i;
  const raiz = (a) => { while (pai[a] !== a) { pai[a] = pai[pai[a]]; a = pai[a]; } return a; };
  const vt = (t, j) => id[idx ? idx[t * 3 + j] : t * 3 + j];
  const todos = lista || Array.from({ length: nTri }, (_, i) => i);
  for (let q = 0; q < todos.length; q++) { const t = todos[q]; const a = raiz(vt(t, 0)), b = raiz(vt(t, 1)), c = raiz(vt(t, 2)); if (a !== b) pai[a] = b; const b2 = raiz(b); if (c !== b2) pai[c] = b2; }
  const mapa = new Map();
  for (let q = 0; q < todos.length; q++) { const t = todos[q]; const r = raiz(vt(t, 0)); let l = mapa.get(r); if (!l) { l = []; mapa.set(r, l); } l.push(t); }
  return [...mapa.values()];
}
/* ===== Destaque por mascara no shader: contorno limpo (retangulo arredondado) em vez de recorte de triangulos ===== */
const MASCARA = {
  'capo': { auto: 'capo', real: true, modo: 0, u: [0.3, 0.85], w: 0.85, g: [0.4, 1.2], dir: [0, 1, 0], lim: 0.55, raio: 0.05 },
  'teto': { auto: 'teto', real: true, todos: true, modo: 0, u: [-0.6, 0.3], w: 0.85, g: [0.52, 1.2], dir: [0, 1, 0], lim: -0.55, raio: 0.06 },
  'portamalas': { auto: 'portamalas', real: true, modo: 0, u: [-0.93, -0.3], w: 0.8, g: [0.44, 1.2], dir: [-0.45, 0.9, 0], lim: 0.55, raio: 0.05 },
  'parabrisa': { auto: 'parabrisa', real: true, todos: true, tudo: true, modo: 0, u: [0.03, 0.58], w: 0.85, g: [0.52, 1.2], dir: [0.55, 0.83, 0], lim: 0.8, raio: 0.05 },
  'portas': { real: true, modo: 1, u: [-0.4, 0.28], v: [0.3, 0.92], g: [0.6, 1.5], dir: [0, 0, 1], lim: 0.3, raio: 0.04 },
  /* rodas (fallback quando as ilhas nao sao achadas): dois circulos laterais nos eixos */
  'rodas': { real: true, todos: true, modo: 2, u: [0.6, 0.6], v: [0, 0.3], g: [0.45, 1.8], eixos: [0.62, -0.62], rad: 0.165, dir: [0, 0, 1], lim: -0.15, raio: 0.02 },
  'parachoque-d': { real: true, todos: true, modo: 0, u: [0.88, 1.05], w: 1.02, g: [0, 0.36], dir: [1, 0, 0], lim: -0.45, raio: 0.04 },
  'parachoque-t': { real: true, todos: true, modo: 0, u: [-1.05, -0.88], w: 1.02, g: [0, 0.36], dir: [-1, 0, 0], lim: -0.45, raio: 0.04 }
};
/* uniformes compartilhados: o programa do shader e reaproveitado entre zonas, entao os objetos precisam ser os mesmos */
const MASC_UN = { uF: { value: [0, 0, 1] }, uS: { value: [1, 0, 0] }, uCen: { value: [0, 0, 0] }, uDim: { value: [1, 1, 1, 0] }, uBox: { value: [0, 0, 1, 1] }, uPar: { value: [0, 0, 0, 1] }, uN: { value: [0, 1, 0, 0.5] }, uSt: { value: [0, 1] } };
const MASC_ON = new WeakMap(); let MASC_ID = 0;
/* laranja forte e sombreado nas pecas recortadas (rodas, para-choques, farois...) */
function laranjaFixo(mt) {
  mt.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', 'float lmF = dot(gl_FragColor.rgb, vec3(0.33));\ngl_FragColor.rgb = vec3(1.0, 0.36, 0.0) * (0.78 + 0.5 * lmF);\ngl_FragColor.a = 1.0;\n#include <dithering_fragment>'); };
  mt.customProgramCacheKey = () => 'c3dlar'; mt.needsUpdate = true;
}
function mascararMaterial(mt, un) {
  let on = MASC_ON.get(mt); if (!on) { on = { value: 0 }; MASC_ON.set(mt, on); } on.value = 1;
  const chave = 'c3dmask' + (++MASC_ID);
  mt.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, un); sh.uniforms.uOn = on;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW3;\nvarying vec3 vN3;')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvN3 = normalize(mat3(modelMatrix) * objectNormal);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW3 = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW3;\nvarying vec3 vN3;\nuniform vec3 uF;\nuniform vec3 uS;\nuniform vec3 uCen;\nuniform vec4 uDim;\nuniform vec4 uBox;\nuniform vec4 uPar;\nuniform vec4 uN;\nuniform vec2 uSt;\nuniform float uOn;')
      .replace('#include <dithering_fragment>',
        'vec3 d3 = vW3 - uCen; float U = dot(d3, uF); float Wl = dot(d3, uS); float V = vW3.y - uDim.w;\n' +
        'vec3 nW = normalize(vN3) * (gl_FrontFacing ? 1.0 : -1.0);\n' +
        'vec3 nC = vec3(dot(nW, uF), nW.y, dot(nW, uS) * (Wl >= 0.0 ? 1.0 : -1.0));\n' +
        'float gA = uPar.x < 0.5 ? V : abs(Wl); float bB = uPar.x < 0.5 ? abs(Wl) : V;\n' +
        'vec2 q2 = abs(vec2(U, bB) - uBox.xy) - uBox.zw + vec2(uPar.y);\n' +
        'float sd = length(max(q2, 0.0)) + min(max(q2.x, q2.y), 0.0) - uPar.y;\n' +
        'if (uPar.x > 1.5) { sd = min(length(vec2(U - uBox.x, V - uBox.z)), length(vec2(U - uBox.y, V - uBox.z))) - uBox.w; gA = abs(Wl); }\n' +
        'float mk = (1.0 - smoothstep(-0.004, 0.004, sd)) * step(uPar.z, gA) * step(gA, uPar.w) * step(abs(uN.w), uN.w < 0.0 ? abs(dot(nC, uN.xyz)) : dot(nC, uN.xyz)) * uSt.x * uOn;\n' +
        'float lm = dot(gl_FragColor.rgb, vec3(0.33));\n' +
        'vec3 oc = vec3(1.0, 0.36, 0.0) * (0.78 + 0.5 * lm) * uSt.y;\n' +
        'gl_FragColor.rgb = mix(gl_FragColor.rgb, oc, mk);\n' +
        'gl_FragColor.a = mix(gl_FragColor.a, 1.0, mk);\n' +
        '#include <dithering_fragment>');
  };
  mt.customProgramCacheKey = () => chave; mt.needsUpdate = true;
}
/* ===== Perfil do carro: acha capo, para-brisa, teto e porta-malas pela silhueta (altura maxima ao longo do comprimento) ===== */
function perfilAuto(tipo, lista, C, F, S, minY, mh, wh, H) {
  if (tipo === 'retrovisor') {
    /* espelho = vertices mais salientes da lateral, na altura da janela e perto da frente das portas */
    const pts = [];
    lista.forEach((m) => {
      if (!m.visible) return;
      m.updateWorldMatrix(true, false);
      const p = m.geometry.attributes.position, e = m.matrixWorld.elements;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), w = p.getZ(i);
        const X = e[0] * x + e[4] * y + e[8] * w + e[12], Y = e[1] * x + e[5] * y + e[9] * w + e[13], Z = e[2] * x + e[6] * y + e[10] * w + e[14];
        const U = ((X - C[0]) * F[0] + (Y - C[1]) * F[1] + (Z - C[2]) * F[2]) / mh, V = (Y - minY) / H, Wn = Math.abs((X - C[0]) * S[0] + (Z - C[2]) * S[2]) / wh;
        if (V > 0.5 && V < 0.9 && U > 0.0 && U < 0.5) pts.push([U, V, Wn]);
      }
    });
    if (pts.length < 50) return {};
    const ws = pts.map((q) => q[2]).sort((a, b) => a - b), wm = ws[Math.floor(ws.length * 0.995)];
    const sel = pts.filter((q) => q[2] >= wm - 0.1);
    const pc = (k, a) => { const v = sel.map((q) => q[k]).sort((x, y) => x - y); return v[Math.min(v.length - 1, Math.floor(v.length * a))]; };
    explo.espelho = { wm, n: sel.length, u: [pc(0, 0.02), pc(0, 0.98)], v: [pc(1, 0.02), pc(1, 0.98)] };
    return { u: [pc(0, 0.02) - 0.03, pc(0, 0.98) + 0.03], v: [pc(1, 0.02) - 0.03, pc(1, 0.98) + 0.03], g: [wm - 0.22, 1.6] };
  }
  const N = 90, U0 = -1.1, U1 = 1.1, h = new Array(N).fill(-1);
  lista.forEach((m) => {
    if (!m.visible) return;
    m.updateWorldMatrix(true, false);
    const p = m.geometry.attributes.position, e = m.matrixWorld.elements;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), w = p.getZ(i);
      const X = e[0] * x + e[4] * y + e[8] * w + e[12], Y = e[1] * x + e[5] * y + e[9] * w + e[13], Z = e[2] * x + e[6] * y + e[10] * w + e[14];
      const W = Math.abs((X - C[0]) * S[0] + (Z - C[2]) * S[2]) / wh; if (W > 0.65) continue;
      const U = ((X - C[0]) * F[0] + (Y - C[1]) * F[1] + (Z - C[2]) * F[2]) / mh;
      const b = Math.floor((U - U0) / (U1 - U0) * N); if (b < 0 || b >= N) continue;
      const v = (Y - minY) / H; if (v > h[b]) h[b] = v;
    }
  });
  for (let i = 0; i < N; i++) if (h[i] < 0) { let a = i - 1, b = i + 1; while (a >= 0 && h[a] < 0) a--; while (b < N && h[b] < 0) b++; h[i] = a >= 0 ? h[a] : (b < N ? h[b] : 0); }
  { const c = h.slice(); for (let i = 0; i < N; i++) { const w = []; for (let d = -2; d <= 2; d++) { const q = c[Math.min(N - 1, Math.max(0, i + d))]; w.push(q); } w.sort((p, q) => p - q); h[i] = w[2]; } } /* filtro de mediana: tira picos (antena, spoiler, interior) */
  const uB = (i) => U0 + (U1 - U0) * i / N, med = (a, b) => { const v = []; for (let i = 0; i < N; i++) { const u = uB(i) + (U1 - U0) / N / 2; if (u >= a && u <= b) v.push(h[i]); } v.sort((p, q) => p - q); return v.length ? v[Math.floor(v.length / 2)] : 0.5; };
  /* teto = maior platô suavizado (ignora antena/spoiler) */
  const sm = h.map((_, i) => { let s = 0, c = 0; for (let d = -5; d <= 5; d++) { const q = i + d; if (q >= 0 && q < N) { s += h[q]; c++; } } return s / c; });
  let im = 0; for (let i = 0; i < N; i++) if (sm[i] > sm[im]) im = i;
  const hmax = sm[im]; let i0 = im, i1 = im; while (i0 > 0 && h[i0 - 1] >= hmax - 0.07) i0--; while (i1 < N - 1 && h[i1 + 1] >= hmax - 0.07) i1++;
  const uR0 = uB(i0), uR1 = uB(i1 + 1), hf = med(0.75, 0.92), hr = med(-0.98, -0.9);
  explo.prof = { h: h.map((q) => +q.toFixed(2)), hmax, uR0, uR1, hf, hr };
  let j = i1; while (j < N - 1 && h[j] > hf + 0.07) j++; const uWs = Math.min(uB(j), 0.85);
  let k = i0; while (k > 0 && h[k] > hr + 0.07) k--; const uRw = Math.max(uB(k + 1), -0.85);
  const cl = (a) => Math.max(-1.05, Math.min(1.05, a));
  if (tipo === 'capo') return { u: [cl(uWs + 0.01), 0.95], g: [Math.max(0, hf - 0.12), hf + 0.14] };
  if (tipo === 'parabrisa') return { u: [cl(uR1 - 0.03), cl(uWs + 0.02)], g: [Math.max(0, hf - 0.03), 1.2] };
  if (tipo === 'teto') return { u: [cl(uR0), cl(uR1)], g: [Math.max(0, hmax - 0.1), 1.2] };
  if (tipo === 'portamalas' && hr >= hmax - 0.1) { let q = 0; while (q < N - 1 && h[q] < hmax - 0.12) q++; return { u: [-0.97, Math.max(uB(q) + 0.08, -0.97 + 0.2)], g: [0.4, 1.2] }; } /* hatch/SUV: tampa traseira vai ate onde o teto comeca */
  if (tipo === 'portamalas') return { u: [-0.97, Math.max(cl(uRw), -0.97 + 0.28)], g: [Math.max(0, hr - 0.14), hr + 0.2] };
  if (tipo === 'portas') return { u: [cl(uR0 - 0.1), cl(uR1 + 0.1)] };
  return {};
}
function destacarMascara(z, passo2) {
  let cfg = (atual && MASCARA_ESPECIAL[atual.base || atual.id] && MASCARA_ESPECIAL[atual.base || atual.id][z]) || MASCARA[z], lista = malhas(); if (!cfg || !lista.length || !atual || !EXPL[z]) return false;
  const f = atual.frente || '+z', ex = f[1] === 'x', sg = f[0] === '+' ? 1 : -1;
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], amo = [[], [], []];
  lista.forEach((m) => {
    if (cfg.real && !m.visible) return; /* ignora o plano de sombra do model-viewer */
    m.updateWorldMatrix(true, false);
    const p = m.geometry.attributes.position, e = m.matrixWorld.elements;
    for (let i = 0; i < p.count; i += 3) {
      const x = p.getX(i), y = p.getY(i), w = p.getZ(i);
      const X = e[0] * x + e[4] * y + e[8] * w + e[12], Y = e[1] * x + e[5] * y + e[9] * w + e[13], Z = e[2] * x + e[6] * y + e[10] * w + e[14];
      if (X < mn[0]) mn[0] = X; if (Y < mn[1]) mn[1] = Y; if (Z < mn[2]) mn[2] = Z;
      if (X > mx[0]) mx[0] = X; if (Y > mx[1]) mx[1] = Y; if (Z > mx[2]) mx[2] = Z;
      if (cfg.real) { amo[0].push(X); amo[1].push(Y); amo[2].push(Z); }
    }
  });
  /* real: caixa robusta (percentis), ignora pecas soltas/distantes que alguns modelos trazem */
  if (cfg.real && amo[0].length > 100) for (let k = 0; k < 3; k++) { const a = amo[k].sort((p, q) => p - q), n = a.length; mn[k] = a[Math.floor(n * 0.004)]; mx[k] = a[Math.ceil(n * 0.996) - 1]; }
  const C = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2], D = [mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]];
  const L = ex ? D[0] : D[2], W = ex ? D[2] : D[0], H = D[1];
  const F = ex ? [sg, 0, 0] : [0, 0, sg], S = ex ? [0, 0, 1] : [1, 0, 0];
  const pint = new Set((atual.paint && atual.paint.materials) || []);
  const regra = VIDRO[z];
  const temVidro = lista.some((m) => ehVidro(m));
  const usa = (m) => {
    const mt = Array.isArray(m.material) ? m.material[0] : m.material; if (!mt) return false;
    if (cfg.mats) return cfg.mats.test(mt.name || '');
    if (cfg.tudo) return true;
    const v = ehVidro(m);
    if (regra === 'so') return temVidro ? v : true; /* modelo sem vidro separado: a mascara de forma ja restringe a area */
    if (v) return regra === 'incluir';
    return (pint.size && !cfg.todos) ? pint.has(mt.name) : true;
  };
  if (cfg.auto) { try { cfg = Object.assign({}, cfg, perfilAuto(cfg.auto, lista, C, F, S, mn[1], L / 2, W / 2, H)); } catch (er) {} }
  explo.dbg = { z, u: cfg.u, g: cfg.g, L, W, H };
  const mh = L / 2, c1 = (cfg.u[0] + cfg.u[1]) / 2 * mh, h1 = (cfg.u[1] - cfg.u[0]) / 2 * mh;
  let c2, h2;
  if (cfg.modo === 0) { c2 = 0; h2 = cfg.w * (W / 2); } else { c2 = (cfg.v[0] + cfg.v[1]) / 2 * H; h2 = (cfg.v[1] - cfg.v[0]) / 2 * H; }
  const gl = cfg.modo === 0 ? [cfg.g[0] * H, cfg.g[1] * H] : [cfg.g[0] * (W / 2), cfg.g[1] * (W / 2)];
  const un = {
    uF: { value: F }, uS: { value: S }, uCen: { value: C }, uDim: { value: [L / 2, W / 2, H, mn[1]] },
    uBox: { value: [c1, c2, h1, h2] }, uPar: { value: [cfg.modo, cfg.raio * L, gl[0], gl[1]] }, uN: { value: [cfg.dir[0], cfg.dir[1], cfg.dir[2], cfg.lim] }, uSt: { value: [1, 0.85] }
  };
  /* real, passo 1: centraliza a camera no carro (cameraTarget desloca o modelo) e refaz o calculo no passo 2, ja com o modelo na posicao final */
  if (cfg.real && !passo2) {
    try { const sy = Object.getOwnPropertySymbols(mv).find((s) => s.description === 'scene'), tg = mv[sy].getObjectByName('Target'), tp = tg ? tg.position : { x: 0, y: 0, z: 0 }; mv.cameraTarget = (C[0] - tp.x) + 'm ' + (mn[1] + 0.4 * H - tp.y) + 'm ' + (C[2] - tp.z) + 'm'; } catch (er) {}
    desfazerExplosao(); explo.zonaPend = z; renderizar();
    setTimeout(() => { if (explo.zonaPend !== z) return; explo.zonaPend = null; try { if (!destacarMascara(z, true)) desfazerExplosao(); } catch (er) { desfazerExplosao(); } }, 350);
    return true;
  }
  if (cfg.modo === 2) un.uBox.value = [cfg.eixos[0] * mh, cfg.eixos[1] * mh, cfg.rad * mh, cfg.rad * mh];
  desfazerExplosao();
  let alguma = false; const mm = [];
  lista.forEach((m) => {
    const mts = Array.isArray(m.material) ? m.material : [m.material];
    const ok = usa(m);
    mts.forEach((mt) => {
      if (!explo.mats.has(mt)) { explo.mats.set(mt, { transparent: mt.transparent, opacity: mt.opacity, depthWrite: mt.depthWrite }); mt.transparent = true; mt.opacity = Math.min(mt.opacity, 0.14); mt.depthWrite = false; }
      if (ok) { mascararMaterial(mt, un); alguma = true; mm.push(mt); mt.uniformsNeedUpdate = true; }
    });
  });
  if (!alguma) { desfazerExplosao(); return false; }
  explo.mascara = un; explo.mascMats = mm; explo.ativa = true; explo.zona = z;
  const cM = mv.getBoundingBoxCenter(), dM = mv.getDimensions();
  const mundoMod = (p) => { const tp = posAlvo(); return [p[0] - tp.x, p[1] - tp.y, p[2] - tp.z]; };
  const cx = ex ? C[0] + sg * c1 : C[0], cz = ex ? C[2] : C[2] + sg * c1;
  const cy = cfg.modo === 0 ? mn[1] + (cfg.g[0] + 0.08) * H : mn[1] + c2;
  let topo = mundoMod([cx, cy + 0.08 * H, cz]);
  if (cfg.real) { try { const sy = Object.getOwnPropertySymbols(mv).find((s) => s.description === 'scene'), tg = mv[sy].getObjectByName('Target'); topo = [cx - tg.position.x, mn[1] + 0.3 * H - tg.position.y, cz - tg.position.z]; } catch (er) {} }
  if (!cfg.real) { try { mv.cameraTarget = topo[0] + 'm ' + (topo[1] - 0.08 * H) + 'm ' + topo[2] + 'm'; } catch (er) {} }
  explo.pulso = numero(0.85, 1.0, { duration: 1.1, repeat: 3, repeatType: 'reverse', ease: 'easeInOut' }, (v) => { un.uSt.value = [1, v]; mm.forEach((x) => { x.uniformsNeedUpdate = true; }); renderizar(); });
  const et = mv.querySelector('.c3d-etq');
  if (et) {
    et.querySelector('b').textContent = LABEL_ZONA[z] || ZONAS[z].nome;
    try { mv.updateHotspot({ name: 'hotspot-etq', position: topo[0] + ' ' + topo[1] + ' ' + topo[2], normal: '0 1 0' }); } catch (er) {}
    et.hidden = false; et.style.opacity = '0';
    setTimeout(() => { if (explo.ativa) etiquetaEntra(et); }, 300);
  }
  renderizar();
  return true;
}
const RODAS_MASCARA = new Set(['toyota-hilux', 'fiat-strada']);
/* regioes especificas por modelo (quando as pecas do modelo 3D nao sao separaveis) */
const MASCARA_ESPECIAL = {
  'toyota-hilux': {
    'retrovisor': { auto: 'retrovisor', real: true, todos: true, modo: 1, u: [0.1, 0.3], v: [0.52, 0.74], g: [0.84, 1.3], dir: [0, 0, 1], lim: -0.3, raio: 0.03 },
    'farol': { real: true, todos: true, modo: 1, u: [0.86, 1.06], v: [0.46, 0.64], g: [0.45, 0.95], dir: [1, 0, 0], lim: -0.3, raio: 0.03 }
  },
  'chevrolet-tracker': {
    'farol': { real: true, todos: true, modo: 1, u: [0.86, 1.06], v: [0.38, 0.66], g: [0.3, 0.9], dir: [1, 0, 0], lim: -0.3, raio: 0.03 },
    'lanterna': { real: true, todos: true, modo: 1, u: [-1.06, -0.88], v: [0.4, 0.7], g: [0.35, 0.92], dir: [-1, 0, 0], lim: -0.3, raio: 0.03 },
    'retrovisor': { auto: 'retrovisor', real: true, todos: true, modo: 1, u: [0.1, 0.3], v: [0.52, 0.74], g: [0.84, 1.3], dir: [0, 0, 1], lim: -0.3, raio: 0.03 }
  },
  'fiat-strada': {
    'farol': { real: true, todos: true, modo: 1, u: [0.84, 1.06], v: [0.36, 0.64], g: [0.3, 0.9], dir: [1, 0, 0], lim: -0.3, raio: 0.03 },
    'lanterna': { real: true, todos: true, modo: 1, u: [-1.06, -0.86], v: [0.34, 0.66], g: [0.45, 0.95], dir: [-1, 0, 0], lim: -0.3, raio: 0.03 },
    'parabrisa': { real: true, todos: true, tudo: true, modo: 0, u: [-0.05, 0.5], w: 0.8, g: [0.4, 1.2], dir: [0.55, 0.83, 0], lim: 0.92, raio: 0.05 },
    'retrovisor': { real: true, todos: true, modo: 1, u: [0.12, 0.3], v: [0.52, 0.74], g: [0.82, 1.3], dir: [0, 0, 1], lim: -0.3, raio: 0.03 }
  }
};
function destacarZona(z, modo) {
  if (z === 'rodas' && !modo && atual && RODAS_MASCARA.has(atual.base || atual.id)) modo = 'mascara';
  if (!modo && atual && MASCARA_ESPECIAL[atual.base || atual.id] && MASCARA_ESPECIAL[atual.base || atual.id][z]) { try { if (destacarMascara(z)) return true; } catch (er) { desfazerExplosao(); } } /* modelos onde as pecas das rodas nao sao separaveis */
  if (MASCARA[z] && (z === 'rodas' ? modo === 'mascara' : !modo)) { try { if (destacarMascara(z)) return true; } catch (er) { desfazerExplosao(); } }
  desfazerExplosao();
  const lista = malhas(); if (!lista.length || !atual || !EXPL[z]) return false;
  const f = atual.frente || '+z', ex = f[1] === 'x', sg = f[0] === '+' ? 1 : -1;
  const mundo = [], mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  lista.forEach((m) => {
    m.updateWorldMatrix(true, false);
    const p = m.geometry.attributes.position, e = m.matrixWorld.elements, n = p.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const x = p.getX(i), y = p.getY(i), w = p.getZ(i);
      const X = e[0] * x + e[4] * y + e[8] * w + e[12], Y = e[1] * x + e[5] * y + e[9] * w + e[13], Z = e[2] * x + e[6] * y + e[10] * w + e[14];
      a[i * 3] = X; a[i * 3 + 1] = Y; a[i * 3 + 2] = Z;
      if (X < mn[0]) mn[0] = X; if (Y < mn[1]) mn[1] = Y; if (Z < mn[2]) mn[2] = Z;
      if (X > mx[0]) mx[0] = X; if (Y > mx[1]) mx[1] = Y; if (Z > mx[2]) mx[2] = Z;
    }
    mundo.push(a);
  });
  const C = { x: (mn[0] + mx[0]) / 2, y: (mn[1] + mx[1]) / 2, z: (mn[2] + mx[2]) / 2 }, D = { x: mx[0] - mn[0], y: mx[1] - mn[1], z: mx[2] - mn[2] };
  const L = ex ? D.x : D.z, W = ex ? D.z : D.x, H = D.y;
  const quadro = (x, y, zz) => [sg * ((ex ? x - C.x : zz - C.z) / (L / 2)), (y - mn[1]) / H, (ex ? zz - C.z : x - C.x) / (W / 2)];
  const grupos = []; let somaC = [0, 0, 0], nC = 0;
  const ehIlha = !!ILHA[z] && !modo;
  const chavesRodas = new Set();
  const infoTri = (w, idx, tt) => {
    const i0 = idx ? idx[tt * 3] : tt * 3, i1 = idx ? idx[tt * 3 + 1] : tt * 3 + 1, i2 = idx ? idx[tt * 3 + 2] : tt * 3 + 2;
    const ax = w[i0 * 3], ay = w[i0 * 3 + 1], az = w[i0 * 3 + 2], bx = w[i1 * 3], by = w[i1 * 3 + 1], bz = w[i1 * 3 + 2], cx = w[i2 * 3], cy = w[i2 * 3 + 1], cz = w[i2 * 3 + 2];
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const ln = Math.sqrt(nx * nx + ny * ny + nz * nz); if (!ln) return null; nx /= ln; ny /= ln; nz /= ln;
    const px = (ax + bx + cx) / 3, py = (ay + by + cy) / 3, pz = (az + bz + cz) / 3;
    if ((px - C.x) * nx + (py - C.y) * ny + (pz - C.z) * nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
    return [px, py, pz, nx, ny, nz];
  };
  let circulos = null;
  if (modo === 'circulo') {
    const cand = [];
    lista.forEach((m, k) => {
      const g = m.geometry, w = mundo[k], idx = g.index ? g.index.array : null, nT = Math.floor((idx ? idx.length : g.attributes.position.count) / 3);
      for (let tt = 0; tt < nT; tt++) { const inf = infoTri(w, idx, tt); if (!inf) continue; const q = quadro(inf[0], inf[1], inf[2]); const nw = ex ? inf[5] : inf[3]; if (q[1] < 0.4 && Math.abs(q[2]) > 0.5 && nw * q[2] > 0 && Math.abs(nw) > 0.55) cand.push([q[0], q[1], q[2] >= 0 ? 1 : -1, Math.abs(q[2])]); }
    });
    circulos = [];
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach((par) => {
      const lado = par[0], ponta = par[1];
      const pts = cand.filter((c) => c[2] === lado && (ponta > 0 ? c[0] > 0 : c[0] < 0)); if (pts.length < 20) return;
      const med = (arr) => { arr.sort((a, b) => a - b); return arr[Math.floor(arr.length / 2)]; };
      const cu = med(pts.map((p) => p[0])), cv = med(pts.map((p) => p[1]));
      const ds = pts.map((p) => Math.hypot((p[0] - cu) * (L / 2), (p[1] - cv) * H)).sort((a, b) => a - b);
      let rr = ds[Math.floor(ds.length * 0.6)] * 1.0; rr = Math.min(Math.max(rr, 0.1 * H), 0.3 * H);
      const perto = pts.filter((p) => Math.hypot((p[0] - cu) * (L / 2), (p[1] - cv) * H) < rr).map((p) => p[3]);
      const pw = perto.length ? med(perto) : 0.7;
      circulos.push({ lado, chave: lado + (ponta > 0 ? 'f' : 'r'), cu, cv, r: rr, pw });
    });
  }
  lista.forEach((m, k) => {
    if (VIDRO[z] === 'excluir' && ehVidro(m)) return; if (VIDRO[z] === 'so' && !ehVidro(m)) return;
    const g = m.geometry, w = mundo[k], idx = g.index ? g.index.array : null, nTri = Math.floor((idx ? idx.length : g.attributes.position.count) / 3);
    const id = soldar(w), tv = (t, j) => (idx ? idx[t * 3 + j] : t * 3 + j);
    const escolhidos = new Map();
    if (modo === 'circulo') {
      for (let tt = 0; tt < nTri; tt++) {
        const inf = infoTri(w, idx, tt); if (!inf) continue; const q = quadro(inf[0], inf[1], inf[2]); const nw = ex ? inf[5] : inf[3];
        if (Math.abs(q[2]) < 0.4) continue;
        for (let ci = 0; ci < circulos.length; ci++) { const c = circulos[ci]; if (c.lado !== (q[2] >= 0 ? 1 : -1) || Math.abs(Math.abs(q[2]) - c.pw) > 0.3) continue;
          if (Math.hypot((q[0] - c.cu) * (L / 2), (q[1] - c.cv) * H) < c.r) { let l = escolhidos.get(c.chave); if (!l) { l = { lado: c.lado, tris: [] }; escolhidos.set(c.chave, l); } l.tris.push(tt); break; } }
      }
    } else if (ehIlha) {
      componentes(idx, nTri, id, null).forEach((tris) => {
        const imn = [1e9, 1e9, 1e9], imx = [-1e9, -1e9, -1e9];
        for (let q = 0; q < tris.length; q++) for (let j = 0; j < 3; j++) { const vi = tv(tris[q], j); for (let a = 0; a < 3; a++) { const c = w[vi * 3 + a]; if (c < imn[a]) imn[a] = c; if (c > imx[a]) imx[a] = c; } }
        const c = quadro((imn[0] + imx[0]) / 2, (imn[1] + imx[1]) / 2, (imn[2] + imx[2]) / 2);
        const info = { n: tris.length, L, H, W, gy: imn[1] - mn[1], cu: c[0], cv: c[1], cw: c[2], sU: ex ? imx[0] - imn[0] : imx[2] - imn[2], sV: imx[1] - imn[1], sW: ex ? imx[2] - imn[2] : imx[0] - imn[0] };
        if (!ILHA[z](info)) return;
        const lado = c[2] >= 0 ? 1 : -1, chave = z === 'rodas' ? lado + (c[0] >= 0 ? 'f' : 'r') : '' + lado;
        if (z === 'rodas') chavesRodas.add(chave);
        let l = escolhidos.get(chave); if (!l) { l = { lado, tris: [] }; escolhidos.set(chave, l); }
        for (let q = 0; q < tris.length; q++) l.tris.push(tris[q]);
      });
    } else if (PELE[z] && modo !== 'caixa') {
      const cfg = PELE[z], G = 56, cel = (a) => Math.min(G - 1, Math.max(0, Math.floor((a + 1) / 2 * G)));
      const ok = new Uint8Array(nTri), CEL = new Int32Array(nTri), VAL = new Float32Array(nTri), NU = new Float32Array(nTri), NY = new Float32Array(nTri), NW = new Float32Array(nTri), LA = new Int8Array(nTri);
      const grade = new Float32Array(2 * G * G).fill(-1e9);
      for (let tt = 0; tt < nTri; tt++) {
        const inf = infoTri(w, idx, tt); if (!inf) continue; const q = quadro(inf[0], inf[1], inf[2]);
        if (!emBox(cfg.b, q, 0.12)) continue;
        const nu0 = sg * (ex ? inf[3] : inf[5]), ny0 = inf[4], nw0 = ex ? inf[5] : inf[3], la0 = q[2] >= 0 ? 1 : -1;
        if (!cfg.normal(nu0, ny0, nw0, la0)) continue;
        let lado = 0, ca, cb, val;
        if (cfg.eixo === 'y') { ca = cel(q[0]); cb = cel(q[2]); val = q[1]; }
        else if (cfg.eixo === 'w') { lado = q[2] >= 0 ? 1 : 0; ca = cel(q[0]); cb = cel(q[1] * 2 - 1); val = Math.abs(q[2]); }
        else { ca = cel(q[1] * 2 - 1); cb = cel(q[2]); val = cfg.sinal * q[0]; }
        const ci = (lado * G + ca) * G + cb; ok[tt] = 1; CEL[tt] = ci; VAL[tt] = val; LA[tt] = lado ? 1 : -1;
        NU[tt] = sg * (ex ? inf[3] : inf[5]); NY[tt] = inf[4]; NW[tt] = ex ? inf[5] : inf[3];
        if (val > grade[ci]) grade[ci] = val;
      }
      const sel0 = new Uint8Array(nTri);
      for (let tt = 0; tt < nTri; tt++) if (ok[tt] && VAL[tt] >= grade[CEL[tt]] - cfg.tol && cfg.normal(NU[tt], NY[tt], NW[tt], LA[tt])) sel0[tt] = 1;
      const viz = vizinhosTri(idx, nTri, id);
      const fin = limparBorda(sel0, viz, ok, nTri);
      const lista2 = []; for (let tt = 0; tt < nTri; tt++) if (fin[tt]) lista2.push(tt);
      if (lista2.length) {
        const comps = componentes(idx, nTri, id, lista2); let maior = 0; comps.forEach((c) => { if (c.length > maior) maior = c.length; });
        comps.forEach((c) => {
          if (c.length < 0.18 * maior) return;
          const vi = tv(c[0], 0); const qq = quadro(w[vi * 3], w[vi * 3 + 1], w[vi * 3 + 2]);
          const lado = EXPL[z].w ? (qq[2] >= 0 ? 1 : -1) : 0; const chave = '' + lado;
          let l = escolhidos.get(chave); if (!l) { l = { lado, tris: [], clip: true }; escolhidos.set(chave, l); }
          for (let q = 0; q < c.length; q++) l.tris.push(c[q]);
        });
      }
    } else {
      const sel = [];
      for (let t = 0; t < nTri; t++) {
        const i0 = tv(t, 0), i1 = tv(t, 1), i2 = tv(t, 2);
        const ax = w[i0 * 3], ay = w[i0 * 3 + 1], az = w[i0 * 3 + 2], bx = w[i1 * 3], by = w[i1 * 3 + 1], bz = w[i1 * 3 + 2], cx = w[i2 * 3], cy = w[i2 * 3 + 1], cz = w[i2 * 3 + 2];
        const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const ln = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= ln; ny /= ln; nz /= ln;
        const px = (ax + bx + cx) / 3, py = (ay + by + cy) / 3, pz = (az + bz + cz) / 3;
        if ((px - C.x) * nx + (py - C.y) * ny + (pz - C.z) * nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
        const q = quadro(px, py, pz), nu = sg * (ex ? nx : nz);
        if (REGIAO[z](q[0], q[1], q[2], nu, ny, ex ? nz : nx)) sel.push(t);
      }
      if (sel.length) {
        const comps = componentes(idx, nTri, id, sel); let maior = 0; comps.forEach((c) => { if (c.length > maior) maior = c.length; });
        comps.forEach((c) => {
          if (c.length < 0.18 * maior) return;
          const vi = tv(c[0], 0); const qq = quadro(w[vi * 3], w[vi * 3 + 1], w[vi * 3 + 2]);
          const lado = EXPL[z].w ? (qq[2] >= 0 ? 1 : -1) : 0; const chave = '' + lado;
          let l = escolhidos.get(chave); if (!l) { l = { lado, tris: [] }; escolhidos.set(chave, l); }
          for (let q = 0; q < c.length; q++) l.tris.push(c[q]);
        });
      }
    }
    if (!escolhidos.size) return;
    const marcados = new Uint8Array(nTri);
    escolhidos.forEach((l) => { for (let q = 0; q < l.tris.length; q++) marcados[l.tris[q]] = 1; });
    const fica = [];
    for (let t = 0; t < nTri; t++) if (!marcados[t]) fica.push(tv(t, 0), tv(t, 1), tv(t, 2));
    if (fica.length) { explo.restauros.push({ malha: m, indice: g.index || null }); g.setIndex(fica); }
    else { explo.restauros.push({ malha: m, visivel: m.visible }); m.visible = false; }
    escolhidos.forEach((l, chave) => {
      const ind = []; for (let q = 0; q < l.tris.length; q++) ind.push(tv(l.tris[q], 0), tv(l.tris[q], 1), tv(l.tris[q], 2));
      grupos.push({ malha: m, indices: ind, lado: l.lado, chave, clip: !!l.clip });
      for (let q = 0; q < l.tris.length; q++) { const vi = tv(l.tris[q], 0); somaC[0] += w[vi * 3]; somaC[1] += w[vi * 3 + 1]; somaC[2] += w[vi * 3 + 2]; nC++; }
    });
  });
  if (z === 'rodas' && !modo && chavesRodas.size < 4) { desfazerExplosao(); return destacarZona(z, 'mascara'); }
  if (!grupos.length || nC < 12) { desfazerExplosao(); if (!modo && ILHA[z] && PELE[z]) return destacarZona(z, 'pele'); if (modo !== 'caixa' && REGIAO[z]) return destacarZona(z, 'caixa'); return false; }
  const e = EXPL[z];
  const limitesMundo = (cfg, lado) => {
    const b = cfg.b, cl = ex ? C.x : C.z, cw = ex ? C.z : C.x;
    const u0 = cl + sg * b.u[0] * (L / 2), u1 = cl + sg * b.u[1] * (L / 2), lo = Math.min(u0, u1), hi = Math.max(u0, u1);
    let wlo, whi;
    if (lado) { const a = cw + lado * b.aw[0] * (W / 2), c = cw + lado * b.aw[1] * (W / 2); wlo = Math.min(a, c); whi = Math.max(a, c); }
    else { wlo = cw - b.aw[1] * (W / 2); whi = cw + b.aw[1] * (W / 2); }
    const y0 = mn[1] + b.v[0] * H, y1 = mn[1] + b.v[1] * H;
    return ex ? [[lo, y0, wlo], [hi, y1, whi]] : [[wlo, y0, lo], [whi, y1, hi]];
  };
  grupos.forEach((gr) => {
    const m = gr.malha, geo = new m.geometry.constructor();
    for (const nome in m.geometry.attributes) geo.setAttribute(nome, m.geometry.attributes[nome]);
    geo.setIndex(gr.indices);
    const peca = m.clone(false); peca.geometry = geo; peca.material = m.material.clone(); peca.material.side = 2; peca.userData = { c3dPeca: true };
    let un = null; if (gr.clip && PELE[z]) { const bb = limitesMundo(PELE[z], gr.lado); const me = m.matrixWorld.elements; un = cortar(peca.material, bb[0], bb[1], [me[12], me[13], me[14]]); }
    const pm = peca.material; if (pm.color) pm.color.setRGB(1, 0.3, 0.0); pm.map = null; if ('metalness' in pm) { pm.metalness = 0; pm.roughness = 0.6; } pm.transparent = false; pm.opacity = 1; if (pm.emissive) { pm.emissive.setRGB(1, 0.24, 0.0); pm.emissiveIntensity = 0.45; } pm.polygonOffset = true; pm.polygonOffsetFactor = -1; pm.polygonOffsetUnits = -1; laranjaFixo(pm);
    m.parent.add(peca);
    const ox = 0, oy = 0, oz = 0; /* sem deslocamento: a peca so fica laranja no lugar */
    const inv = m.parent.matrixWorld.clone().invert().elements;
    const lx = inv[0] * ox + inv[4] * oy + inv[8] * oz, ly = inv[1] * ox + inv[5] * oy + inv[9] * oz, lz = inv[2] * ox + inv[6] * oy + inv[10] * oz;
    explo.pecas.push({ peca, base: [peca.position.x, peca.position.y, peca.position.z], off: [lx, ly, lz], offW: [ox, oy, oz], un });
  });
  explo.offMundo = [0, 0, 0];
  lista.forEach((m) => { const mats = Array.isArray(m.material) ? m.material : [m.material]; mats.forEach((mt) => { if (!explo.mats.has(mt)) { explo.mats.set(mt, { transparent: mt.transparent, opacity: mt.opacity, depthWrite: mt.depthWrite }); mt.transparent = true; mt.opacity = Math.min(mt.opacity, 0.14); mt.depthWrite = false; mt.needsUpdate = true; } }); });
  explo.ativa = true; explo.zona = z;
  const cM = mv.getBoundingBoxCenter(), dM = mv.getDimensions();
  const cen = [somaC[0] / nC, somaC[1] / nC, somaC[2] / nC];
  const paraModelo = (p) => { const tp = posAlvo(); return [p[0] - tp.x, p[1] - tp.y, p[2] - tp.z]; };
  const mod = paraModelo(cen), ow = explo.offMundo;
  const alvo = [(mod[0] * 0.7 + cM.x * 0.3) + 0.4 * ow[0] * (dM.x / (D.x || 1)), (mod[1] * 0.7 + cM.y * 0.3) + 0.4 * ow[1] * (dM.y / (D.y || 1)), (mod[2] * 0.7 + cM.z * 0.3) + 0.4 * ow[2] * (dM.z / (D.z || 1))];
  try { mv.cameraTarget = alvo[0] + 'm ' + alvo[1] + 'm ' + alvo[2] + 'm'; } catch (er) {}
  const topo = paraModelo([cen[0] + ow[0], cen[1] + ow[1] + 0.06 * H, cen[2] + ow[2]]);
  explo.ctl = numero(0, 1, { type: 'spring', bounce: 0.14, visualDuration: 0.95 }, (s) => {
    for (let i = 0; i < explo.pecas.length; i++) { const p = explo.pecas[i]; p.peca.position.set(p.base[0] + p.off[0] * s, p.base[1] + p.off[1] * s, p.base[2] + p.off[2] * s); }
    renderizar();
  });
  explo.pulso = numero(0.45, 0.8, { duration: 1.4, repeat: 2, repeatType: 'reverse', ease: 'easeInOut' }, (v) => { for (let i = 0; i < explo.pecas.length; i++) { const mt = explo.pecas[i].peca.material; if (mt.emissive) mt.emissiveIntensity = v; } renderizar(); });
  const et = mv.querySelector('.c3d-etq');
  if (et) {
    et.querySelector('b').textContent = LABEL_ZONA[z] || ZONAS[z].nome;
    try { mv.updateHotspot({ name: 'hotspot-etq', position: topo[0] + ' ' + topo[1] + ' ' + topo[2], normal: '0 1 0' }); } catch (er) {}
    et.hidden = false; et.style.opacity = '0';
    setTimeout(() => { if (explo.ativa) etiquetaEntra(et); }, 420);
  }
  return true;
}
function etiquetaEntra(et) {
  if (MOTION && MOTION.animate) MOTION.animate(et, { opacity: [0, 1], transform: ['translateY(8px) scale(.92)', 'translateY(0) scale(1)'] }, { type: 'spring', bounce: 0.2, visualDuration: 0.45 });
  else { et.style.opacity = '1'; }
}
/* para o giro e devolve o carro ao angulo original: o auto-rotate gira o modelo, nao a camera */
function pararRotacao() { mv.removeAttribute('auto-rotate'); try { mv.resetTurntableRotation(0); } catch (er) {} $('c3d-gira').setAttribute('aria-pressed', 'false'); }
/* angulos de camera especificos por modelo (grau lateral a partir da frente, elevacao, distancia %) */
const CAM_ESPECIAL = { 'toyota-hilux': { 'farol': [0, 80, 62] } };
function focarZona(z) {
  pararRotacao();
  const Z = ZONAS[z], cam = (atual && CAM_ESPECIAL[atual.base || atual.id] && CAM_ESPECIAL[atual.base || atual.id][z]) || Z.cam; mv.cameraOrbit = vista(cam[0], cam[1], cam[2]);
  if (!EXPL[z]) { desfazerExplosao(); return; }
  setTimeout(() => { try { destacarZona(z); } catch (er) { desfazerExplosao(); } }, 60);
}
const mqCel = window.matchMedia('(max-width:720px)');
const gaveta = { estado: 'peek', arrasto: null };
function posGaveta() { const H = window.innerHeight, h = Math.round(H * 0.86); return { peek: h - 96, meio: h - Math.round(H * 0.5), cheio: 0 }; }
function aplicaY(y, animar) {
  const el = $('c3d-painel');
  if (MOTION && MOTION.animate) MOTION.animate(el, { y: y }, animar ? { type: 'spring', bounce: 0.1, visualDuration: 0.42 } : { duration: 0 });
  else el.style.transform = 'translateY(' + y + 'px)';
}
function irGaveta(estado, semAnim) {
  if (!mqCel.matches) return;
  gaveta.estado = estado; gaveta.y = posGaveta()[estado];
  aplicaY(gaveta.y, !semAnim);
  if (estado === 'meio' && !semAnim) { const rr = mv.getBoundingClientRect(); if (rr.top < 0 || rr.top > 40) window.scrollBy({ top: rr.top - 8, behavior: 'smooth' }); }
  if (estado === 'peek') { const pc = $('c3d-pc'); if (pc) pc.scrollTop = 0; }
}
function iniciarGaveta() {
  const painel = $('c3d-painel'), alca = $('c3d-alca'), cab = painel.querySelector('.c3d-ph');
  const comeca = (e) => {
    if (!mqCel.matches) return;
    gaveta.arrasto = { y0: e.clientY, base: gaveta.y, t0: performance.now(), ult: e.clientY, tU: performance.now(), v: 0, moveu: false };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (er) {}
  };
  const move = (e) => {
    const a = gaveta.arrasto; if (!a) return;
    const dy = e.clientY - a.y0; if (Math.abs(dy) > 4) a.moveu = true;
    const lim = posGaveta(); let y = Math.min(lim.peek, Math.max(0, a.base + dy));
    const agora = performance.now(); a.v = (e.clientY - a.ult) / Math.max(1, agora - a.tU); a.ult = e.clientY; a.tU = agora;
    gaveta.y = y; painel.style.transform = 'translateY(' + y + 'px)';
  };
  const fim = () => {
    const a = gaveta.arrasto; if (!a) return; gaveta.arrasto = null;
    if (!a.moveu) { irGaveta(gaveta.estado === 'peek' ? 'meio' : (gaveta.estado === 'meio' ? 'cheio' : 'meio')); return; }
    const lim = posGaveta(); const alvo = gaveta.y + a.v * 220;
    let melhor = 'peek', dist = 1e9;
    ['peek', 'meio', 'cheio'].forEach((k) => { const d = Math.abs(lim[k] - alvo); if (d < dist) { dist = d; melhor = k; } });
    irGaveta(melhor);
  };
  [alca, cab].forEach((el) => { el.addEventListener('pointerdown', comeca); el.addEventListener('pointermove', move); el.addEventListener('pointerup', fim); el.addEventListener('pointercancel', fim); });
  const raiz = $('c3d');
  if ('IntersectionObserver' in window) new IntersectionObserver((es) => { es.forEach((x) => raiz.classList.toggle('c3d-vivo', x.isIntersecting)); }, { threshold: 0.12 }).observe(raiz);
  else raiz.classList.add('c3d-vivo');
  const ajusta = () => { if (mqCel.matches) irGaveta(gaveta.estado, true); else { painel.style.transform = ''; } };
  window.addEventListener('resize', ajusta); if (mqCel.addEventListener) mqCel.addEventListener('change', ajusta);
  ajusta();
}

/* ===== Mapa de peças por sistemas (com contagem de produtos compatíveis) ===== */
const MAPA_CARRO = '<path class="corpo" d="M30 8 Q60 0 90 8 Q104 12 104 30 L106 190 Q106 232 60 234 Q14 232 14 190 L16 30 Q16 12 30 8Z"/>' +
  '<g class="z" data-z="radiador" tabindex="0" role="button"><path d="M26 8 Q60 -1 94 8 L92 22 Q60 15 28 22Z"/></g>' +
  '<g class="z" data-z="farol" tabindex="0" role="button"><rect x="19" y="24" width="20" height="9" rx="3"/><rect x="81" y="24" width="20" height="9" rx="3"/></g>' +
  '<g class="z" data-z="motor" tabindex="0" role="button"><path d="M32 36 Q60 30 88 36 L90 82 L30 82Z"/></g>' +
  '<g class="z" data-z="limpador" tabindex="0" role="button"><path d="M31 84 L89 84 L84 106 L36 106Z"/></g>' +
  '<g class="z" data-z="limpador" tabindex="0" role="button"><path d="M36 102 L80 91 M40 104 L86 98" fill="none" stroke-width="3" stroke-linecap="round"/></g>' +
  '<g class="dz"><rect x="36" y="108" width="48" height="46" rx="5"/></g>' +
  '<g class="z" data-z="portas" tabindex="0" role="button"><rect x="16" y="86" width="12" height="66" rx="4"/><rect x="92" y="86" width="12" height="66" rx="4"/></g>' +
  '<g class="z" data-z="retrovisor" tabindex="0" role="button"><circle cx="9" cy="92" r="6"/><circle cx="111" cy="92" r="6"/></g>' +
  '<g class="z" data-z="rodas" tabindex="0" role="button"><rect x="3" y="38" width="9" height="26" rx="3"/><rect x="108" y="38" width="9" height="26" rx="3"/><rect x="3" y="170" width="9" height="26" rx="3"/><rect x="108" y="170" width="9" height="26" rx="3"/></g>' +
  '<g class="dz"><path d="M32 158 L88 158 L90 204 L30 204Z"/></g>' +
  '<g class="z" data-z="lanterna" tabindex="0" role="button"><rect x="19" y="206" width="20" height="9" rx="3"/><rect x="81" y="206" width="20" height="9" rx="3"/></g>' +
  '<g class="z" data-z="escapamento" tabindex="0" role="button"><path d="M28 218 Q60 224 92 218 L90 228 Q60 236 30 228Z"/></g>';
const MAPA_NOS = {
  motor: [
    { k: 'radiador', x: 30, y: 24, w: 260, h: 34 }, { k: 'arrefecimento', x: 30, y: 74, w: 88, h: 44, t: 'Arrefecimento' }, { k: 'bateria', x: 202, y: 74, w: 88, h: 44 },
    { k: 'alternador', x: 30, y: 134, w: 88, h: 44 }, { k: 'motor', x: 126, y: 134, w: 68, h: 110 }, { k: 'turbo', x: 202, y: 134, w: 88, h: 44 },
    { k: 'distribuicao', x: 30, y: 190, w: 88, h: 44, t: 'Distribuição' }, { k: 'partida', x: 202, y: 190, w: 88, h: 44, t: 'Partida' },
    { k: 'bomba-comb', x: 30, y: 252, w: 88, h: 40, t: 'Bomba comb.' }, { k: 'motor-v6', x: 126, y: 252, w: 68, h: 40, t: 'Motor V6' }, { k: 'escapamento', x: 202, y: 252, w: 88, h: 40 }
  ],
  chassi: [
    { k: 'rodas', x: 14, y: 36, w: 40, h: 76, t: 'Rodas' }, { k: 'rodas', x: 266, y: 36, w: 40, h: 76, t: 'Rodas' },
    { k: 'freios', x: 62, y: 44, w: 52, h: 24 }, { k: 'freios', x: 206, y: 44, w: 52, h: 24 },
    { k: 'suspensao', x: 70, y: 76, w: 180, h: 28 }, { k: 'direcao', x: 100, y: 112, w: 120, h: 24 }, { k: 'lift', x: 100, y: 144, w: 120, h: 24, t: 'Kit lift' },
    { k: 'embreagem', x: 110, y: 184, w: 100, h: 28 }, { k: 'cambio', x: 110, y: 218, w: 100, h: 44 },
    { k: 'suspensao', x: 70, y: 330, w: 180, h: 28, t: 'Suspensão traseira' }, { k: 'rodas', x: 14, y: 306, w: 40, h: 76, t: 'Rodas' }, { k: 'rodas', x: 266, y: 306, w: 40, h: 76, t: 'Rodas' },
    { k: 'freios', x: 62, y: 296, w: 52, h: 24, t: 'Freios' }, { k: 'freios', x: 206, y: 296, w: 52, h: 24, t: 'Freios' },
    { k: 'escapamento', x: 236, y: 184, w: 66, h: 60, t: 'Escap.' }, { k: 'bomba-comb', x: 100, y: 384, w: 120, h: 44, t: 'Tanque e bomba' }
  ]
};
const MAPA_DECO = {
  motor: '<rect class="deco" x="8" y="8" width="304" height="300" rx="26"/><path class="deco" d="M160 58V74M74 118V134M246 118V134M160 244V252" fill="none"/>',
  chassi: '<path class="deco" d="M70 20h180q18 0 18 18v380q0 18-18 18H70q-18 0-18-18V38q0-18 18-18Z"/><path class="deco" d="M160 262V330" fill="none" stroke-dasharray="4 4"/><path class="deco" d="M160 168V184" fill="none"/>'
};
const MAPA_SIM = [['arrefecimento', 'Veja o líquido circulando e o termostato abrindo.'], ['lift', 'Compare altura e pneus antes e depois do kit lift.'], ['motor-v6', 'Motor V6 explodido com as peças clicáveis.'], ['corte-termostato', 'Termostato em corte, abrindo com a temperatura.'], ['corte-borboleta', 'Corpo de borboleta e o ar passando.'], ['corte-solenoide', 'Solenoide energizando e abrindo a passagem.'], ['corte-sensor-oleo', 'Sensor de pressão de óleo em corte.']];
const MAPA_ABAS = [['carroceria', 'Carroceria'], ['motor', 'Motor e arrefecimento'], ['chassi', 'Suspensão, freios e transmissão'], ['sim', 'Simuladores']];
let mapaVista = 'carroceria';
function contagemRotulo(z) { const n = contagemZona(z); return n == null ? null : n; }
function desenharNos(vista) {
  const nos = MAPA_NOS[vista], h = vista === 'motor' ? 316 : 446;
  return '<svg viewBox="0 0 320 ' + h + '" role="group" aria-label="Mapa de peças">' + MAPA_DECO[vista] + nos.map((n) => '<g class="nd" data-z="' + n.k + '" tabindex="0" role="button" aria-label="' + (ZONAS[n.k] ? ZONAS[n.k].nome : n.k) + '"><rect x="' + n.x + '" y="' + n.y + '" width="' + n.w + '" height="' + n.h + '" rx="9"/><text x="' + (n.x + n.w / 2) + '" y="' + (n.y + n.h / 2 + 4) + '" text-anchor="middle">' + (n.t || (ZONAS[n.k] ? ZONAS[n.k].nome : n.k)) + '</text></g>').join('') + '</svg>';
}
function mostrarVistaMapa(v) {
  mapaVista = v; const corpo = $('mp-corpo'); if (!corpo) return;
  document.querySelectorAll('.mp-abas button').forEach((b) => b.setAttribute('aria-selected', b.dataset.v === v ? 'true' : 'false'));
  if (v === 'sim') {
    corpo.innerHTML = '<div class="mp-sim"></div>'; const g = corpo.firstChild;
    MAPA_SIM.forEach((it) => { const n = contagemRotulo(it[0]); const b = el('button'); b.type = 'button'; b.dataset.z = it[0]; b.appendChild(el('b', null, ZONAS[it[0]].nome)); b.appendChild(el('small', null, it[1])); if (n != null) b.appendChild(el('em', null, n + (n === 1 ? ' produto' : ' produtos'))); g.appendChild(b); });
  } else if (v === 'carroceria') corpo.innerHTML = '<svg viewBox="-8 -8 136 256" role="group" aria-label="Mapa de peças, vista de cima">' + MAPA_CARRO + '</svg>';
  else corpo.innerHTML = desenharNos(v);
  corpo.querySelectorAll('svg [data-z]').forEach((g) => {
    const z = g.dataset.z, n = contagemRotulo(z);
    if (ZONAS[z]) g.setAttribute('aria-label', ZONAS[z].nome);
    if (n === 0) g.classList.add('sem');
    if (n) {
      const bb = g.getBBox(), cx = bb.x + bb.width - (v === 'carroceria' ? 2 : 6), cy = bb.y + (v === 'carroceria' ? 2 : 6);
      const bd = document.createElementNS('http://www.w3.org/2000/svg', 'g'); bd.setAttribute('class', 'bd'); bd.setAttribute('transform', 'translate(' + cx + ',' + cy + ')');
      const r = v === 'carroceria' ? 6 : 9; const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('r', r); const t = document.createElementNS('http://www.w3.org/2000/svg', 'text'); t.setAttribute('y', 3); if (v === 'carroceria') t.setAttribute('style', 'font-size:6px'); t.textContent = n > 99 ? '99+' : String(n);
      bd.appendChild(c); bd.appendChild(t); g.appendChild(bd);
    }
    if (z === zonaAtual) g.classList.add('ativo');
  });
  const leg = $('mp-leg'); if (leg) leg.textContent = CAT ? 'Os números mostram os produtos compatíveis com ' + (atual ? atual.model : 'o veículo') + '. Partes esmaecidas ainda não têm produtos.' : 'Toque numa parte para ver as peças compatíveis.';
}
function construirMapa() {
  if ($('c3d-mapa-pop')) return;
  const pop = el('div', 'c3d-mapa-pop'); pop.id = 'c3d-mapa-pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Mapa de peças');
  pop.innerHTML = '<div class="mp-cab"><strong>Mapa de peças</strong><span id="mp-veic"></span><button type="button" id="mp-x" aria-label="Fechar mapa">\u00d7</button></div><div class="mp-abas" role="tablist"></div><div class="mp-corpo" id="mp-corpo"></div><p class="mp-leg" id="mp-leg"></p>';
  $('c3d-palco').appendChild(pop);
  const abas = pop.querySelector('.mp-abas');
  MAPA_ABAS.forEach((a) => { const b = el('button', null, a[1]); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.v = a[0]; b.onclick = () => mostrarVistaMapa(a[0]); abas.appendChild(b); });
  $('mp-x').onclick = fecharMapa;
  const ir = (g) => { if (g && g.dataset.z) { fecharMapa(); escolher(g.dataset.z, true); } };
  $('mp-corpo').addEventListener('click', (e) => ir(e.target.closest('[data-z]')));
  $('mp-corpo').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { const g = e.target.closest('[data-z]'); if (g) { e.preventDefault(); ir(g); } } });
}
function abrirMapa() {
  construirMapa(); const pop = $('c3d-mapa-pop');
  $('mp-veic').textContent = atual ? atual.brand + ' ' + atual.model : '';
  let v = mapaVista; if (zonaAtual) { const sec = SECOES.find((sc) => sc[1].indexOf(zonaAtual) >= 0 || (ZONAS[zonaAtual] && ZONAS[zonaAtual].maq && sc[1].indexOf(ZONAS[zonaAtual].maq) >= 0)); if (sec) v = { 'Carroceria': 'carroceria', 'Motor e arrefecimento': 'motor', 'Suspensão, freios e direção': 'chassi', 'Transmissão': 'chassi', 'Elétrica': 'motor', 'Simuladores em corte': 'sim' }[sec[0]] || v; }
  mostrarVistaMapa(v); pop.classList.add('on'); track('c3d_mapa', { carro: atual && atual.id });
  setTimeout(() => { try { $('mp-x').focus(); } catch (er) {} }, 50);
}
function fecharMapa() { const pop = $('c3d-mapa-pop'); if (pop) pop.classList.remove('on'); }
function atualizarContagens() { const pop = $('c3d-mapa-pop'); if (pop) { $('mp-veic').textContent = atual ? atual.brand + ' ' + atual.model : ''; if (pop.classList.contains('on')) mostrarVistaMapa(mapaVista); } }
/* veículo sem modelo 3D da carroceria: o palco mostra o aviso e o mapa de peças */
function atualizarSemCarro(c) {
  const palco = $('c3d-palco'); let b = palco.querySelector('.c3d-semcarro');
  if (!b) {
    b = el('div', 'c3d-semcarro');
    b.innerHTML = '<div><svg viewBox="0 0 120 240"><path d="M30 8 Q60 0 90 8 Q104 12 104 30 L106 190 Q106 232 60 234 Q14 232 14 190 L16 30 Q16 12 30 8Z"/><path d="M31 84 L89 84 L84 106 L36 106ZM36 108h48v46H36Z"/></svg><strong></strong><p>Este veículo ainda não tem modelo 3D da carroceria. Use o mapa para ver as peças e os simuladores.</p><button type="button">Abrir o mapa de peças</button></div>';
    b.querySelector('button').onclick = abrirMapa; palco.insertBefore(b, palco.firstChild);
  }
  b.querySelector('strong').textContent = c ? c.brand + ' ' + c.model : '';
  if (c && !c.file) { const cr = $('c3d-credito'); if (cr) cr.textContent = ''; if (!atualizarSemCarro.jaAbriu) { atualizarSemCarro.jaAbriu = true; setTimeout(abrirMapa, 500); } }
}
function marcarZona(z) {
  document.querySelectorAll('#c3d-mapa-pop [data-z]').forEach((g) => g.classList.toggle('ativo', g.dataset.z === z));
  document.querySelectorAll('.c3d-mapa .z').forEach((g) => g.classList.toggle('on', g.dataset.z === z));
  document.querySelectorAll('.c3d-zonas button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.z === z));
}

let motor = null, motorTipo = null, motorSeq = 0, motorTimer = 0, motor360 = false, ver360 = false, selMotor = null, ctlTimer = 0;
/* nomes dos rótulos sobre o modelo 3D (a peça principal de cada modelo tem um nome mais claro) */
const ROTULO_PRINCIPAL = { motor: 'Bloco do motor', 'motor-v6': 'Bloco do motor', arrefecimento: 'Bloco do motor', radiador: 'Radiador', cambio: 'Carcaça do câmbio', suspensao: 'Suspensão', lift: 'Chassi', freios: 'Disco de freio', escapamento: 'Escapamento', embreagem: 'Embreagem', turbo: 'Turbo', alternador: 'Alternador', bateria: 'Bateria', partida: 'Carcaça', 'bomba-comb': 'Bomba', direcao: 'Caixa de direção', limpador: 'Mecanismo', distribuicao: 'Correia dentada', farol: 'Carcaça do farol', lanterna: 'Carcaça', retrovisor: 'Carcaça', rodas: 'Roda', portas: 'Painel da porta', 'corte-termostato': 'Carcaça', 'corte-borboleta': 'Corpo', 'corte-solenoide': 'Corpo', 'corte-sensor-oleo': 'Corpo' };
function rotulosModelo(tipo) {
  const mapa = {}, nome = (k) => (k === tipo ? (ROTULO_PRINCIPAL[k] || ZONAS[k].nome) : ZONAS[k].nome);
  [tipo].concat(GRUPO_CHAVES[tipo] || []).forEach((k) => { if (!ZONAS[k]) return; mapa[k] = { nome: nome(k), n: CAT ? contagemZona(k) : null }; });
  return mapa;
}
let rotLigados = (function () { const q = ler('c3d_rot'); if (q) return q === '1'; return !matchMedia('(pointer: coarse)').matches; })();
/* Modelos reais (.glb) por peça: { 'farol': 'https://.../farol.glb' }. Veja LEIA-ME-MODELOS-REAIS.md */
const MODELOS_REAIS = {};
/* Giro 360° com fotos por peça: { 'farol': { base: 'https://.../farol/', n: 36, ext: 'jpg', pad: 2, inicio: 1 } } */
const GIROS_360 = {};
let qualAlta = (function () { const q = ler('c3d_qual'); if (q) return q === '1'; return !(matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 700); })();
function sincronizarMotor() { if (motor) motor.selecionar(selMotor || (zonaAtual && zonaAtual !== motorTipo ? zonaAtual : null)); }
function setExplodir(on) { if (motor) motor.explodir(on); const b = $('c3d-explodir'); if (b) b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
function avisar(txt) {
  let a = $('c3d-aviso'); if (!a) { a = el('div', 'c3d-aviso'); a.id = 'c3d-aviso'; $('c3d-palco').appendChild(a); }
  a.textContent = txt; a.classList.add('on'); clearTimeout(a._t); a._t = setTimeout(() => a.classList.remove('on'), 3800);
}
/* controles do simulador (sliders e interruptores), sincronizados com o modelo */
function desenharControles() {
  clearInterval(ctlTimer); const antigo = $('c3d-ctl'); if (antigo) antigo.remove();
  if (!motor || !motor.controles || !motor.controles.length) return;
  const c = el('div', 'c3d-ctl'); c.id = 'c3d-ctl'; const sync = [];
  motor.controles.forEach((ct) => {
    if (ct.tipo === 'toggle') {
      const lb = el('label', 't'); const inp = document.createElement('input'); inp.type = 'checkbox'; inp.checked = !!ct.valor;
      inp.onchange = () => motor.definir(ct.id, inp.checked); lb.appendChild(inp); lb.appendChild(document.createTextNode(ct.nome)); c.appendChild(lb);
      sync.push(() => { inp.checked = !!ct.valor; });
    } else {
      const lb = el('label'); const topo = el('span', 'l'); const vl = el('b', null, ct.fmt(ct.valor)); topo.appendChild(el('span', null, ct.nome)); topo.appendChild(vl);
      const inp = document.createElement('input'); inp.type = 'range'; inp.min = ct.min; inp.max = ct.max; inp.step = ct.passo; inp.value = ct.valor; inp.setAttribute('aria-label', ct.nome);
      inp.oninput = () => { motor.definir(ct.id, +inp.value); vl.textContent = ct.fmt(+inp.value); };
      lb.appendChild(topo); lb.appendChild(inp); c.appendChild(lb);
      sync.push(() => { if (document.activeElement !== inp) inp.value = ct.valor; vl.textContent = ct.fmt(ct.valor); });
    }
  });
  $('c3d-palco').appendChild(c); ctlTimer = setInterval(() => sync.forEach((f) => f()), 250);
}
function atualizarBotoes() {
  const t = (id, off) => { const b = $(id); if (b) b.classList.toggle('c3d-off', !!off); };
  t('c3d-explodir', !motor || motor360); t('c3d-qual', !motor || motor360 || !motor.qualidade); t('c3d-ar', !motor || motor360 || !motor.exportarGLB); t('c3d-360', !motorTipo || !GIROS_360[motorTipo]); t('c3d-rotulos', !motor || motor360 || !motor.rotulos);
  const rb = $('c3d-rotulos'); if (rb) rb.setAttribute('aria-pressed', rotLigados ? 'true' : 'false');
  const q = $('c3d-qual'); if (q) q.setAttribute('aria-pressed', qualAlta ? 'true' : 'false');
  const b3 = $('c3d-360'); if (b3) b3.setAttribute('aria-pressed', motor360 ? 'true' : 'false');
}
/* realidade aumentada: gera um .glb do modelo atual e abre no visualizador de AR do aparelho */
async function abrirAR() {
  if (!motor || !motor.exportarGLB) { avisar('Realidade aumentada indisponível para este modelo.'); return; }
  avisar('Preparando a realidade aumentada\u2026');
  try {
    const blob = await motor.exportarGLB(); const url = URL.createObjectURL(blob);
    const v = document.createElement('model-viewer'); v.setAttribute('ar', ''); v.setAttribute('ar-modes', 'webxr scene-viewer quick-look'); v.setAttribute('ar-placement', 'floor');
    v.setAttribute('loading', 'eager'); v.setAttribute('reveal', 'auto'); v.style.cssText = 'position:fixed;left:0;top:0;width:320px;height:320px;opacity:0;pointer-events:none;z-index:-1'; v.src = url; document.body.appendChild(v);
    await new Promise((ok, no) => { v.addEventListener('load', ok, { once: true }); v.addEventListener('error', no, { once: true }); });
    if (v.canActivateAR) { v.activateAR(); track('c3d_ar', { tipo: motorTipo }); } else avisar('Seu aparelho não abre realidade aumentada. Experimente no celular.');
    setTimeout(() => { v.remove(); URL.revokeObjectURL(url); }, 180000);
  } catch (er) { avisar('Não foi possível gerar o modelo para realidade aumentada.'); }
}
/* mostra no palco o modelo 3D da peça (motor, freios, suspensão...) no lugar do carro, com troca suave */
function mostrarMotor(tipo, forcar) {
  const palco = $('c3d-palco'), box = $('c3d-motor3d');
  clearTimeout(motorTimer);
  palco.classList.add('c3d-modo-motor');
  const quer360 = ver360 && !!GIROS_360[tipo];
  if (motor && motorTipo === tipo && motor360 === quer360 && !forcar) { sincronizarMotor(); return; }
  const meu = ++motorSeq;
  const onParte = (k) => { if (ZONAS[k]) escolher(k, false); };
  const carregar = () => {
    if (meu !== motorSeq) return;
    if (motor) { motor.destruir(); motor = null; motorTipo = null; }
    desenharControles(); atualizarBotoes();
    box.classList.remove('c3d-troca'); box.textContent = ''; box.appendChild(el('div', 'c3d-motor-msg', 'Carregando modelo 3D\u2026'));
    const opc = { onParte: onParte, qualidade: qualAlta ? 'alta' : 'leve', rotulos: rotulosModelo(tipo), rotulosLigados: rotLigados };
    import(tipo === 'motor' ? MOTOR_JS : MAQUINAS_JS).then((mod) => {
      if (meu !== motorSeq || !palco.classList.contains('c3d-modo-motor')) return null;
      box.textContent = '';
      if (tipo === 'motor') return mod.montarMotor(box, opc);
      if (quer360) return mod.montarGiro360(box, GIROS_360[tipo], opc);
      if (MODELOS_REAIS[tipo]) return mod.montarMaquinaGLB(box, MODELOS_REAIS[tipo], opc);
      return mod.montarMaquina(box, tipo, opc);
    }).then((inst) => {
      if (!inst) return;
      if (meu !== motorSeq) { try { inst.destruir(); } catch (er) {} return; }
      motor = inst; motorTipo = tipo; motor360 = quer360;
      box.appendChild(el('div', 'c3d-motor-dica', quer360 ? 'Arraste para girar' : 'Arraste para girar \u00b7 clique em uma peça'));
      const b = $('c3d-explodir'); if (b) b.setAttribute('aria-pressed', motor.estaExpandido() ? 'true' : 'false');
      desenharControles(); atualizarBotoes(); sincronizarMotor();
    }).catch(() => {
      if (meu !== motorSeq) return;
      box.textContent = '';
      box.appendChild(el('div', 'c3d-motor-msg', 'Não foi possível carregar o modelo 3D. Use a lista de peças ao lado.'));
      track('c3d_motor_erro', { tipo: tipo });
    });
  };
  if (motor) { box.classList.add('c3d-troca'); motorTimer = setTimeout(carregar, 240); } else carregar();
}
function esconderMotor() {
  motorSeq++; clearTimeout(motorTimer); clearInterval(ctlTimer);
  $('c3d-palco').classList.remove('c3d-modo-motor');
  const antigo = motor; motor = null; motorTipo = null; motor360 = false; atualizarBotoes();
  if (antigo) setTimeout(() => { try { antigo.destruir(); } catch (er) {} }, 900); /* destrói depois do fade de saída */
}
/* diagnóstico por sintoma: abre o modelo certo e destaca as peças suspeitas */
function perguntaDiag(sint) {
  emDiag = true; emGuia = false; mostrarBusca(false);
  zonaAtual = sint.modelo; marcarZona(sint.modelo); $('c3d-dica').classList.add('off'); sincronizarUrl(sint.modelo);
  track('c3d_diagnostico', { carro: atual.id, sintoma: sint.id });
  selMotor = null; mostrarMotor(sint.modelo); irGaveta('meio'); seq++;
  $('c3d-voltar').hidden = false; rotuloVoltar('Início'); $('c3d-ph-tag').textContent = 'Diagnóstico por sintoma'; $('c3d-ph-tit').textContent = sint.nome; entradaTitulo();
  $('c3d-ph-sub').textContent = sint.pergunta.texto;
  const box = $('c3d-pc'); box.textContent = ''; const l = el('div', 'c3d-mods');
  sint.pergunta.opcoes.forEach((op) => { const b = el('button'); b.type = 'button'; b.appendChild(el('span', null, op.r)); b.onclick = () => diagnosticar(Object.assign({}, sint, { pergunta: null, suspeitos: op.suspeitos, texto: op.texto || sint.texto })); l.appendChild(b); });
  const nb = el('button'); nb.type = 'button'; nb.appendChild(el('span', null, 'Não sei dizer')); nb.onclick = () => diagnosticar(Object.assign({}, sint, { pergunta: null })); l.appendChild(nb);
  box.appendChild(l);
  $('c3d-ver').hidden = true; const vm = $('c3d-ver-modelo'); vm.hidden = false; vm.href = urlBusca(atual.brand + ' ' + atual.model); vm.textContent = 'Todas as peças do ' + atual.model;
}
let emGuia = false, guiaZ = null, guiaPasso = 0;
function botaoGuia(z) {
  const g = guiaChave(z); if (!g) return null;
  const b = el('button', 'c3d-btn sec', 'Como instalar (passo a passo 3D)'); b.type = 'button'; b.style.cssText = 'margin:10px 0 0;width:100%;border:0;cursor:pointer;font-family:inherit';
  b.onclick = () => abrirGuia(z, 0); return b;
}
function abrirGuia(z, i) {
  const k = guiaChave(z); if (!k) return; const gd = GUIAS[k], n = gd.passos.length; i = Math.max(0, Math.min(n - 1, i));
  const primeira = !(emGuia && guiaZ === z); emGuia = true; guiaZ = z; guiaPasso = i; emDiag = false; seq++;
  const mq = ZONAS[z].maq || z; zonaAtual = mq; mostrarBusca(false); mostrarMotor(mq);
  const pst = gd.passos[i]; selMotor = pst.ver && pst.ver.length ? pst.ver : null; sincronizarMotor(); if (motor) motor.explodir(pst.abrir !== false && (pst.abrir === true || motor.estaExpandido()));
  if (primeira) track('c3d_guia', { parte: z, carro: atual && atual.id });
  $('c3d-voltar').hidden = false; rotuloVoltar(ZONAS[z].nome); $('c3d-ph-tag').textContent = 'Como instalar \u00b7 ' + atual.model; $('c3d-ph-tit').textContent = gd.titulo; entradaTitulo();
  $('c3d-ph-sub').textContent = 'Passo ' + (i + 1) + ' de ' + n;
  const box = $('c3d-pc'); box.textContent = '';
  const meta = el('div', 'c3d-guia-meta'); [['Tempo', gd.tempo], ['Dificuldade', gd.nivel]].forEach((m) => { const c = el('span'); c.appendChild(el('small', null, m[0])); c.appendChild(el('b', null, m[1])); meta.appendChild(c); }); box.appendChild(meta);
  const bar = el('div', 'c3d-guia-bar'); bar.appendChild(el('i')); bar.firstChild.style.width = ((i + 1) / n * 100) + '%'; box.appendChild(bar);
  const c = el('div', 'c3d-guia-passo'); c.appendChild(el('b', null, (i + 1) + '. ' + pst.t)); c.appendChild(el('p', null, pst.d)); box.appendChild(c);
  const nav = el('div', 'c3d-guia-nav');
  const ant = el('button', 'c3d-btn sec', 'Anterior'); ant.type = 'button'; ant.disabled = i === 0; ant.onclick = () => abrirGuia(z, i - 1);
  const prox = el('button', 'c3d-btn', i === n - 1 ? 'Concluir' : 'Próximo passo'); prox.type = 'button'; prox.onclick = () => { if (i === n - 1) { emGuia = false; escolher(z, true); } else abrirGuia(z, i + 1); };
  nav.appendChild(ant); nav.appendChild(prox); box.appendChild(nav);
  const fr = el('div', 'c3d-guia-ferr'); fr.appendChild(el('small', null, 'Ferramentas e materiais')); fr.appendChild(el('p', null, gd.ferr.join(' \u00b7 '))); box.appendChild(fr);
  box.appendChild(el('p', 'c3d-guia-aviso', 'Orientação geral. Siga o manual do seu veículo, use equipamentos de segurança e procure um profissional se tiver dúvida.'));
  const lista = el('ol', 'c3d-guia-lista'); gd.passos.forEach((x, j) => { const li = el('li', j === i ? 'on' : ''); const b = el('button', null, x.t); b.type = 'button'; b.onclick = () => abrirGuia(z, j); li.appendChild(b); lista.appendChild(li); }); box.appendChild(lista);
  $('c3d-ver').hidden = true; $('c3d-ver-modelo').hidden = true;
}
function diagnosticar(sint) {
  if (sint.pergunta) { perguntaDiag(sint); return; }
  zonaAtual = sint.modelo; marcarZona(sint.modelo); $('c3d-dica').classList.add('off'); sincronizarUrl(sint.modelo);
  track('c3d_diagnostico', { carro: atual.id, sintoma: sint.id });
  selMotor = sint.suspeitos; mostrarMotor(sint.modelo); irGaveta('meio'); seq++;
  emDiag = true; mostrarBusca(false); $('c3d-voltar').hidden = false; rotuloVoltar('Início'); $('c3d-ph-tag').textContent = 'Diagnóstico por sintoma'; $('c3d-ph-tit').textContent = sint.nome; entradaTitulo();
  $('c3d-ph-sub').textContent = sint.texto;
  const box = $('c3d-pc'); box.textContent = '';
  const w = el('div', 'c3d-rel'); w.appendChild(el('span', null, 'Peças suspeitas. Clique para ver os produtos.'));
  const c = el('div', 'c3d-rel-c');
  sint.suspeitos.forEach((k) => { const b = el('button', 'c3d-chip', ZONAS[k].nome); b.type = 'button'; b.onclick = () => escolher(k, true); c.appendChild(b); });
  w.appendChild(c); box.appendChild(w);
  $('c3d-ver').hidden = true; const vm = $('c3d-ver-modelo'); vm.hidden = false; vm.href = urlBusca(atual.brand + ' ' + atual.model); vm.textContent = 'Todas as peças do ' + atual.model;
}
function escolher(z, mover) {
  if (REDIR_CARRO[z]) z = REDIR_CARRO[z];
  else if (!ZONAS[z] || !ZONAS[z].maq) { avisar('Esta parte ainda não tem modelo 3D.'); return; }
  selMotor = null; emDiag = false; emGuia = false;
  zonaAtual = z; marcarZona(z); $('c3d-dica').classList.add('off'); sincronizarUrl(z); track('c3d_parte', { carro: atual.id, parte: z, origem: mover ? 'lista' : 'clique3d' });
  const Z = ZONAS[z];
  if (Z.maq) mostrarMotor(Z.maq); else esconderMotor();
  if (mover || EXPL[z]) mv.querySelector('.c3d-pin').hidden = true; focarZona(z); irGaveta('meio');
  mostrarPecas(z);
}

function rotuloVoltar(t) {
  const b = $('c3d-voltar'); if (!b) return;
  const nos = [...b.childNodes].filter((n) => n.nodeType === 3);
  if (nos.length) nos[nos.length - 1].textContent = t; else b.appendChild(document.createTextNode(t));
}
function rotuloAnterior(z) { const mq = ZONAS[z].maq; if (mq && mq !== z) return ZONAS[mq].nome; const sx = sistemaDe(mq || z); return sx ? sx.nome : 'Início'; }
function trilha(z) { const mq = ZONAS[z].maq, sx = sistemaDe(mq || z), t = [atual.model]; if (sx) t.push(sx.nome); if (mq && mq !== z) t.push(ZONAS[mq].nome); return t.join(' \u203a '); }
function numProdutosSis(chaves) { if (!CAT) return null; let n = 0; chaves.forEach((k) => { n += contagemZona(k) || 0; }); return n; }
function mostrarBusca(on) { const b = $('c3d-bz'); if (b) b.style.display = on ? '' : 'none'; }
function garantirBusca() {
  if ($('c3d-bz')) return;
  const ph = document.querySelector('.c3d-ph'); if (!ph) return;
  const w = el('div', 'c3d-bz'); w.id = 'c3d-bz';
  w.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg><input id="c3d-bz-in" type="search" placeholder="Buscar peça (ex.: cabeçote, freio, farol)" autocomplete="off" aria-label="Buscar peça ou sistema">';
  ph.insertAdjacentElement('afterend', w);
  w.querySelector('input').addEventListener('input', (e) => renderBuscaZona(e.target.value));
}
let idxBusca = null;
function indiceBusca() {
  if (idxBusca) return idxBusca;
  idxBusca = Object.keys(ZONAS).filter((k) => ZONAS[k].maq).map((k) => {
    const Z = ZONAS[k], mq = Z.maq, sx = sistemaDe(mq), caminho = [sx ? sx.nome : null, mq !== k ? ZONAS[mq].nome : null].filter(Boolean).join(' \u203a ');
    return { k: k, nome: Z.nome, caminho: caminho, prin: mq === k, t: semAcento((Z.nome + ' ' + Z.termo + ' ' + caminho).toLowerCase()) };
  });
  return idxBusca;
}
let tBuscaEv = 0;
function renderBuscaZona(q) {
  const box = $('c3d-pc'), termo = semAcento(String(q || '').toLowerCase().trim());
  if (termo.length < 2) { if (buscaAtiva) { buscaAtiva = false; if (zonaAtual && !emDiag) mostrarPecas(zonaAtual); else painelInicial(sistemaAtual); } return; }
  buscaAtiva = true; seq++;
  const ws = termo.split(/\s+/);
  const res = indiceBusca().filter((i) => ws.every((w) => i.t.indexOf(w) >= 0)).sort((a, b) => (b.prin - a.prin) || (a.nome.length - b.nome.length)).slice(0, 10);
  const prods = CAT ? CAT.produtos.filter((pr) => ws.every((w) => semAcento((pr.nome + ' ' + (pr.sku || '') + ' ' + (pr.oem || []).join(' ')).toLowerCase()).indexOf(w) >= 0)).slice(0, 6).map((pr) => { const sc = statusCompat(pr); return Object.assign({}, pr, { img: pr.img || pr.imagem || '', preco: fmtPreco(pr.preco), preco_de: fmtPreco(pr.preco_de), _st: sc.st, _msg: sc.msg }); }) : [];
  clearTimeout(tBuscaEv); tBuscaEv = setTimeout(() => track('c3d_busca_zona', { termo: termo, resultados: res.length + prods.length, carro: atual && atual.id }), 900);
  box.textContent = '';
  if (!res.length && !prods.length) {
    const v = el('div', 'c3d-vazio'); v.appendChild(el('strong', null, 'Nenhuma peça com esse nome')); v.appendChild(document.createTextNode('Tente outra palavra, ou peça um orçamento: avisamos quando tivermos.'));
    const a = el('button', 'c3d-btn sec', 'Pedir orçamento desta peça'); a.type = 'button'; a.style.cssText = 'margin-top:12px;width:100%;border:0;cursor:pointer;font-family:inherit'; a.onclick = () => abrirLead('orcamento', { peca: q }); v.appendChild(a);
    const b = el('a', 'c3d-btn sec', 'Buscar \u201c' + q + '\u201d na loja'); b.href = urlBusca(q); b.style.marginTop = '8px'; v.appendChild(b); box.appendChild(v); return;
  }
  if (res.length) {
    const l = el('div', 'c3d-mods');
    res.forEach((i) => {
      const b = el('button'); b.type = 'button'; const t = el('span'); t.appendChild(el('b', null, i.nome)); t.appendChild(el('small', null, i.caminho)); b.appendChild(t);
      const n = CAT ? contagemZona(i.k) : null; if (n != null) b.appendChild(el('em', n ? 'tem' : '', n ? n + (n === 1 ? ' produto' : ' produtos') : 'sem produtos'));
      b.onclick = () => { $('c3d-bz-in').value = ''; buscaAtiva = false; escolher(i.k, true); }; l.appendChild(b);
    });
    box.appendChild(l);
  }
  if (prods.length) { box.appendChild(el('div', 'c3d-sec-t', 'Produtos')); const ul = el('ul', 'c3d-lista'); montarItens(ul, prods, 'busca', 'busca'); box.appendChild(ul); }
}
/* início: escolha do sistema; com sisId: modelos do sistema */
function painelInicial(sisId) {
  esconderMotor(); sistemaAtual = sisId || null; emDiag = false; buscaAtiva = false;
  marcarZona(null); mv.querySelector('.c3d-pin').hidden = true;
  const sx = sisId ? SISTEMAS.find((x) => x.id === sisId) : null, veic = atual.brand + ' ' + atual.model;
  $('c3d-voltar').hidden = !sx; rotuloVoltar('Início');
  $('c3d-ph-tag').textContent = sx ? atual.model : 'Peças para ' + veic;
  $('c3d-ph-tit').textContent = sx ? sx.nome : 'O que você procura?'; entradaTitulo();
  $('c3d-ph-sub').textContent = sx ? sx.desc : 'Escolha um sistema, busque uma peça ou descreva o problema.';
  garantirBusca(); mostrarBusca(true); const inp = $('c3d-bz-in'); if (inp) inp.value = '';
  const box = $('c3d-pc'); box.textContent = '';
  if (!sx) {
    const dt = document.createElement('details'); dt.className = 'c3d-diag';
    const sm = document.createElement('summary'); sm.innerHTML = '<span>Não sabe qual peça precisa?</span><b>Diagnóstico por sintoma</b>'; dt.appendChild(sm);
    const dg = el('div', 'c3d-diag-b'); SINTOMAS.forEach((sn) => { const b = el('button', null, sn.nome); b.type = 'button'; b.onclick = () => diagnosticar(sn); dg.appendChild(b); }); dt.appendChild(dg); box.appendChild(dt);
    box.appendChild(el('div', 'c3d-sec-t', 'Escolha o sistema'));
    const g = el('div', 'c3d-sis');
    SISTEMAS.forEach((x) => {
      const b = el('button'); b.type = 'button'; b.innerHTML = x.icone; b.appendChild(el('b', null, x.nome));
      const n = numProdutosSis(x.chaves);
      b.appendChild(el('small', null, x.chaves.length + (x.chaves.length === 1 ? ' modelo 3D' : ' modelos 3D') + (n != null ? ' \u00b7 ' + n + (n === 1 ? ' produto' : ' produtos') : '')));
      b.onclick = () => { track('c3d_sistema', { carro: atual.id, sistema: x.id }); painelInicial(x.id); }; g.appendChild(b);
    });
    box.appendChild(g);
  } else {
    const l = el('div', 'c3d-mods');
    sx.chaves.forEach((k) => {
      const Z = ZONAS[k], np = (GRUPO_CHAVES[k] || []).length;
      const b = el('button'); b.type = 'button'; b.dataset.z = k; const t = el('span'); t.appendChild(el('b', null, Z.nome)); t.appendChild(el('small', null, np ? np + ' peças clicáveis em 3D' : 'Modelo 3D'));
      b.appendChild(t); const n = CAT ? contagemZona(k) : null; if (n != null) b.appendChild(el('em', n ? 'tem' : '', n ? n + (n === 1 ? ' produto' : ' produtos') : 'sem produtos'));
      b.onclick = () => escolher(k, true); l.appendChild(b);
    });
    box.appendChild(l);
  }
  $('c3d-ver').hidden = true;
  const vm = $('c3d-ver-modelo'); vm.hidden = false; vm.href = urlBusca(veic); vm.textContent = 'Ver peças do ' + atual.model;
}

const RELACIONADAS = {
  'capo': ['farol', 'parachoque-d', 'parabrisa'], 'parachoque-d': ['farol', 'capo', 'rodas'], 'farol': ['parachoque-d', 'capo', 'lanterna'],
  'parabrisa': ['teto', 'retrovisor', 'capo'], 'teto': ['parabrisa', 'portas', 'portamalas'], 'portas': ['retrovisor', 'rodas', 'teto'],
  'retrovisor': ['portas', 'parabrisa', 'farol'], 'rodas': ['portas', 'parachoque-d', 'parachoque-t'], 'portamalas': ['lanterna', 'parachoque-t', 'teto'],
  'lanterna': ['portamalas', 'parachoque-t', 'farol'], 'parachoque-t': ['lanterna', 'portamalas', 'rodas'],
  'radiador': ['motor', 'farol', 'capo'], 'cambio': ['motor', 'suspensao', 'freios'],
  'suspensao': ['freios', 'rodas', 'cambio'], 'freios': ['suspensao', 'rodas', 'cambio'], 'escapamento': ['motor', 'parachoque-t', 'suspensao']
};
const PECAS_MOTOR = ['cabecote', 'valvulas', 'comando', 'pistao', 'virabrequim', 'volante', 'correia', 'vela', 'coletor', 'carter', 'junta', 'bomba-agua', 'filtro-oleo'];
RELACIONADAS.motor = PECAS_MOTOR;
PECAS_MOTOR.forEach((k, i) => { RELACIONADAS[k] = ['motor', PECAS_MOTOR[(i + 1) % PECAS_MOTOR.length], PECAS_MOTOR[(i + 2) % PECAS_MOTOR.length], PECAS_MOTOR[(i + 3) % PECAS_MOTOR.length]]; });
/* Peças de cada modelo 3D: [chave usada no 3D, nome exibido, termo buscado na loja] */
const GRUPOS = {
  freios: [['disco-freio', 'Disco de freio', 'disco de freio'], ['pastilha', 'Pastilhas de freio', 'pastilha de freio'], ['pinca', 'Pinça de freio', 'pinça de freio'], ['cubo-roda', 'Cubo de roda', 'cubo de roda'], ['flexivel-freio', 'Flexível de freio', 'flexível de freio']],
  suspensao: [['amortecedor', 'Amortecedor', 'amortecedor'], ['mola', 'Mola helicoidal', 'mola'], ['batente', 'Kit batente e coifa', 'kit batente'], ['coxim', 'Coxim do amortecedor', 'coxim amortecedor'], ['manga', 'Manga de eixo', 'manga de eixo'], ['pivo', 'Pivô de suspensão', 'pivô'], ['bandeja', 'Bandeja', 'bandeja'], ['estabilizadora', 'Barra estabilizadora', 'barra estabilizadora'], ['bieleta', 'Bieleta', 'bieleta']],
  radiador: [['ventoinha', 'Eletroventilador', 'eletroventilador'], ['mangueira', 'Mangueiras do radiador', 'mangueira radiador'], ['tampa-radiador', 'Tampa do radiador', 'tampa radiador'], ['reservatorio', 'Reservatório de expansão', 'reservatório expansão'], ['termostato', 'Válvula termostática', 'válvula termostática']],
  cambio: [['carcaca-cambio', 'Carcaça do câmbio', 'carcaça câmbio'], ['engrenagens', 'Engrenagens do câmbio', 'engrenagem câmbio'], ['eixos-cambio', 'Eixos do câmbio', 'eixo câmbio'], ['sincronizador', 'Sincronizador', 'sincronizador'], ['garfo-cambio', 'Garfo de engate', 'garfo câmbio'], ['rolamento-cambio', 'Rolamentos do câmbio', 'rolamento câmbio']],
  escapamento: [['coletor-esc', 'Coletor de escape', 'coletor escape'], ['sonda', 'Sonda lambda', 'sonda lambda'], ['catalisador', 'Catalisador', 'catalisador'], ['flexivel-esc', 'Flexível do escapamento', 'flexível escapamento'], ['silencioso-int', 'Silencioso intermediário', 'silencioso intermediário'], ['silencioso', 'Silencioso traseiro', 'silencioso traseiro'], ['ponteira', 'Ponteira', 'ponteira'], ['coxim-esc', 'Coxim do escapamento', 'coxim escapamento']],
  embreagem: [['volante-emb', 'Volante do motor', 'volante'], ['disco-embreagem', 'Disco de embreagem', 'disco de embreagem'], ['plato', 'Platô', 'platô'], ['rolamento-embreagem', 'Rolamento de embreagem', 'rolamento embreagem'], ['garfo-embreagem', 'Garfo de embreagem', 'garfo embreagem']],
  turbo: [['turbina', 'Carcaça da turbina', 'turbina'], ['compressor', 'Carcaça do compressor', 'compressor turbo'], ['cartucho', 'Cartucho (CHRA)', 'cartucho turbina'], ['rotor-turbo', 'Eixo e rotor', 'eixo turbina'], ['wastegate', 'Válvula wastegate', 'wastegate']],
  alternador: [['carcaca-alt', 'Carcaça do alternador', 'carcaça alternador'], ['estator', 'Estator', 'estator'], ['rotor-alt', 'Rotor do alternador', 'rotor alternador'], ['polia-alt', 'Polia do alternador', 'polia alternador'], ['regulador', 'Regulador de voltagem', 'regulador de voltagem'], ['retificador', 'Ponte retificadora', 'ponte retificadora'], ['escovas', 'Porta-escovas', 'porta escovas']],
  retrovisor: [['capa-retro', 'Capa do retrovisor', 'capa retrovisor'], ['espelho-retro', 'Espelho do retrovisor', 'espelho retrovisor'], ['motor-retro', 'Atuador do espelho', 'motor retrovisor'], ['pisca-retro', 'Pisca do retrovisor', 'pisca retrovisor'], ['base-retro', 'Base do retrovisor', 'base retrovisor']],
  farol: [['lente-farol', 'Lente do farol', 'lente farol'], ['moldura-farol', 'Moldura do farol', 'moldura farol'], ['projetor-farol', 'Projetor do farol', 'projetor farol'], ['refletor', 'Refletor do farol', 'refletor farol'], ['lampada-farol', 'Lâmpada do farol', 'lâmpada farol']],
  lanterna: [['lente-lanterna', 'Lente da lanterna', 'lente lanterna'], ['placa-led', 'Placa de LED', 'placa led lanterna'], ['soquete-lanterna', 'Soquete e chicote', 'soquete lanterna']],
  rodas: [['pneu', 'Pneu', 'pneu'], ['parafuso-roda', 'Parafusos de roda', 'parafuso roda'], ['calota', 'Calota central', 'calota'], ['valvula-pneu', 'Válvula do pneu', 'válvula pneu']],
  portas: [['macaneta', 'Maçaneta', 'maçaneta'], ['vidro-porta', 'Vidro da porta', 'vidro porta'], ['fechadura', 'Fechadura', 'fechadura'], ['regulador-vidro', 'Regulador do vidro', 'regulador vidro'], ['motor-vidro', 'Motor do vidro', 'motor vidro'], ['borracha-porta', 'Borracha da porta', 'borracha porta']],
  bateria: [['placas-bateria', 'Placas da bateria', 'bateria'], ['tampa-bateria', 'Tampa da bateria', 'tampa bateria'], ['terminal-bateria', 'Terminais da bateria', 'terminal bateria'], ['alca-bateria', 'Alça da bateria', 'alça bateria']],
  partida: [['induzido', 'Induzido', 'induzido'], ['solenoide', 'Solenoide (automático)', 'automático partida'], ['bendix', 'Bendix', 'bendix'], ['escovas-partida', 'Escovas da partida', 'escova partida']],
  'bomba-comb': [['flange-comb', 'Flange da bomba', 'flange bomba combustível'], ['filtro-comb', 'Filtro da bomba', 'filtro bomba combustível'], ['boia', 'Boia do tanque', 'boia combustível'], ['regulador-pressao', 'Regulador de pressão', 'regulador pressão combustível']],
  direcao: [['cremalheira', 'Cremalheira', 'cremalheira'], ['pinhao', 'Pinhão da direção', 'pinhão direção'], ['coifa-direcao', 'Coifa da direção', 'coifa direção'], ['barra-axial', 'Barra axial', 'barra axial'], ['terminal-direcao', 'Terminal de direção', 'terminal direção']],
  limpador: [['motor-limpador', 'Motor do limpador', 'motor limpador'], ['braco-limpador', 'Braço do limpador', 'braço limpador'], ['palheta', 'Palheta', 'palheta'], ['bico-esguicho', 'Bico do esguicho', 'esguicho']],
  distribuicao: [['polia-comando', 'Polia do comando', 'polia comando'], ['polia-virabrequim', 'Polia do virabrequim', 'polia virabrequim'], ['bomba-dagua-kit', "Bomba d'água", "bomba d'agua"], ['tensor', 'Tensor', 'tensor correia'], ['polia-guia', 'Polia guia', 'polia guia']],
  'motor-v6': [['coletor-admissao', 'Coletor de admissão', 'coletor admissão'], ['corpo-borboleta', 'Corpo de borboleta', 'corpo de borboleta'], ['tampa-valvulas', 'Tampa de válvulas', 'tampa de válvulas'], ['cabecote-v6', 'Cabeçote', 'cabeçote'], ['bobina-v6', 'Bobinas de ignição', 'bobina ignição'], ['bomba-agua-v6', "Bomba d'água", "bomba d'agua"], ['resfriador-v6', 'Resfriador de óleo', 'resfriador de óleo'], ['carter-v6', 'Cárter', 'carter'], ['sensor-oleo-v6', 'Sensor de pressão de óleo', 'sensor pressão óleo']],
  arrefecimento: [['bomba-agua-arref', "Bomba d'água", "bomba d'agua"], ['termostato-arref', 'Válvula termostática', 'válvula termostática'], ['radiador-arref', 'Radiador', 'radiador'], ['ventoinha-arref', 'Eletroventilador', 'eletroventilador'], ['reservatorio-arref', 'Reservatório de expansão', 'reservatório expansão'], ['resfriador-oleo', 'Resfriador de óleo', 'resfriador de óleo'], ['mangueira-arref', 'Mangueiras e conectores', 'mangueira radiador']],
  lift: [['amortecedor-lift', 'Amortecedor off-road', 'amortecedor'], ['mola-lift', 'Mola do kit lift', 'mola'], ['bandeja-lift', 'Bandeja / braço de controle', 'bandeja'], ['coxim-lift', 'Coxim e batente', 'coxim'], ['barra-track', 'Barra track', 'barra track'], ['pneu-lift', 'Pneu e roda', 'pneu']],
  'corte-termostato': [['termo-elemento', 'Elemento termostático', 'termostato'], ['termo-mola', 'Mola do termostato', 'mola termostato'], ['termo-vedacao', 'Junta e vedação', 'junta termostato']],
  'corte-borboleta': [['borb-eixo-placa', 'Placa e eixo da borboleta', 'borboleta'], ['borb-motor', 'Atuador eletrônico', 'corpo de borboleta'], ['borb-sensor', 'Sensor de posição (TPS)', 'sensor borboleta']],
  'corte-solenoide': [['sol-bobina', 'Bobina do solenoide', 'válvula solenoide'], ['sol-embolo', 'Êmbolo', 'êmbolo solenoide'], ['sol-mola', 'Mola de retorno', 'mola solenoide']],
  'corte-sensor-oleo': [['soe-diafragma', 'Diafragma e elemento', 'sensor pressão óleo'], ['soe-conector', 'Conector', 'conector sensor óleo']]
};
/* Seções da lista de partes */
const SECOES = [
  ['Carroceria', ['farol', 'lanterna', 'retrovisor', 'rodas', 'portas', 'limpador']],
  ['Motor e arrefecimento', ['motor', 'motor-v6', 'arrefecimento', 'radiador', 'turbo', 'distribuicao', 'bomba-comb', 'escapamento']],
  ['Suspensão, freios e direção', ['suspensao', 'lift', 'freios', 'direcao']],
  ['Transmissão', ['cambio', 'embreagem']],
  ['Elétrica', ['alternador', 'bateria', 'partida']],
  ['Simuladores em corte', ['corte-termostato', 'corte-borboleta', 'corte-solenoide', 'corte-sensor-oleo']]
];
const SIS_META = {
  'Carroceria': { id: 'carroceria', desc: 'Faróis, lanternas, retrovisores, rodas, portas e limpador.', icone: '<svg viewBox="0 0 24 24"><path d="M3 15l2-5.5A2 2 0 0 1 6.9 8h10.2a2 2 0 0 1 1.9 1.5L21 15M3 15v4h3v-2h12v2h3v-4M3 15h18"/><circle cx="7.5" cy="14.5" r=".8"/><circle cx="16.5" cy="14.5" r=".8"/></svg>' },
  'Motor e arrefecimento': { id: 'motor', desc: 'Motor, radiador, arrefecimento, turbo, distribuição, combustível e escapamento.', icone: '<svg viewBox="0 0 24 24"><path d="M4 10h2V8h4V6h4v2h3l2 2v6h-2v2H9v-2H4z"/><path d="M8 13h6"/></svg>' },
  'Suspensão, freios e direção': { id: 'suspensao', desc: 'Suspensão, kit lift, freios e caixa de direção.', icone: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/><path d="M12 4v5.5M12 14.5V20M4 12h5.5M14.5 12H20"/></svg>' },
  'Transmissão': { id: 'transmissao', desc: 'Câmbio e embreagem.', icone: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/></svg>' },
  'Elétrica': { id: 'eletrica', desc: 'Alternador, bateria e motor de partida.', icone: '<svg viewBox="0 0 24 24"><path d="M13 3 5 13h6l-1 8 8-10h-6l1-8Z"/></svg>' },
  'Simuladores em corte': { id: 'cortes', desc: 'Veja por dentro: termostato, borboleta, solenoide e sensor de óleo.', icone: '<svg viewBox="0 0 24 24"><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-9V3"/><path d="M7.5 15h9"/></svg>' }
};
const SISTEMAS = SECOES.map((sc) => Object.assign({ nome: sc[0], chaves: sc[1] }, SIS_META[sc[0]] || { id: sc[0], desc: '', icone: '' }));
const sistemaDe = (k) => SISTEMAS.find((sx) => sx.chaves.indexOf(k) >= 0);
/* partes da carroceria sem modelo 3D: o toque leva ao sistema mais próximo ou avisa */
const REDIR_CARRO = { capo: 'motor', 'parachoque-d': 'radiador', parabrisa: 'limpador', 'parachoque-t': 'escapamento' };
let emDiag = false, sistemaAtual = null, buscaAtiva = false;
/* Diagnóstico por sintoma: leva ao modelo 3D certo e destaca as peças suspeitas */
const SINTOMAS = [
  { id: 'esquentando', nome: 'Motor esquentando', modelo: 'arrefecimento', suspeitos: ['termostato-arref', 'bomba-agua-arref', 'ventoinha-arref', 'radiador-arref', 'reservatorio-arref', 'mangueira-arref'], texto: "O superaquecimento costuma vir do termostato preso, da bomba d'água, da ventoinha que não liga ou de vazamento no radiador e nas mangueiras.",
    pergunta: { texto: 'Quando o ponteiro de temperatura sobe?', opcoes: [
      { r: 'Aos poucos, no trânsito parado', suspeitos: ['ventoinha-arref', 'radiador-arref', 'reservatorio-arref'], texto: 'Esquentar parado e esfriar andando aponta a ventoinha que não liga ou o radiador entupido.' },
      { r: 'Rápido, até em estrada', suspeitos: ['termostato-arref', 'bomba-agua-arref'], texto: 'Superaquecimento rápido costuma ser termostato preso fechado ou bomba d\'água com a hélice gasta.' },
      { r: 'Estou perdendo líquido', suspeitos: ['mangueira-arref', 'radiador-arref', 'reservatorio-arref', 'bomba-agua-arref'], texto: 'Vazamento: confira mangueiras, radiador, reservatório e o retentor da bomba d\'água.' }] } },
  { id: 'oleo', nome: 'Luz do óleo acesa', modelo: 'motor-v6', suspeitos: ['sensor-oleo-v6', 'resfriador-v6', 'carter-v6', 'tampa-valvulas'], texto: 'Pressão baixa pode ser o sensor com defeito, vazamento no resfriador de óleo, no cárter ou na tampa de válvulas. Com a luz acesa, não rode: pode danificar o motor.',
    pergunta: { texto: 'Como a luz do óleo se comporta?', opcoes: [
      { r: 'Acende só em marcha lenta', suspeitos: ['sensor-oleo-v6', 'resfriador-v6'], texto: 'Se apaga ao acelerar, desconfie do sensor de pressão ou de pressão baixa por desgaste.' },
      { r: 'Fica acesa o tempo todo', suspeitos: ['carter-v6', 'resfriador-v6', 'sensor-oleo-v6'], texto: 'Pare o carro e confira o nível. Pode ser falta de óleo, bomba ou vazamento.' },
      { r: 'Vejo óleo vazando', suspeitos: ['carter-v6', 'tampa-valvulas', 'resfriador-v6'], texto: 'Vazamento comum em junta do cárter, tampa de válvulas e resfriador de óleo.' }] } },
  { id: 'falha-acel', nome: 'Falha na aceleração', modelo: 'motor-v6', suspeitos: ['corpo-borboleta', 'bobina-v6', 'coletor-admissao'], texto: 'Falhas e luz da injeção costumam envolver o corpo de borboleta sujo, bobinas de ignição cansadas ou vazamento no coletor de admissão.',
    pergunta: { texto: 'Como o carro falha?', opcoes: [
      { r: 'Marcha lenta irregular', suspeitos: ['corpo-borboleta', 'coletor-admissao'], texto: 'Borboleta suja ou entrada falsa de ar no coletor desregulam a marcha lenta.' },
      { r: 'Perde força ao acelerar forte', suspeitos: ['bobina-v6', 'coletor-admissao', 'corpo-borboleta'], texto: 'Bobinas fracas falham sob carga. Vale revisar também velas.' },
      { r: 'Luz da injeção acesa', suspeitos: ['corpo-borboleta', 'bobina-v6', 'coletor-admissao'], texto: 'Faça a leitura do scanner. Os códigos apontam o sistema com defeito.' }] } },
  { id: 'barulho-susp', nome: 'Barulho na suspensão', modelo: 'suspensao', suspeitos: ['amortecedor', 'coxim', 'bieleta', 'pivo', 'bandeja', 'batente'], texto: 'Batidas e estalos em buracos costumam vir de coxins, bieletas, pivôs, buchas da bandeja ou do amortecedor vencido.',
    pergunta: { texto: 'Quando o barulho aparece?', opcoes: [
      { r: 'Em buracos e lombadas', suspeitos: ['amortecedor', 'coxim', 'batente', 'bieleta'], texto: 'Batida seca em impacto: amortecedor, coxim, batente ou bieleta soltos.' },
      { r: 'Ao virar o volante', suspeitos: ['pivo', 'bandeja', 'coxim'], texto: 'Estalo ao esterçar: pivô, bucha da bandeja ou coxim do amortecedor.' },
      { r: 'Constante ou estalo leve', suspeitos: ['bandeja', 'estabilizadora', 'bieleta', 'pivo'], texto: 'Folga em buchas e articulações. Faça uma inspeção com o carro suspenso.' }] } },
  { id: 'freio', nome: 'Freio vibrando ou rangendo', modelo: 'freios', suspeitos: ['disco-freio', 'pastilha', 'pinca'], texto: 'Vibração no pedal indica disco empenado; rangido, pastilhas gastas; carro puxando para um lado, pinça travada.',
    pergunta: { texto: 'O que você sente ao frear?', opcoes: [
      { r: 'O pedal vibra', suspeitos: ['disco-freio'], texto: 'Vibração no pedal é típica de disco empenado ou com espessura irregular.' },
      { r: 'Rangido ou chiado', suspeitos: ['pastilha', 'disco-freio'], texto: 'Pastilhas gastas ou vitrificadas. Troque o jogo do mesmo eixo.' },
      { r: 'O carro puxa para um lado', suspeitos: ['pinca', 'flexivel-freio'], texto: 'Pinça travada ou flexível de freio estrangulado em um dos lados.' }] } },
  { id: 'farol', nome: 'Farol fraco ou queimado', modelo: 'farol', suspeitos: ['lampada-farol', 'lente-farol', 'refletor'], texto: 'Além da lâmpada, lente opaca e refletor queimado reduzem muito a luz.' },
  { id: 'partida', nome: 'Não pega ou estala na partida', modelo: 'partida', suspeitos: ['solenoide', 'bendix', 'escovas-partida', 'induzido'], texto: 'Estalo sem girar costuma ser solenoide ou bendix; giro fraco, escovas gastas ou induzido com defeito. Teste a bateria antes.' },
  { id: 'bateria-desc', nome: 'Bateria descarregando', modelo: 'alternador', suspeitos: ['regulador', 'retificador', 'escovas', 'polia-alt', 'estator'], texto: 'Bateria nova que descarrega e luz da bateria acesa apontam para o alternador: regulador de voltagem, ponte retificadora, escovas ou correia/polia.' },
  { id: 'turbo-fraco', nome: 'Carro sem força (turbo)', modelo: 'turbo', suspeitos: ['turbina', 'compressor', 'cartucho', 'wastegate'], texto: 'Perda de força, fumaça e assobio apontam para folga no eixo do turbo, carcaça trincada ou wastegate emperrada.' },
  { id: 'embreagem', nome: 'Embreagem patinando ou pedal duro', modelo: 'embreagem', suspeitos: ['disco-embreagem', 'plato', 'rolamento-embreagem', 'garfo-embreagem'], texto: 'Rotação sobe e o carro não acompanha: disco gasto ou platô fraco. Pedal duro ou ruidoso: rolamento ou garfo.' },
  { id: 'cambio', nome: 'Trancos ou ruído ao trocar marcha', modelo: 'cambio', suspeitos: ['sincronizador', 'garfo-cambio', 'engrenagens', 'rolamento-cambio'], texto: 'Marcha que arranha ou não entra: sincronizadores gastos. Zumbido constante: rolamentos do câmbio.' },
  { id: 'direcao', nome: 'Direção pesada ou com folga', modelo: 'direcao', suspeitos: ['cremalheira', 'terminal-direcao', 'barra-axial', 'coifa-direcao'], texto: 'Folga no volante vem de terminais e barras axiais; vazamento de fluido, de coifas e da própria caixa.' },
  { id: 'vibracao', nome: 'Vibração no volante', modelo: 'rodas', suspeitos: ['pneu', 'rodas', 'parafuso-roda'], texto: 'Vibração em velocidade costuma ser balanceamento, pneu deformado ou roda empenada. Confira os parafusos.' },
  { id: 'correia', nome: 'Barulho na correia do motor', modelo: 'distribuicao', suspeitos: ['tensor', 'polia-guia', 'polia-comando', 'polia-virabrequim'], texto: 'Chiado ou batida: correia ressecada, tensor e polias com folga. Na correia dentada, troque o kit inteiro.' },
  { id: 'lift', nome: 'Quero elevar o veículo', modelo: 'lift', suspeitos: ['mola-lift', 'amortecedor-lift', 'bandeja-lift', 'coxim-lift', 'barra-track', 'pneu-lift'], texto: 'Veja como o kit lift muda altura, ângulo dos braços e o curso da suspensão. Use os controles para comparar.' }
];
/* ===== Guias de instalação em 3D: orientação geral, não substitui o manual do veículo ===== */
const GUIAS = {
  'termostato-arref': { titulo: 'Trocar a válvula termostática', tempo: '40 a 60 min', nivel: 'Média', ferr: ['Chaves combinadas', 'Alicate de pressão', 'Recipiente para o líquido', 'Junta nova', 'Líquido de arrefecimento'], passos: [
    { t: 'Motor frio e bateria', d: 'Espere o motor esfriar por completo (o líquido quente queima) e desconecte o terminal negativo da bateria.', ver: [] },
    { t: 'Drene o líquido', d: 'Abra a tampa do reservatório, solte a mangueira inferior do radiador e escoe o líquido num recipiente.', ver: ['reservatorio-arref', 'mangueira-arref', 'radiador-arref'] },
    { t: 'Solte as mangueiras', d: 'Encontre a carcaça do termostato (na mangueira superior do radiador) e solte as abraçadeiras.', ver: ['termostato-arref', 'mangueira-arref'] },
    { t: 'Retire o termostato', d: 'Remova os parafusos da carcaça, retire o termostato velho e limpe bem a superfície de vedação.', ver: ['termostato-arref'], abrir: true },
    { t: 'Instale o novo', d: 'Posicione o termostato no sentido correto (bulbo voltado para o motor), com junta nova, e aperte no torque do manual.', ver: ['termostato-arref'] },
    { t: 'Reabasteça e sangre o ar', d: 'Recoloque as mangueiras, complete com o líquido indicado e ligue o motor com a tampa aberta até a ventoinha ligar, completando o nível.', ver: ['bomba-agua-arref', 'radiador-arref', 'ventoinha-arref'], abrir: false }] },
  'bomba-agua-arref': { titulo: "Trocar a bomba d'água", tempo: '1 a 2 h', nivel: 'Média a alta', ferr: ['Jogo de chaves', 'Recipiente', 'Junta/anel novo', 'Líquido de arrefecimento'], passos: [
    { t: 'Motor frio e bateria', d: 'Com o motor frio, desconecte o terminal negativo da bateria.', ver: [] },
    { t: 'Drene o sistema', d: 'Abra a tampa do reservatório e escoe o líquido pela mangueira inferior.', ver: ['reservatorio-arref', 'mangueira-arref', 'radiador-arref'] },
    { t: 'Libere o acesso', d: 'Remova a correia de acessórios (ou de distribuição, conforme o motor) e peças que cubram a bomba.', ver: ['bomba-agua-arref'], abrir: true },
    { t: 'Retire a bomba', d: 'Solte os parafusos, retire a bomba velha e limpe a sede sem deixar resíduos de junta.', ver: ['bomba-agua-arref'] },
    { t: 'Instale a nova', d: 'Use junta ou anel novo, aperte em cruz no torque do manual e remonte a correia com a tensão correta.', ver: ['bomba-agua-arref'] },
    { t: 'Reabasteça e sangre', d: 'Complete com o líquido indicado, retire o ar do circuito e confira vazamentos com o motor quente.', ver: ['radiador-arref', 'ventoinha-arref', 'termostato-arref'], abrir: false }] },
  'pastilha': { titulo: 'Trocar as pastilhas de freio', tempo: '30 a 45 min por eixo', nivel: 'Fácil a média', ferr: ['Macaco e cavaletes', 'Chave de roda', 'Chaves da pinça', 'Grampo ou alicate para recuar o êmbolo', 'Fluido DOT indicado'], passos: [
    { t: 'Segurança primeiro', d: 'Estacione em piso firme com o freio de mão, calce as rodas e afrouxe os parafusos antes de levantar. Apoie em cavaletes: nunca só no macaco.', ver: [] },
    { t: 'Retire a roda', d: 'Levante o eixo, retire a roda e veja o conjunto de freio.', ver: ['cubo-roda', 'disco-freio'] },
    { t: 'Solte a pinça', d: 'Remova os parafusos-guia da pinça e apoie-a sem esticar o flexível de freio.', ver: ['pinca', 'flexivel-freio'], abrir: true },
    { t: 'Troque as pastilhas', d: 'Retire as pastilhas gastas, limpe as guias e instale as novas com o lado de atrito voltado ao disco.', ver: ['pastilha'] },
    { t: 'Recue o êmbolo e remonte', d: 'Recue o êmbolo com cuidado, recoloque a pinça e aperte os parafusos no torque indicado.', ver: ['pinca', 'pastilha'], abrir: false },
    { t: 'Assente e teste', d: 'Bombeie o pedal até ficar firme, confira o nível do fluido e rode devagar nos primeiros 200 km para assentar as pastilhas.', ver: [] }] },
  'disco-freio': { titulo: 'Trocar o disco de freio', tempo: '45 a 60 min por eixo', nivel: 'Média', ferr: ['Macaco e cavaletes', 'Chave de roda', 'Chaves da pinça e do suporte', 'Desengraxante de freio'], passos: [
    { t: 'Segurança primeiro', d: 'Piso firme, freio de mão, calços. Afrouxe a roda antes de levantar e apoie em cavaletes.', ver: [] },
    { t: 'Retire roda e pinça', d: 'Solte a pinça e o suporte e apoie-a sem tensionar o flexível.', ver: ['pinca', 'flexivel-freio'], abrir: true },
    { t: 'Remova o disco velho', d: 'Retire o disco (se preso, aplique desengripante e dê pequenas batidas).', ver: ['disco-freio', 'cubo-roda'] },
    { t: 'Limpe o cubo', d: 'Limpe a face do cubo: sujeira ou ferrugem causa vibração no disco novo.', ver: ['cubo-roda'] },
    { t: 'Instale o disco novo', d: 'Limpe o disco novo com desengraxante, monte-o e recoloque suporte e pinça com pastilhas novas.', ver: ['disco-freio', 'pastilha', 'pinca'], abrir: false },
    { t: 'Assente e teste', d: 'Bombeie o pedal, confira o fluido e evite frenagens fortes nos primeiros 200 km.', ver: [] }] },
  'amortecedor': { titulo: 'Trocar o amortecedor', tempo: '1 a 2 h por lado', nivel: 'Média a alta', ferr: ['Macaco e cavaletes', 'Compressor de mola (obrigatório)', 'Chaves e soquetes', 'Alinhamento depois'], passos: [
    { t: 'Segurança primeiro', d: 'Piso firme, calços e cavaletes. A mola comprimida é perigosa: use compressor de mola adequado.', ver: [] },
    { t: 'Retire a roda e solte o amortecedor', d: 'Solte a fixação inferior na manga de eixo e as porcas superiores no coxim.', ver: ['amortecedor', 'coxim', 'manga'], abrir: true },
    { t: 'Retire o conjunto', d: 'Baixe o conjunto mola-amortecedor e comprima a mola com o compressor antes de soltar a porca da haste.', ver: ['mola', 'amortecedor'] },
    { t: 'Troque as peças', d: 'Instale o amortecedor novo com batente, coifa e coxim novos, se estiverem gastos.', ver: ['amortecedor', 'batente', 'coxim'] },
    { t: 'Remonte', d: 'Monte o conjunto, aperte fixações com o carro apoiado nas rodas e no torque do manual.', ver: ['mola', 'amortecedor', 'coxim'], abrir: false },
    { t: 'Alinhamento', d: 'Faça alinhamento e balanceamento depois da troca. Troque sempre os dois do mesmo eixo.', ver: [] }] },
  'correia': { titulo: 'Trocar o kit de correia dentada', tempo: '2 a 4 h', nivel: 'Alta (recomendamos oficina)', ferr: ['Jogo de chaves e soquetes', 'Travas de ponto do motor', 'Torquímetro'], passos: [
    { t: 'Leia o manual do motor', d: 'A sincronização errada pode destruir o motor. Procure um mecânico se não tiver experiência com travas de ponto.', ver: [] },
    { t: 'Posicione o ponto', d: 'Gire o motor até o ponto morto superior do cilindro 1 e trave virabrequim e comando.', ver: ['polia-virabrequim', 'polia-comando'] },
    { t: 'Remova a correia velha', d: 'Solte o tensor, retire a correia e confira a polia guia e a bomba d\'água.', ver: ['tensor', 'polia-guia', 'distribuicao'], abrir: true },
    { t: 'Troque o kit', d: 'Instale correia, tensor e polia guia novos e aproveite para trocar a bomba d\'água.', ver: ['distribuicao', 'tensor', 'polia-guia', 'bomba-dagua-kit'] },
    { t: 'Tensione e confira', d: 'Aplique a tensão indicada e gire o motor duas voltas à mão, conferindo se as marcas coincidem.', ver: ['polia-comando', 'polia-virabrequim'], abrir: false }] },
  'bateria': { titulo: 'Trocar a bateria', tempo: '15 a 20 min', nivel: 'Fácil', ferr: ['Chave 10 mm (ou a do terminal)', 'Luvas e óculos', 'Graxa para terminais'], passos: [
    { t: 'Desligue tudo', d: 'Com o carro desligado e as luzes apagadas, abra o capô e localize a bateria.', ver: [] },
    { t: 'Solte o negativo primeiro', d: 'Desconecte o terminal negativo (preto) e depois o positivo (vermelho).', ver: ['terminal-bateria'], abrir: true },
    { t: 'Retire a bateria velha', d: 'Solte a presilha de fixação e retire a bateria pela alça (é pesada).', ver: ['alca-bateria', 'bateria'] },
    { t: 'Instale a nova', d: 'Posicione a bateria nova no mesmo sentido e fixe bem com a presilha.', ver: ['bateria', 'placas-bateria'] },
    { t: 'Conecte: positivo primeiro', d: 'Ligue o terminal positivo e depois o negativo; aplique graxa nos terminais. Descarte a bateria velha em ponto de coleta.', ver: ['terminal-bateria'], abrir: false }] },
  'lampada-farol': { titulo: 'Trocar a lâmpada do farol', tempo: '10 a 20 min', nivel: 'Fácil', ferr: ['Luvas limpas', 'Lâmpada do modelo correto'], passos: [
    { t: 'Desligue as luzes', d: 'Desligue o carro e as luzes e deixe a lâmpada esfriar.', ver: [] },
    { t: 'Acesse a traseira do farol', d: 'Abra o capô e localize a tampa de proteção atrás do farol.', ver: ['farol'] },
    { t: 'Retire a lâmpada', d: 'Desconecte o plugue, solte a presilha e retire a lâmpada queimada.', ver: ['lampada-farol'], abrir: true },
    { t: 'Instale a nova', d: 'Não toque no vidro da lâmpada com os dedos (use luvas). Encaixe, prenda e reconecte.', ver: ['lampada-farol', 'refletor'] },
    { t: 'Teste', d: 'Ligue as luzes e confira o funcionamento. Peça o ajuste de altura do facho se necessário.', ver: ['lente-farol'], abrir: false }] },
  'vela': { titulo: 'Trocar as velas', tempo: '30 a 60 min', nivel: 'Média', ferr: ['Soquete de vela', 'Torquímetro', 'Calibre de folga'], passos: [
    { t: 'Motor frio', d: 'Espere o motor esfriar e limpe ao redor das velas para não cair sujeira nos cilindros.', ver: [] },
    { t: 'Retire bobinas ou cabos', d: 'Desconecte cada bobina ou cabo, um por vez, para não trocar a ordem.', ver: ['vela'], abrir: true },
    { t: 'Remova as velas', d: 'Solte as velas com o soquete correto. Observe a cor dos eletrodos: indica a saúde do motor.', ver: ['vela'] },
    { t: 'Confira a folga e instale', d: 'Confira a folga indicada no manual e instale as novas à mão antes de apertar no torque.', ver: ['vela'] },
    { t: 'Reconecte', d: 'Reconecte bobinas ou cabos na ordem correta e dê a partida.', ver: [], abrir: false }] },
  'disco-embreagem': { titulo: 'Trocar o kit de embreagem', tempo: '4 a 8 h', nivel: 'Alta (recomendamos oficina)', ferr: ['Elevador ou cavaletes altos', 'Macaco de câmbio', 'Ferramenta de centragem'], passos: [
    { t: 'Retire o câmbio', d: 'Serviço de oficina: é preciso desmontar o câmbio. Apoie o conjunto com segurança.', ver: [] },
    { t: 'Remova platô e disco', d: 'Solte o platô em cruz e retire o disco gasto.', ver: ['plato', 'disco-embreagem'], abrir: true },
    { t: 'Confira o volante', d: 'Verifique o volante do motor: se estiver trincado ou com superfície irregular, retifique ou troque.', ver: ['volante-emb'] },
    { t: 'Centralize o disco', d: 'Instale o disco novo com a ferramenta de centragem e aperte o platô em cruz.', ver: ['disco-embreagem', 'plato'] },
    { t: 'Troque o rolamento', d: 'Substitua o rolamento de embreagem, lubrifique o garfo e remonte o câmbio.', ver: ['rolamento-embreagem', 'garfo-embreagem'], abrir: false }] }
};
const GUIA_ALIAS = { pinca: 'pastilha', 'flexivel-freio': 'disco-freio', 'cubo-roda': 'disco-freio', freios: 'pastilha', arrefecimento: 'termostato-arref', 'bomba-agua-v6': 'bomba-agua-arref', 'bomba-agua': 'bomba-agua-arref', tensor: 'correia', 'polia-guia': 'correia', distribuicao: 'correia', 'bomba-dagua-kit': 'correia', 'polia-comando': 'correia', 'polia-virabrequim': 'correia', 'terminal-bateria': 'bateria', 'placas-bateria': 'bateria', 'alca-bateria': 'bateria', 'lente-farol': 'lampada-farol', 'moldura-farol': 'lampada-farol', refletor: 'lampada-farol', farol: 'lampada-farol', plato: 'disco-embreagem', 'rolamento-embreagem': 'disco-embreagem', 'garfo-embreagem': 'disco-embreagem', embreagem: 'disco-embreagem', coxim: 'amortecedor', batente: 'amortecedor', mola: 'amortecedor', suspensao: 'amortecedor' };
const guiaChave = (z) => (GUIAS[z] ? z : GUIA_ALIAS[z] || null);

ZONAS.motor.maq = 'motor'; PECAS_MOTOR.forEach((k) => { ZONAS[k].maq = 'motor'; });
const GRUPO_CHAVES = { motor: PECAS_MOTOR };
Object.keys(GRUPOS).forEach((tipo) => {
  ZONAS[tipo].maq = tipo;
  GRUPOS[tipo].forEach(([k, nome, termo]) => { ZONAS[k] = { nome: nome, termo: termo, cam: [0, 52, 70], oculta: 1, maq: tipo }; });
  GRUPO_CHAVES[tipo] = GRUPOS[tipo].map((g) => g[0]);
});
Object.keys(GRUPO_CHAVES).forEach((tipo) => {
  const lista = GRUPO_CHAVES[tipo]; RELACIONADAS[tipo] = lista;
  lista.forEach((k, i) => { RELACIONADAS[k] = [tipo, lista[(i + 1) % lista.length], lista[(i + 2) % lista.length], lista[(i + 3) % lista.length]]; });
});
function relacionadas(z, box) {
  const mq = ZONAS[z].maq || z, g = GRUPO_CHAVES[mq];
  const w = el('div', 'c3d-rel'), c = el('div', 'c3d-rel-c');
  if (g) {
    w.appendChild(el('span', null, 'Peças de ' + ZONAS[mq].nome.toLowerCase()));
    [mq].concat(g).forEach((k) => { const b = el('button', 'c3d-chip' + (k === z ? ' on' : ''), k === mq ? 'Visão geral' : ZONAS[k].nome); b.type = 'button'; b.onclick = () => escolher(k, true); c.appendChild(b); });
  } else {
    const lista = RELACIONADAS[z]; if (!lista) return;
    w.appendChild(el('span', null, 'Quem procura ' + ZONAS[z].nome.toLowerCase() + ' também procura'));
    lista.forEach((k) => { if (!ZONAS[k] || !ZONAS[k].maq) return; const b = el('button', 'c3d-chip', ZONAS[k].nome); b.type = 'button'; b.onclick = () => escolher(k, true); c.appendChild(b); });
  }
  w.appendChild(c); box.appendChild(w);
}
const cacheOg = {};
async function imagemOriginal(url) {
  if (cacheOg[url] !== undefined) return cacheOg[url];
  let u = '';
  try {
    const r = await fetch(url, { credentials: 'same-origin' }); const buf = await r.arrayBuffer(); let html;
    try { html = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { html = new TextDecoder('windows-1252').decode(buf); }
    const og = new DOMParser().parseFromString(html, 'text/html').querySelector('meta[property="og:image"]');
    u = (og && og.getAttribute('content')) || '';
  } catch (e) {}
  cacheOg[url] = u; return u;
}
function definirImagem(ft, p) {
  const aplica = (u) => { ft.dataset.src = u; ft.style.backgroundImage = 'url("' + u.replace(/"/g, '%22') + '")'; };
  aplica(p.img);
  const t = new Image();
  t.onerror = () => { imagemOriginal(p.url).then((u) => { if (u && seguro(u)) aplica(u); }); };
  t.src = p.img;
}
function entradaLista(ul) {
  if (!MOTION || !MOTION.animate) return;
  MOTION.animate(ul.children, { opacity: [0, 1], transform: ['translateY(12px)', 'translateY(0px)'] }, { delay: MOTION.stagger(0.05), duration: 0.38, ease: 'easeOut' });
}
function entradaTitulo() {
  if (!MOTION || !MOTION.animate) return;
  MOTION.animate([$('c3d-ph-tit'), $('c3d-ph-sub')], { opacity: [0, 1], transform: ['translateX(-10px)', 'translateX(0px)'] }, { delay: MOTION.stagger(0.06), duration: 0.35, ease: 'easeOut' });
}
function abrirLightbox(src, nome) {
  const lb = $('c3d-lb'); const im = lb.querySelector('img'); im.src = src; im.alt = nome; lb.hidden = false;
  if (MOTION && MOTION.animate) { MOTION.animate(lb, { opacity: [0, 1] }, { duration: 0.2 }); MOTION.animate(im, { transform: ['scale(.86)', 'scale(1)'], opacity: [0, 1] }, { type: 'spring', bounce: 0.18, visualDuration: 0.4 }); } track('c3d_ampliar', { produto: nome });
}
function fecharLightbox() { const lb = $('c3d-lb'); lb.hidden = true; lb.querySelector('img').removeAttribute('src'); }
async function adicionarCarrinho(pid, btn, p) {
  const antes = btn.textContent; btn.disabled = true; btn.textContent = 'Adicionando...';
  try {
    const r = await fetch('/cart/add', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', 'X-Requested-With': 'XMLHttpRequest', 'ajaxSubmit': 'true', 'Accept': 'application/json' }, body: 'pid=' + encodeURIComponent(pid) + '&quantity=1' });
    const j = await r.json();
    if (j && j.error) throw new Error(j.error);
    btn.textContent = 'Adicionado \u2713'; btn.classList.add('ok'); track('c3d_carrinho', { carro: atual.id, produto: p.nome });
    if (typeof window.isbCarrinhoAdicionado === 'function') window.isbCarrinhoAdicionado(j); else if (j && j.change_url && j.url) location.href = j.url;
    setTimeout(() => { btn.disabled = false; btn.textContent = antes; btn.classList.remove('ok'); }, 2500);
  } catch (e) {
    btn.disabled = false; btn.textContent = antes; location.href = p.url;
  }
}
function zapLoja() {
  const h = [...document.querySelectorAll('a[href]')].map((x) => x.getAttribute('href') || '').find((u) => /wa\.me\/\d+|whatsapp\.com\/send\/?\?phone=\d+/.test(u));
  const m = h && h.match(/(\d{10,15})/); return m ? m[1] : '';
}
const normaliza = (t) => semAcento(String(t || '')).toLowerCase().replace(/[^a-z0-9]/g, '');
function abrirPorNome() {
  const msg = $('c3d-bc-msg'); const txt = $('c3d-bc').value.trim();
  if (!txt) { msg.textContent = 'Digite o nome do carro (ex.: Argo 2019).'; return; }
  const am = txt.match(/\b(?:19|20)\d{2}\b/); const resto = normaliza(txt.replace(/\b(?:19|20)\d{2}\b/, ''));
  let melhor = null, pontos = 0;
  carros.forEach((c) => { const m = normaliza(c.model), b = normaliza(c.brand); let p = 0; if (resto.includes(m)) p += 10 + m.length; if (resto.includes(b)) p += 3; if (m.includes(resto) && resto.length > 1) p += 5; if (p > pontos) { pontos = p; melhor = c; } });
  if (!melhor) {
    msg.textContent = 'Esse modelo não está na lista. ';
    if (document.getElementById('fipe')) { const lk = el('a', null, 'Buscar na Tabela FIPE'); lk.href = '#fipe'; lk.onclick = () => window.dispatchEvent(new CustomEvent('ep:fipe', { detail: { texto: txt } })); msg.appendChild(lk); }
    else msg.appendChild(document.createTextNode('Use as marcas abaixo ou a busca da loja.'));
    track('c3d_nome_sem_modelo', { texto: txt }); return;
  }
  if (false && am) { ano = am[0]; guardar('c3d_ano2', ano); setAnoSel(); }
  msg.textContent = 'Abrindo ' + melhor.brand + ' ' + melhor.model + (ano ? ' ' + ano : '');
  abrir(melhor); track('c3d_nome', { carro: melhor.id });
}
async function buscarPlaca() {
  const msg = $('c3d-placa-msg'); const placa = $('c3d-placa-in').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!/^[A-Z]{3}\d[A-Z0-9]\d{2}$/.test(placa)) { msg.textContent = 'Digite uma placa válida (ex.: ABC1D23).'; return; }
  msg.textContent = 'Consultando...'; track('c3d_placa', {});
  try {
    const r = await fetch(PLACA_API.replace('{placa}', encodeURIComponent(placa)), { headers: { 'Accept': 'application/json' } });
    if (!r.ok) throw new Error('http-' + r.status);
    const d = await r.json();
    const marca = d.marca || d.brand || d.MARCA || '', modelo = d.modelo || d.model || d.MODELO || '', anoV = d.ano || d.anoModelo || d.year || d.ANO || '';
    const mb = normaliza(marca), mm = normaliza(modelo);
    const achado = carros.find((c) => mb.includes(normaliza(c.brand)) && mm.includes(normaliza(c.model)));
    if (false && anoV && /^\d{4}/.test(String(anoV))) { ano = String(anoV).slice(0, 4); guardar('c3d_ano2', ano); setAnoSel(); }
    if (achado) { msg.textContent = 'Encontramos: ' + achado.brand + ' ' + achado.model + (ano ? ' ' + ano : ''); abrir(achado); }
    else { msg.textContent = 'Ainda não temos o 3D de ' + (marca + ' ' + modelo).trim() + '. Busque as peças na loja.'; }
  } catch (e) { msg.textContent = 'Não foi possível consultar a placa agora.'; }
}

async function mostrarPecas(z) {
  if (!window.__mantemIncomp) mostrarIncomp = false;
  const Z = ZONAS[z], meu = ++seq;
  $('c3d-voltar').hidden = false; rotuloVoltar(rotuloAnterior(z)); mostrarBusca(false);
  $('c3d-ph-tag').textContent = trilha(z);
  $('c3d-ph-tit').textContent = Z.nome; entradaTitulo();
  $('c3d-ph-sub').textContent = 'Buscando na loja\u2026';
  const box = $('c3d-pc'); box.textContent = '';
  const lista = el('div', 'c3d-lista'); for (let i = 0; i < 4; i++) lista.appendChild(el('div', 'c3d-esq')); box.appendChild(lista);
  const ts = semAcento(Z.termo), mo = semAcento(atual.model), ms = semHifen(mo), br = semAcento(atual.brand);
  const cand = [[ts + ' ' + ms, 'modelo'], [ts + ' ' + mo, 'modelo'], [ts + ' ' + br + ' ' + mo, 'modelo'], [ts + ' ' + br, 'marca'], [ts, 'geral']];
  const vistos = new Set(), qs = cand.filter((c) => { const k = c[0].toLowerCase(); if (vistos.has(k)) return false; vistos.add(k); return true; });
  const verTodas = $('c3d-ver'); verTodas.hidden = false; verTodas.href = urlBusca(qs[0][0]); verTodas.textContent = 'Ver todas: ' + Z.nome.toLowerCase();
  const vm = $('c3d-ver-modelo'); vm.hidden = false; vm.href = urlBusca(atual.brand + ' ' + atual.model); vm.textContent = 'Todas as peças do ' + atual.model;
  const dv = $('c3d-duvida'); if (WHATSAPP) { dv.hidden = false; dv.href = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent('Olá! Preciso de ' + Z.nome.toLowerCase() + ' para ' + atual.brand + ' ' + atual.model + (ano ? ' ' + ano : '') + '.'); }
  let prods = [], tipo = '', falhou = false;
  let nOcultos = 0;
  if (CAT) { prods = produtosDaZona(z); nOcultos = prods.ocultos || 0; if (prods.length) tipo = 'catalogo'; }
  if (!prods.length) {
    try {
      for (let i = 0; i < qs.length; i++) { prods = await buscar(qs[i][0]); if (meu !== seq) return; if (prods.length) { tipo = qs[i][1]; break; } }
    } catch (e) { falhou = true; }
  }
  if (meu !== seq) return;
  box.textContent = '';
  if (falhou) {
    const v = el('div', 'c3d-vazio'); v.appendChild(el('strong', null, 'Busca indisponível no momento')); v.appendChild(document.createTextNode('Use o botão abaixo para ver as peças direto na loja.')); box.appendChild(v);
    $('c3d-ph-sub').textContent = 'Não foi possível carregar a lista.'; track('c3d_busca_erro', { carro: atual.id, parte: z }); return;
  }
  if (!prods.length) {
    const v = el('div', 'c3d-vazio'); v.appendChild(el('strong', null, 'Ainda não temos esta peça')); v.appendChild(document.createTextNode('Não encontramos ' + Z.nome.toLowerCase() + ' para o ' + atual.model + ' na loja. Veja produtos semelhantes ou fale com a gente.'));
    if (nOcultos) { const g0 = lerGaragem(); v.firstChild.textContent = 'Nenhum produto serve no seu veículo'; const bo = el('button', 'c3d-ocultos', nOcultos + (nOcultos > 1 ? ' produtos não servem' : ' produto não serve') + (g0.ano ? ' no ' + atual.model + ' ' + g0.ano : '') + '. Mostrar mesmo assim'); bo.type = 'button'; bo.onclick = () => { mostrarIncomp = true; window.__mantemIncomp = true; mostrarPecas(z); window.__mantemIncomp = false; }; v.appendChild(bo); }
    v.appendChild(botaoSemelhantes(z));
    v.appendChild(botaoLead('orcamento', { parte: z, peca: Z.nome }));
    { const bg = botaoGuia(z); if (bg) v.appendChild(bg); }
    if (WHATSAPP) { const w = el('a', 'c3d-btn c3d-zap', 'Pedir esta peça no WhatsApp'); w.style.marginTop = '14px'; w.target = '_blank'; w.rel = 'noopener'; w.href = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent('Olá! Procuro ' + Z.nome.toLowerCase() + ' para ' + atual.brand + ' ' + atual.model + (ano ? ' ' + ano : '') + '.'); v.appendChild(w); }
    box.appendChild(v); relacionadas(z, box);
    $('c3d-ph-sub').textContent = '0 produtos'; track('c3d_sem_resultado', { carro: atual.id, parte: z, ano: ano || '' }); return;
  }
  track('c3d_resultados', { carro: atual.id, parte: z, quantidade: prods.length, nivel: tipo });
  $('c3d-ph-sub').textContent = prods.length + (prods.length > 1 ? ' produtos' : ' produto') + (tipo === 'catalogo' ? ' para o ' + atual.model + (lerGaragem().ano ? ' ' + lerGaragem().ano : '') : tipo === 'modelo' ? (prods.length > 1 ? ' compatíveis' : ' compatível') + ' com o ' + atual.model : tipo === 'marca' ? ' da marca ' + atual.brand + ' (confira a compatibilidade)' : ' relacionados (confira a compatibilidade)');
  const ul = el('ul', 'c3d-lista');
  montarItens(ul, prods, z, tipo);
  box.appendChild(ul);
  if (tipo === 'catalogo' && CAT && CAT.origem && CAT.origem.nome) { const og = el('p', 'c3d-origem'); og.appendChild(document.createTextNode('Catálogo de demonstração com produtos da ')); const lk = el('a', null, CAT.origem.nome); if (seguro(CAT.origem.url)) { lk.href = CAT.origem.url; lk.target = '_blank'; lk.rel = 'noopener'; } og.appendChild(lk); og.appendChild(document.createTextNode('. Preço e estoque são confirmados na página do produto.')); box.appendChild(og); }
  entradaLista(ul);
  if (nOcultos) { const bo = el('button', 'c3d-ocultos', nOcultos + (nOcultos > 1 ? ' produtos não servem' : ' produto não serve') + ' no seu veículo. Mostrar'); bo.type = 'button'; bo.onclick = () => { mostrarIncomp = true; window.__mantemIncomp = true; mostrarPecas(z); window.__mantemIncomp = false; }; box.appendChild(bo); }
  box.appendChild(botaoSemelhantes(z));
  { const bg = botaoGuia(z); if (bg) box.appendChild(bg); }
  { const bo = botaoOficina(z); if (bo) box.appendChild(bo); }
  blocoConjunto(z, box, prods);
  relacionadas(z, box);
}

function montarItens(ul, prods, z, tipo) {
  prods.forEach((p, i) => {
    if (!seguro(p.url)) return;
    const li = el('li', 'c3d-item'); li.style.animationDelay = (i * 40) + 'ms';
    const a = el('a', 'c3d-prod'); a.href = p.url;
    let externo = false; try { externo = /^https?:\/\//i.test(p.url) && new URL(p.url).host !== location.host; } catch (e) {}
    if (externo) { a.target = '_blank'; a.rel = 'noopener'; }
    a.addEventListener('click', () => track('c3d_produto', { carro: atual.id, parte: z, produto: p.nome, url: p.url }));
    const ft = el('div', 'c3d-foto');
    const temImg = seguro(p.img) && p.img;
    if (temImg) definirImagem(ft, p);
    else ft.innerHTML = '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="1.6"/><path d="M21 16l-5-5-8 8"/></svg>';
    a.appendChild(ft);
    const tx = el('div'); tx.appendChild(el('strong', null, p.nome));
    const bd = el('div', 'c3d-sel-bd');
    const a1 = numPreco(p.preco), a0 = numPreco(p.preco_de);
    if (a1 && a0 && a0 > a1) bd.appendChild(el('span', 'c3d-bd off', '-' + Math.round((1 - a1 / a0) * 100) + '%'));
    if (p._st === 'serve' || p._st === 'universal') bd.appendChild(el('span', 'c3d-bd ok', '\u2714 ' + p._msg));
    else if (p._st === 'nao') bd.appendChild(el('span', 'c3d-bd nao', '\u2716 ' + p._msg));
    else if (p._st === 'confira') bd.appendChild(el('span', 'c3d-bd chk', p._msg));
    else if (tipo === 'semelhante') bd.appendChild(el('span', 'c3d-bd chk', 'Semelhante \u00b7 confira a compatibilidade'));
    if (ano) { const fx = faixaAno(p.nome); const serve = fx && +ano >= fx[0] && +ano <= fx[1]; bd.appendChild(el('span', 'c3d-bd ' + (serve ? 'ok' : 'chk'), serve ? 'Serve no ' + ano : 'Confira o ano')); }
    if (bd.children.length) tx.appendChild(bd);
    if (p.preco) { const pr = el('div', 'c3d-preco'); if (p.preco_de) pr.appendChild(el('s', null, p.preco_de)); pr.appendChild(document.createTextNode(p.preco)); if (p.pix) pr.appendChild(el('small', 'c3d-pix', 'ou R$ ' + p.pix + ' no Pix')); tx.appendChild(pr); }
    if (p.oem && p.oem.length) tx.appendChild(el('div', 'c3d-oem', 'OEM ' + p.oem.slice(0, 2).join(' \u00b7 ')));
    { const fr = freteDe(p); if (fr) tx.appendChild(el('div', 'c3d-frete', fr)); }
    a.appendChild(tx); li.appendChild(a);
    if (temImg) { const zb = el('button', 'c3d-zoom'); zb.type = 'button'; zb.title = 'Ampliar foto'; zb.setAttribute('aria-label', 'Ampliar foto de ' + p.nome); zb.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M11 8v6M8 11h6"/></svg>'; zb.onclick = () => abrirLightbox(ft.dataset.src || p.img, p.nome); li.appendChild(zb); }
    const acoes = el('div', 'c3d-acoes');
    const pid = (p.url.match(/-p(\d+)(?:[\/?#]|$)/) || [])[1];
    const compravel = !externo && CFG.plataforma === 'iset' && a1 && a1 > 0 && pid;
    if (p.estoque === 0 || p.estoque === '0') { const av = el('button', 'c3d-add sec', 'Avise-me quando chegar'); av.type = 'button'; av.onclick = () => abrirLead('estoque', { produto: p, parte: z }); acoes.appendChild(av); }
    else if (compravel) { const cb = el('button', 'c3d-add', 'Adicionar ao carrinho'); cb.type = 'button'; cb.onclick = () => adicionarCarrinho(pid, cb, p); acoes.appendChild(cb); }
    else { const vb = el('a', 'c3d-add' + (externo ? '' : ' sec'), externo ? 'Ver na loja \u2197' : 'Consultar valor'); vb.href = p.url; if (externo) { vb.target = '_blank'; vb.rel = 'noopener'; } acoes.appendChild(vb); }
    if (tipo !== 'busca') { const lc = el('label', 'c3d-cmp'); const ck = document.createElement('input'); ck.type = 'checkbox'; ck.checked = comparar.some((x) => x.url === p.url); ck.onchange = () => alternarComparar(p, ck); lc.appendChild(ck); lc.appendChild(el('span', null, 'Comparar')); acoes.appendChild(lc); }
    li.appendChild(acoes);
    ul.appendChild(li);
  });
}
/* produtos em destaque da página inicial (último recurso dos semelhantes; só plataforma iSET) */
async function buscarDestaques() {
  if (CFG.plataforma !== 'iset') return [];
  const r = await fetch('/', { credentials: 'same-origin' }); if (!r.ok) return [];
  const buf = await r.arrayBuffer(); let html; try { html = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { html = new TextDecoder('windows-1252').decode(buf); }
  const d = new DOMParser().parseFromString(html, 'text/html');
  const txt = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : '');
  const imgDe = (e) => { const i = e && e.querySelector('img'); return i ?(i.getAttribute('data-src') || i.getAttribute('src') || '') : ''; };
  return [...d.querySelectorAll('article.isb-card')].slice(0, 12).map((c) => {
    const a = c.querySelector('a.isb-card__name') || c.querySelector('a[href]'); if (!a) return null;
    return { nome: txt(a), url: a.getAttribute('href') || '', img: imgDe(c), preco: txt(c.querySelector('.isb-price__now')), preco_de: txt(c.querySelector('.isb-price s, .isb-price del, .isb-price__old, .isb-price__was')) };
  }).filter(Boolean);
}
/* ===== Produtos semelhantes: amplia a busca (peças irmãs, sistema e modelo) quando não há o produto exato ===== */
function termosSemelhantes(z) {
  const Z = ZONAS[z], mq = Z.maq && ZONAS[Z.maq], termos = [];
  const add = (t) => { t = semAcento(String(t || '')).trim(); if (t && termos.indexOf(t) < 0) termos.push(t); };
  add(Z.termo + ' ' + atual.model); add(Z.termo);
  semAcento(Z.termo).split(/\s+/).filter((w) => w.length > 3).forEach(add);
  (RELACIONADAS[z] || []).forEach((k) => { if (ZONAS[k]) add(ZONAS[k].termo); });
  if (mq) { add(mq.termo); add(mq.nome); }
  add(atual.brand + ' ' + atual.model); add(atual.model); add(atual.brand);
  return termos;
}
/* ===== Orçamento, aviso de estoque, oficinas, kits e comparação ===== */
const COSTUMA = {
  'termostato-arref': ['bomba-agua-arref', 'mangueira-arref', 'radiador-arref', 'reservatorio-arref'], 'bomba-agua-arref': ['termostato-arref', 'mangueira-arref', 'correia'], 'radiador-arref': ['mangueira-arref', 'ventoinha-arref', 'termostato-arref'],
  'mangueira-arref': ['termostato-arref', 'radiador-arref'], 'ventoinha-arref': ['radiador-arref', 'termostato-arref'], 'reservatorio-arref': ['mangueira-arref', 'radiador-arref'],
  'pastilha': ['disco-freio', 'flexivel-freio', 'pinca'], 'disco-freio': ['pastilha', 'flexivel-freio'], 'pinca': ['pastilha', 'flexivel-freio'], 'flexivel-freio': ['pastilha', 'disco-freio'],
  'amortecedor': ['coxim', 'batente', 'mola', 'bieleta'], 'coxim': ['amortecedor', 'batente'], 'batente': ['amortecedor', 'coxim'], 'bandeja': ['pivo', 'bieleta', 'estabilizadora'], 'pivo': ['bandeja', 'bieleta'], 'bieleta': ['estabilizadora', 'amortecedor'],
  'correia': ['tensor', 'polia-guia', 'bomba-dagua-kit'], 'tensor': ['correia', 'polia-guia'], 'polia-guia': ['tensor', 'correia'], 'distribuicao': ['tensor', 'polia-guia', 'bomba-dagua-kit'],
  'vela': ['bobina-v6', 'corpo-borboleta'], 'bobina-v6': ['vela', 'corpo-borboleta'], 'cabecote': ['junta', 'valvulas', 'vela'], 'junta': ['cabecote', 'vela', 'carter'], 'carter': ['junta', 'filtro-oleo'],
  'embreagem': ['disco-embreagem', 'plato', 'rolamento-embreagem'], 'disco-embreagem': ['plato', 'rolamento-embreagem'], 'plato': ['disco-embreagem', 'rolamento-embreagem'],
  'alternador': ['bateria', 'polia-alt', 'regulador'], 'bateria': ['alternador', 'terminal-bateria'], 'partida': ['bateria', 'solenoide', 'bendix'],
  'lampada-farol': ['lente-farol', 'refletor'], 'farol': ['lampada-farol', 'lente-farol'], 'mola-lift': ['amortecedor-lift', 'coxim-lift', 'bandeja-lift', 'barra-track'], 'lift': ['mola-lift', 'amortecedor-lift', 'barra-track'],
  'corpo-borboleta': ['bobina-v6', 'vela', 'coletor-admissao'], 'turbo': ['turbina', 'cartucho'], 'direcao': ['terminal-direcao', 'barra-axial', 'coifa-direcao']
};
let comparar = [];
function fechaModal(id) { const m = $(id); if (m) m.remove(); }
function criaModal(id, titulo, subtitulo) {
  fechaModal(id);
  const f = el('div', 'c3d-modal'); f.id = id; f.setAttribute('role', 'dialog'); f.setAttribute('aria-modal', 'true'); f.setAttribute('aria-label', titulo);
  const cx = el('div', 'c3d-modal-cx'); const cab = el('div', 'c3d-modal-cab'); const t = el('div'); t.appendChild(el('h4', null, titulo)); if (subtitulo) t.appendChild(el('p', null, subtitulo)); cab.appendChild(t);
  const x = el('button', 'c3d-modal-x', '\u00d7'); x.type = 'button'; x.setAttribute('aria-label', 'Fechar'); x.onclick = () => f.remove(); cab.appendChild(x); cx.appendChild(cab);
  const corpo = el('div', 'c3d-modal-corpo'); cx.appendChild(corpo); f.appendChild(cx);
  f.addEventListener('mousedown', (e) => { if (e.target === f) f.remove(); });
  const tecla = (e) => { if (e.key === 'Escape') { e.stopPropagation(); f.remove(); document.removeEventListener('keydown', tecla, true); } };
  document.addEventListener('keydown', tecla, true); document.body.appendChild(f); setTimeout(() => x.focus(), 30);
  return corpo;
}
function contatoSalvo() { try { return JSON.parse(ler('apc_contato') || '{}') || {}; } catch (e) { return {}; } }
/* orçamento (peça sem produto) e aviso de estoque (produto esgotado): WhatsApp, webhook e/ou e-mail da loja */
function abrirLead(tipo, ctx) {
  ctx = ctx || {}; const g = lerGaragem(), ct = contatoSalvo();
  const veic = atual ? [atual.brand, atual.model, g.ano, g.motor].filter(Boolean).join(' ') : '';
  const estoque = tipo === 'estoque';
  const corpo = criaModal('c3d-lead', estoque ? 'Avise-me quando chegar' : 'Pedir orçamento', estoque ? (ctx.produto ? ctx.produto.nome : '') : 'Conte o que você procura e respondemos pelo WhatsApp.');
  const campo = (rotulo, nome, valor, tipoIn, obrigatorio, ph) => { const l = el('label', 'c3d-lead-c'); l.appendChild(el('span', null, rotulo + (obrigatorio ? ' *' : ''))); const i = document.createElement(tipoIn === 'area' ? 'textarea' : 'input'); if (tipoIn !== 'area') i.type = tipoIn || 'text'; i.name = nome; i.value = valor || ''; if (ph) i.placeholder = ph; if (tipoIn === 'area') i.rows = 3; l.appendChild(i); corpo.appendChild(l); return i; };
  const iNome = campo('Seu nome', 'nome', ct.nome, 'text', true), iZap = campo('WhatsApp (com DDD)', 'whats', ct.whats, 'tel', true, '(11) 99999-9999');
  const iMail = campo('E-mail', 'email', ct.email, 'email', false), iVeic = campo('Veículo', 'veiculo', veic, 'text', false);
  const iPeca = estoque ? null : campo('Peça procurada', 'peca', ctx.peca || '', 'text', true), iObs = campo('Observações (ano, versão, código da peça...)', 'obs', '', 'area', false);
  const msg = el('p', 'c3d-lead-msg'); corpo.appendChild(msg);
  const env = el('button', 'c3d-btn', estoque ? 'Quero ser avisado' : 'Enviar pedido'); env.type = 'button'; env.style.cssText = 'width:100%;border:0;cursor:pointer;font-family:inherit'; corpo.appendChild(env);
  corpo.appendChild(el('small', 'c3d-lead-nota', 'Usamos seus dados só para responder a este pedido.'));
  env.onclick = () => {
    const zap = iZap.value.replace(/\D/g, '');
    if (iNome.value.trim().length < 2) { msg.textContent = 'Informe o seu nome.'; iNome.focus(); return; }
    if (zap.length < 10 || zap.length > 13) { msg.textContent = 'Informe um WhatsApp com DDD.'; iZap.focus(); return; }
    if (iPeca && iPeca.value.trim().length < 2) { msg.textContent = 'Diga qual peça você procura.'; iPeca.focus(); return; }
    const dados = { tipo: tipo, nome: iNome.value.trim(), whats: zap, email: iMail.value.trim(), veiculo: iVeic.value.trim(), peca: iPeca ? iPeca.value.trim() : '', produto: ctx.produto ? ctx.produto.nome : '', url: ctx.produto ? ctx.produto.url : '', obs: iObs.value.trim(), loja: CFG.loja.nome || '', t: new Date().toISOString() };
    guardar('apc_contato', JSON.stringify({ nome: dados.nome, whats: zap, email: dados.email }));
    const L = CFG.leads || {};
    if (L.webhook) fetch(L.webhook, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(dados) }).catch(() => {});
    track(estoque ? 'c3d_estoque_aviso' : 'c3d_orcamento', { parte: ctx.parte || '', carro: atual && atual.id, produto: dados.produto, peca: dados.peca });
    const texto = (estoque ? 'Olá! Quero ser avisado quando chegar: ' + dados.produto : 'Olá! Quero um orçamento de ' + dados.peca) + (dados.veiculo ? '\nVeículo: ' + dados.veiculo : '') + (dados.obs ? '\nObs.: ' + dados.obs : '') + '\nNome: ' + dados.nome + '\nWhatsApp: ' + zap + (dados.email ? '\nE-mail: ' + dados.email : '') + (dados.url ? '\n' + dados.url : '');
    if (WHATSAPP) window.open('https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(texto), '_blank', 'noopener');
    else if (L.email && !L.webhook) location.href = 'mailto:' + L.email + '?subject=' + encodeURIComponent(estoque ? 'Aviso de estoque' : 'Pedido de orçamento') + '&body=' + encodeURIComponent(texto);
    corpo.textContent = ''; corpo.appendChild(el('div', 'c3d-vazio', '')); const ok = corpo.firstChild; ok.appendChild(el('strong', null, 'Pedido enviado!')); ok.appendChild(document.createTextNode('Vamos responder pelo WhatsApp informado. Obrigado!'));
  };
}
function botaoLead(tipo, ctx) {
  const b = el('button', 'c3d-btn sec c3d-lead-bt', tipo === 'estoque' ? 'Avise-me quando chegar' : 'Pedir orçamento desta peça'); b.type = 'button';
  b.style.cssText = 'margin:10px 0 0;width:100%;border:0;cursor:pointer;font-family:inherit;background:linear-gradient(135deg,#ff8a4c,#ff6a2a);color:#fff'; b.onclick = () => abrirLead(tipo, ctx); return b;
}
/* oficinas parceiras (loja.config.json → "oficinas") */
function botaoOficina(z) {
  if (!(CFG.oficinas && CFG.oficinas.length)) return null;
  const b = el('button', 'c3d-btn sec', 'Instalar com um parceiro'); b.type = 'button'; b.style.cssText = 'margin:10px 0 0;width:100%;border:0;cursor:pointer;font-family:inherit';
  b.onclick = () => abrirOficinas(z); return b;
}
function abrirOficinas(z) {
  const g = lerGaragem(), Z = ZONAS[z], corpo = criaModal('c3d-ofi', 'Instalar com um parceiro', 'Oficinas indicadas pela loja' + (g.uf ? ' (primeiro as de ' + g.uf + ')' : '') + '.');
  const lista = CFG.oficinas.slice().sort((a, b) => (b.uf === g.uf) - (a.uf === g.uf));
  lista.forEach((o) => {
    const c = el('div', 'c3d-ofi-c'); const t = el('div'); t.appendChild(el('b', null, o.nome)); t.appendChild(el('small', null, [o.endereco, o.cidade && o.uf ? o.cidade + '/' + o.uf : (o.cidade || o.uf)].filter(Boolean).join(' \u00b7 '))); c.appendChild(t);
    const ac = el('div', 'c3d-ofi-ac'); const zap = String(o.whatsapp || o.tel || '').replace(/\D/g, '');
    if (zap) { const a = el('a', 'c3d-btn', 'WhatsApp'); a.href = 'https://wa.me/' + (zap.length <= 11 ? '55' + zap : zap) + '?text=' + encodeURIComponent('Olá! Comprei ' + Z.nome.toLowerCase() + ' na ' + (CFG.loja.nome || 'loja') + ' e quero instalar no meu ' + (atual ? atual.brand + ' ' + atual.model : 'veículo') + '. Pode me passar valor e prazo?'); a.target = '_blank'; a.rel = 'noopener'; a.onclick = () => track('c3d_oficina', { oficina: o.nome, parte: z }); ac.appendChild(a); }
    if (o.mapa) { const m = el('a', 'c3d-btn sec', 'Mapa'); m.href = o.mapa; m.target = '_blank'; m.rel = 'noopener'; ac.appendChild(m); }
    c.appendChild(ac); corpo.appendChild(c);
  });
}
/* kits e "costuma ser trocado junto" */
async function levarKit(kit, btn, itens) {
  if (CFG.plataforma !== 'iset') { document.querySelectorAll('.c3d-kit-i a').forEach((a) => { a.style.textDecoration = 'underline'; }); avisar('Abra cada item do kit pelos links acima.'); return; }
  btn.disabled = true; const antes = btn.textContent; btn.textContent = 'Adicionando\u2026';
  for (const pr of itens) { const pid = (pr.url.match(/-p(\d+)(?:[\/?#]|$)/) || [])[1]; if (!pid) continue; const fake = { textContent: '', disabled: false, classList: { add() {}, remove() {} } }; try { await adicionarCarrinho(pid, fake, pr); } catch (e) {} }
  track('c3d_kit', { kit: kit.id || kit.nome }); btn.textContent = 'Kit adicionado \u2713'; setTimeout(() => { btn.disabled = false; btn.textContent = antes; }, 3000);
}
function blocoConjunto(z, box, atuais) {
  if (!CAT) return;
  const vistos = new Set((atuais || []).map((x) => x.url)), ks = chavesDaZona(z);
  (CAT.kits || []).filter((k) => (k.itens || []).some((sku) => { const pr = CAT.produtos.find((x) => x.sku === sku); return pr && (pr.pecas || []).some((pk) => ks.indexOf(pk) >= 0); })).slice(0, 2).forEach((k) => {
    const itens = (k.itens || []).map((sku) => CAT.produtos.find((x) => x.sku === sku)).filter(Boolean).map((pr) => Object.assign({}, pr, { preco: fmtPreco(pr.preco) }));
    if (itens.length < 2) return;
    const soma = itens.reduce((a, x) => a + (numPreco(x.preco) || 0), 0), desc = k.desconto ? soma * (1 - k.desconto / 100) : soma;
    const w = el('div', 'c3d-kit'); w.appendChild(el('div', 'c3d-sec-t', 'Kit completo')); w.appendChild(el('b', null, k.nome));
    const ul = el('ul', 'c3d-kit-i'); itens.forEach((x) => { const li = el('li'); const a = el('a', null, x.nome); a.href = x.url; li.appendChild(a); li.appendChild(el('span', null, x.preco)); ul.appendChild(li); }); w.appendChild(ul);
    const pr = el('div', 'c3d-kit-p'); if (k.desconto && soma) pr.appendChild(el('s', null, fmtPreco(soma))); pr.appendChild(document.createTextNode(fmtPreco(desc))); if (k.desconto) pr.appendChild(el('em', null, ' ' + k.desconto + '% off no kit')); w.appendChild(pr);
    const b = el('button', 'c3d-add', CFG.plataforma === 'iset' ? 'Levar o kit completo' : 'Ver os itens do kit'); b.type = 'button'; b.onclick = () => levarKit(k, b, itens); w.appendChild(b); box.appendChild(w);
  });
  const rel = COSTUMA[z] || COSTUMA[ZONAS[z].maq] || [], outros = [];
  rel.forEach((kz) => produtosDaZona(kz).forEach((pr) => { if (!vistos.has(pr.url) && pr._st !== 'nao' && outros.length < 3) { vistos.add(pr.url); outros.push(pr); } }));
  if (outros.length) { box.appendChild(el('div', 'c3d-sec-t', 'Costuma ser trocado junto')); const ul = el('ul', 'c3d-lista'); montarItens(ul, outros, z, 'junto'); box.appendChild(ul); }
}
/* comparar produtos (até 3) */
function alternarComparar(pr, ck) {
  const i = comparar.findIndex((x) => x.url === pr.url);
  if (i >= 0) comparar.splice(i, 1); else { if (comparar.length >= 3) { ck.checked = false; avisar('Compare até 3 produtos.'); return; } comparar.push(pr); }
  barraComparar();
}
function barraComparar() {
  let b = $('c3d-cmp-bar'); const pn = $('c3d-painel');
  if (!comparar.length) { if (b) b.remove(); return; }
  if (!b) { b = el('div', 'c3d-cmp-bar'); b.id = 'c3d-cmp-bar'; pn.insertBefore(b, pn.querySelector('.c3d-pf')); }
  b.textContent = ''; b.appendChild(el('span', null, 'Comparar (' + comparar.length + '/3)'));
  const ab = el('button', null, 'Abrir comparação'); ab.type = 'button'; ab.disabled = comparar.length < 2; ab.onclick = abrirComparacao; b.appendChild(ab);
  const lp = el('button', 'lp', 'Limpar'); lp.type = 'button'; lp.onclick = () => { comparar = []; barraComparar(); document.querySelectorAll('.c3d-cmp input').forEach((i) => { i.checked = false; }); }; b.appendChild(lp);
}
function abrirComparacao() {
  track('c3d_comparar', { produtos: comparar.map((x) => x.nome).join(' | ') });
  const corpo = criaModal('c3d-cmp', 'Comparar produtos', atual ? 'Para o ' + atual.brand + ' ' + atual.model : '');
  const tb = document.createElement('table'); tb.className = 'c3d-cmp-t';
  const linhas = [
    ['', (x) => { const d = el('div'); if (x.img) { const im = document.createElement('img'); im.src = x.img; im.alt = ''; im.loading = 'lazy'; d.appendChild(im); } const a = el('a', null, x.nome); a.href = x.url; d.appendChild(a); return d; }],
    ['Preço', (x) => { const d = el('b', null, x.preco || '\u2014'); return d; }],
    ['No Pix', (x) => document.createTextNode(x.pix ? 'R$ ' + x.pix : '\u2014')],
    ['Anos', (x) => document.createTextNode(x.anos && x.anos.length ? x.anos[0] + (x.anos[1] && x.anos[1] !== x.anos[0] ? '\u2013' + x.anos[1] : '') : '\u2014')],
    ['Serve no seu veículo', (x) => { if (!x.veiculos && x._st == null) return document.createTextNode('\u2014'); const sc = x._st ? { st: x._st, msg: x._msg } : statusCompat(x); return el('span', 'c3d-bd ' + (sc.st === 'serve' || sc.st === 'universal' ? 'ok' : sc.st === 'nao' ? 'nao' : 'chk'), sc.msg); }],
    ['Tipo', (x) => document.createTextNode(x.tipo ? x.tipo.charAt(0).toUpperCase() + x.tipo.slice(1) : '\u2014')],
    ['Marca', (x) => document.createTextNode(x.marca || '\u2014')],
    ['Garantia', (x) => document.createTextNode(x.garantia || '\u2014')],
    ['Código OEM', (x) => document.createTextNode(x.oem && x.oem.length ? x.oem.slice(0, 2).join(' \u00b7 ') : '\u2014')],
    ['Entrega', (x) => document.createTextNode(freteDe(x) || '\u2014')],
    ['', (x) => { const a = el('a', 'c3d-add', 'Ver produto'); a.href = x.url; try { if (new URL(x.url, location.href).host !== location.host) { a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Ver na loja \u2197'; } } catch (e) {} return a; }]
  ];
  linhas.forEach(([rot, fn]) => { const tr = document.createElement('tr'); const th = document.createElement('th'); th.textContent = rot; tr.appendChild(th); comparar.forEach((x) => { const td = document.createElement('td'); td.appendChild(fn(x)); tr.appendChild(td); }); if (rot && [...tr.querySelectorAll('td')].every((td) => td.textContent === '\u2014')) return; tb.appendChild(tr); });
  const w = el('div', 'c3d-cmp-w'); w.appendChild(tb); corpo.appendChild(w);
}
function botaoSemelhantes(z) {
  const b = el('button', 'c3d-btn sec c3d-sem', 'Ver produtos semelhantes'); b.type = 'button';
  b.style.cssText = 'margin:14px 0 0;width:100%;border:0;cursor:pointer;font-family:inherit;background:rgba(255,122,61,.16);box-shadow:inset 0 0 0 1px #ff7a3d';
  b.onclick = () => { track('c3d_semelhantes_clique', { carro: atual.id, parte: z }); mostrarSemelhantes(z); };
  return b;
}
async function mostrarSemelhantes(z) {
  const Z = ZONAS[z], meu = ++seq, box = $('c3d-pc');
  $('c3d-voltar').hidden = false; mostrarBusca(false); $('c3d-ph-tag').textContent = 'Produtos semelhantes'; $('c3d-ph-tit').textContent = Z.nome; entradaTitulo();
  $('c3d-ph-sub').textContent = 'Buscando produtos parecidos na loja\u2026';
  box.textContent = ''; const esq = el('div', 'c3d-lista'); for (let i = 0; i < 4; i++) esq.appendChild(el('div', 'c3d-esq')); box.appendChild(esq);
  const vistos = new Set(), achados = [];
  const junta = (arr) => (arr || []).forEach((pr) => { if (pr && pr.url && !vistos.has(pr.url)) { vistos.add(pr.url); achados.push(pr); } });
  if (CAT) [z].concat(RELACIONADAS[z] || [], Z.maq ? [Z.maq] : []).forEach((k) => junta(produtosDaZona(k)));
  const termos = termosSemelhantes(z);
  for (let i = 0; i < termos.length && achados.length < 12; i++) { try { junta(await buscar(termos[i])); } catch (e) {} if (meu !== seq) return; }
  let destaques = false;
  if (!achados.length) { try { junta(await buscarDestaques()); destaques = achados.length > 0; } catch (e) {} }
  if (meu !== seq) return;
  box.textContent = '';
  track('c3d_semelhantes', { carro: atual.id, parte: z, quantidade: achados.length });
  if (achados.length) {
    const ul = el('ul', 'c3d-lista'); montarItens(ul, achados.slice(0, 12), z, 'semelhante'); box.appendChild(ul); entradaLista(ul);
    $('c3d-ph-sub').textContent = destaques ? 'Ainda não há peças parecidas cadastradas. Mostrando outros produtos da loja (teste): podem não servir no ' + atual.model + '.' : achados.length + (achados.length > 1 ? ' produtos semelhantes' : ' produto semelhante') + '. Podem não servir no ' + atual.model + ': confira a compatibilidade.';
  } else {
    const v = el('div', 'c3d-vazio'); v.appendChild(el('strong', null, 'Nenhum produto semelhante encontrado')); v.appendChild(document.createTextNode('Veja todas as peças do ' + atual.model + ' na loja ou fale com a gente.')); v.appendChild(botaoLead('orcamento', { parte: z, peca: Z.nome }));
    if (WHATSAPP) { const w = el('a', 'c3d-btn c3d-zap', 'Pedir esta peça no WhatsApp'); w.style.marginTop = '14px'; w.target = '_blank'; w.rel = 'noopener'; w.href = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent('Olá! Procuro ' + Z.nome.toLowerCase() + ' para ' + atual.brand + ' ' + atual.model + '.'); v.appendChild(w); }
    box.appendChild(v); $('c3d-ph-sub').textContent = '0 produtos';
  }
  const vb = el('button', 'c3d-btn sec', 'Voltar para ' + Z.nome); vb.type = 'button'; vb.style.cssText = 'margin:14px 0 0;width:100%;border:0;cursor:pointer;font-family:inherit'; vb.onclick = () => mostrarPecas(z); box.appendChild(vb);
  const verTodas = $('c3d-ver'); verTodas.hidden = false; verTodas.href = urlBusca(termos[1] || termos[0]); verTodas.textContent = 'Ver na loja: ' + (termos[1] || termos[0]);
}

document.querySelectorAll('.c3d-mapa .z').forEach((g) => { g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button'); g.setAttribute('aria-label', ZONAS[g.dataset.z].nome); g.onclick = () => escolher(g.dataset.z, true); g.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); escolher(g.dataset.z, true); } }; });
function voltarPartes(sisId) { seq++; zonaAtual = null; desfazerExplosao(); irGaveta('peek'); sincronizarUrl(null); painelInicial(sisId || null); mv.cameraOrbit = vista(32, 74, 105); $('c3d-dica').classList.remove('off'); }
function voltarNivel() {
  if (emGuia) { emGuia = false; escolher(guiaZ, true); return; }
  const z = zonaAtual;
  if (!emDiag && z && ZONAS[z]) {
    const mq = ZONAS[z].maq;
    if (mq && mq !== z) { escolher(mq, true); return; }
    const sx = sistemaDe(mq || z); voltarPartes(sx ? sx.id : null); return;
  }
  voltarPartes(null);
}
$('c3d-voltar').onclick = voltarNivel;
document.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (!$('c3d-lb').hidden) { fecharLightbox(); return; } if (!$('c3d-voltar').hidden) voltarNivel(); });
$('c3d-lb').onclick = (e) => { if (e.target === $('c3d-lb') || e.target.id === 'c3d-lb-x') fecharLightbox(); };
carros.forEach((c) => { const o = document.createElement('option'); o.value = c.brand + ' ' + c.model; $('c3d-bc-lista').appendChild(o); });
$('c3d-bc-ok').onclick = abrirPorNome; $('c3d-bc').onkeydown = (e) => { if (e.key === 'Enter') abrirPorNome(); };
if (PLACA_API) { $('c3d-placa').hidden = false; $('c3d-placa-ok').onclick = buscarPlaca; $('c3d-placa-in').onkeydown = (e) => { if (e.key === 'Enter') buscarPlaca(); }; }
/* garante o container e o botão do motor mesmo se o HTML colado na loja for de uma versão anterior */
(function garantirMotorUI() {
  const palco = $('c3d-palco'); if (!palco) return;
  if (!$('c3d-motor3d')) { const d = el('div', 'c3d-motor3d'); d.id = 'c3d-motor3d'; mv.insertAdjacentElement('afterend', d); }
  const f = palco.querySelector('.c3d-ferr'); if (!f) return;
  const botao = (id, titulo, svg, pressed) => {
    if ($(id)) return;
    const b = el('button', 'c3d-ico c3d-mot-ctl c3d-off'); b.id = id; b.type = 'button'; if (pressed) b.setAttribute('aria-pressed', 'true'); b.title = titulo; b.setAttribute('aria-label', titulo); b.innerHTML = svg; f.insertBefore(b, f.firstChild);
  };
  botao('c3d-rotulos', 'Mostrar ou esconder os nomes das peças', '<svg viewBox="0 0 24 24"><path d="M4 7h9M4 12h6M4 17h9"/><circle cx="17" cy="7" r="2"/><circle cx="14" cy="12" r="2"/><circle cx="17" cy="17" r="2"/></svg>', true);
  botao('c3d-360', 'Ver fotos 360° da peça real', '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="12" rx="9" ry="4"/><path d="M12 3a4 9 0 0 1 0 18M12 3a4 9 0 0 0 0 18"/></svg>', false);
  botao('c3d-ar', 'Ver em realidade aumentada (tamanho real)', '<svg viewBox="0 0 24 24"><path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/></svg>', false);
  botao('c3d-qual', 'Qualidade realista (sombras e reflexos)', '<svg viewBox="0 0 24 24"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/></svg>', true);
  botao('c3d-explodir', 'Expandir ou montar a peça', '<svg viewBox="0 0 24 24"><path d="M12 3v5M9.5 5.5 12 3l2.5 2.5M12 21v-5M9.5 18.5 12 21l2.5-2.5M3 12h5M5.5 9.5 3 12l2.5 2.5M21 12h-5M18.5 9.5 21 12l-2.5 2.5"/></svg>', true);
  $('c3d-explodir').classList.remove('c3d-off');
  if (!$('c3d-mapa-btn')) {
    const bm = el('button', 'c3d-ico'); bm.id = 'c3d-mapa-btn'; bm.type = 'button'; bm.title = 'Mapa de peças por sistema'; bm.setAttribute('aria-label', 'Mapa de peças por sistema');
    bm.innerHTML = '<svg viewBox="0 0 24 24"><path d="M9 4 3 6.5v13L9 17l6 3 6-2.5v-13L15 7 9 4Z"/><path d="M9 4v13M15 7v13"/></svg>'; f.appendChild(bm);
  }
  const mm = palco.querySelector('.c3d-mapa'); if (mm && !mm.querySelector('.c3d-mapa-amp')) { const ba = el('button', 'c3d-mapa-amp', 'Ampliar'); ba.type = 'button'; ba.onclick = abrirMapa; mm.appendChild(ba); }
})();
$('c3d-mapa-btn').onclick = () => { const pop = $('c3d-mapa-pop'); if (pop && pop.classList.contains('on')) fecharMapa(); else abrirMapa(); };
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { const pop = $('c3d-mapa-pop'); if (pop && pop.classList.contains('on')) { e.stopImmediatePropagation(); fecharMapa(); } } }, true);
/* cabeçalho: texto atual e, com um único veículo, sem seletores desnecessários */
function refinarCabecalho() {
  const sec = $('c3d'); if (!sec) return;
  const sub = sec.querySelector('.c3d-sub'); if (sub) sub.textContent = 'Escolha o seu veículo, toque no carro ou escolha o sistema (motor, suspensão, freios, elétrica) e veja as peças da loja para aquele modelo.';
  const ps = sec.querySelector('.c3d-passos'); if (ps) ps.innerHTML = '<li><b>1</b>Escolha o veículo</li><li><b>2</b>Toque no carro ou escolha o sistema</li><li><b>3</b>Veja as peças</li>';
  sec.classList.toggle('c3d-uni', carros.length <= 1);
}
refinarCabecalho();
/* pinos com nome sobre o carro: mostram onde tocar */
const PINOS_CARRO = [
  { k: 'motor', nome: 'Motor', a: 0.3, b: 0, h: 0.4, n: 'up' },
  { k: 'farol', nome: 'Faróis', a: 0.47, b: 0.3, h: 0.31, lados: 1, n: 'f' },
  { k: 'rodas', nome: 'Rodas', a: 0.335, b: 0.43, h: 0.17, lados: 1, n: 'l' },
  { k: 'retrovisor', nome: 'Retrovisores', a: 0.235, b: 0.5, h: 0.53, lados: 1, n: 'l' },
  { k: 'lanterna', nome: 'Lanternas', a: -0.47, b: 0.3, h: 0.42, lados: 1, n: 't' }
];
function eixosCarro(c) { return { '+z': [[0, 0, 1], [1, 0, 0]], '-z': [[0, 0, -1], [-1, 0, 0]], '+x': [[1, 0, 0], [0, 0, -1]], '-x': [[-1, 0, 0], [0, 0, 1]] }[c.frente || '+z'] || [[0, 0, 1], [1, 0, 0]]; }
function pinosCarro() {
  document.querySelectorAll('.c3d-pino').forEach((n) => n.remove());
  if (!atual || !atual.file || !mv.model) return;
  let d, ct; try { d = mv.getDimensions(); ct = mv.getBoundingBoxCenter(); } catch (er) { return; }
  const ax = eixosCarro(atual), f = ax[0], l = ax[1];
  const L = Math.abs(f[0] * d.x + f[2] * d.z), W = Math.abs(l[0] * d.x + l[2] * d.z), Hh = d.y;
  PINOS_CARRO.forEach((pn) => {
    (pn.lados ? [1, -1] : [0]).forEach((sg, i) => {
      const b = pn.lados ? pn.b * sg : pn.b;
      const pos = [ct.x + f[0] * L * pn.a + l[0] * W * b, (ct.y - Hh / 2) + Hh * pn.h, ct.z + f[2] * L * pn.a + l[2] * W * b];
      const nr = pn.n === 'up' ? [0, 1, 0] : pn.n === 'f' ? f : pn.n === 't' ? [-f[0], 0, -f[2]] : [l[0] * sg, 0, l[2] * sg];
      const bt = document.createElement('button'); bt.type = 'button'; bt.className = 'c3d-pino'; bt.slot = 'hotspot-pino-' + pn.k + '-' + i;
      bt.setAttribute('data-position', pos.map((v) => v.toFixed(3)).join(' ')); bt.setAttribute('data-normal', nr.map((v) => v.toFixed(3)).join(' ')); bt.setAttribute('data-visibility-attribute', 'visible');
      bt.setAttribute('aria-label', 'Ver peças: ' + pn.nome);
      bt.innerHTML = '<span class="dot"></span><span class="lb">' + pn.nome + '</span>';
      const n = CAT ? contagemZona(pn.k) : null; if (n > 0) { const bi = document.createElement('i'); bi.textContent = n; bt.querySelector('.lb').appendChild(bi); }
      bt.addEventListener('click', (e) => { e.stopPropagation(); escolher(pn.k, false); });
      mv.appendChild(bt);
    });
  });
  const palco = $('c3d-palco'); palco.classList.add('c3d-pinos-lb'); clearTimeout(pinosCarro.t); pinosCarro.t = setTimeout(() => palco.classList.remove('c3d-pinos-lb'), 7000);
}
/* pinos sobre o carro desativados a pedido: o carro fica limpo e o toque continua funcionando; os rótulos ficam só nos 3D das peças */
$('c3d-ar').onclick = abrirAR;
$('c3d-rotulos').onclick = () => { rotLigados = !rotLigados; guardar('c3d_rot', rotLigados ? '1' : '0'); if (motor && motor.rotulos) motor.rotulos(rotLigados); atualizarBotoes(); };
$('c3d-qual').onclick = () => { qualAlta = !qualAlta; guardar('c3d_qual', qualAlta ? '1' : '0'); if (motor && motor.qualidade) motor.qualidade(qualAlta); atualizarBotoes(); avisar(qualAlta ? 'Qualidade realista ligada' : 'Qualidade leve (mais rápida)'); };
$('c3d-360').onclick = () => { ver360 = !ver360; if (motorTipo) mostrarMotor(motorTipo, true); };
if ($('c3d-explodir')) $('c3d-explodir').onclick = () => setExplodir(!(motor && motor.estaExpandido()));
$('c3d-gira').onclick = () => { const on = mv.hasAttribute('auto-rotate'); if (on) mv.removeAttribute('auto-rotate'); else { if (explo.ativa) desfazerExplosao(); mv.setAttribute('auto-rotate', ''); } $('c3d-gira').setAttribute('aria-pressed', !on); };
$('c3d-reset').onclick = () => { mv.cameraOrbit = vista(32, 74, 105); mv.querySelector('.c3d-pin').hidden = true; };

for (let a = 2026; a >= 2000; a--) { const o = el('option', null, String(a)); o.value = String(a); $('c3d-ano').appendChild(o); }
setAnoSel();
$('c3d-ano').onchange = () => { ano = $('c3d-ano').value === 'todos' ? '' : $('c3d-ano').value; guardar('c3d_ano2', ano || null); mostrarGaragem(); sincronizarUrl(zonaAtual); track('c3d_ano2', { ano: ano || '' }); if (zonaAtual) mostrarPecas(zonaAtual); };
$('c3d-garagem-esq').onclick = () => { guardar('c3d_carro', null); guardar('c3d_ano2', null); ano = ''; setAnoSel(); $('c3d-garagem').hidden = true; };
$('c3d-copiar').onclick = async () => {
  const b = $('c3d-copiar'); let ok = false;
  try { await navigator.clipboard.writeText(location.href); ok = true; } catch (e) { try { const t = document.createElement('textarea'); t.value = location.href; document.body.appendChild(t); t.select(); ok = document.execCommand('copy'); t.remove(); } catch (e2) {} }
  b.textContent = ok ? 'Link copiado \u2713' : 'Copie da barra do navegador'; setTimeout(() => { b.textContent = 'Copiar link'; }, 2200); track('c3d_compartilhar', { canal: 'copiar' });
};
$('c3d-zap').addEventListener('click', () => track('c3d_compartilhar', { canal: 'whatsapp' }));
montarMarcas();
iniciarGaveta();
const prm = new URLSearchParams(location.search);
const pAno = prm.get('ano'); if (false && pAno && /^\d{4}$/.test(pAno)) { ano = pAno; setAnoSel(); }
const inicial = carros.find((c) => c.id === prm.get('carro')) || carros.find((c) => c.id === ler('c3d_carro')) || carros[0];
abrir(inicial);
const pParte = prm.get('parte'); if (pParte && ZONAS[pParte]) escolher(pParte, true);
/* Gancho para paginas que embutem o visualizador (ex.: landing Encontre pecas): window.dispatchEvent(new CustomEvent('c3d:abrir', { detail: { carro, ano, parte } })) */
window.__c3dAbrir = (d) => {
  d = d || {};
  let c = d.carro ? carros.find((x) => x.id === d.carro) : null;
  if (!c && d.veiculo) c = registrarMeu(d.veiculo);
  if (false && d.ano && /^\d{4}$/.test(String(d.ano))) { ano = String(d.ano); setAnoSel(); }
  if (c && (!atual || atual.id !== c.id)) abrir(c);
  if (c && (d.anoV || d.motorV)) {
    const pt = {}; const av = +d.anoV; if (av && (!c.anos || (av >= c.anos[0] && av <= c.anos[1]))) pt.ano = av;
    if (d.motorV) { const ms = String(c.motor || '').split(/\s*[\/,;]\s*/).filter(Boolean), alvo = normMotor(d.motorV), mm = ms.find((m) => normMotor(m) === alvo) || ms.find((m) => normMotor(m).indexOf(alvo) === 0); if (mm) pt.motor = mm; }
    if (pt.ano || pt.motor) { salvarGaragem(pt); desenharGaragem(); refrescarPainel(); }
  }
  if (d.parte && ZONAS[d.parte]) setTimeout(() => escolher(d.parte, true), c ? 350 : 0);
};
/* veículo vindo da Tabela FIPE: reaproveita um da lista com o mesmo nome ou cria um novo com carroceria ilustrativa */
function registrarMeu(v) {
  const m = limparMeu(v); if (!m) return null;
  const alvo = normaliza(m.brand + m.model);
  let c = carros.find((x) => x.id === m.id) || carros.find((x) => normaliza(x.brand + x.model) === alvo);
  if (c) return c;
  c = vestirGenerico(m); carros.push(c);
  if (marcas.indexOf(c.brand) < 0) { marcas.push(c.brand); montarMarcas(); }
  { const o = document.createElement('option'); o.value = c.brand + ' ' + c.model; $('c3d-bc-lista').appendChild(o); }
  const salvos = lerMeus().filter((x) => x.id !== c.id); salvos.unshift({ id: c.id, brand: c.brand, model: c.model, category: c.category, anos: c.anos, motor: c.motor });
  guardar('apc_meus_veiculos', JSON.stringify(salvos.slice(0, 8)));
  track('c3d_fipe_veiculo', { marca: c.brand, modelo: c.model });
  return c;
}
window.__c3dVeiculos = () => carros.map((c) => ({ id: c.id, brand: c.brand, model: c.model, category: c.category, anos: c.anos || null, motor: c.motor || '', generico: !!c.generico, meu: !!c.meu }));
window.addEventListener('c3d:abrir', (ev) => window.__c3dAbrir(ev.detail));
window.dispatchEvent(new Event('c3d:pronto'));

