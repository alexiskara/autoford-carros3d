/* Landing "Encontre peças" — blocos extras (rodada M1, 18/11/2026):
 *  1. Tabela FIPE: qualquer veículo do Brasil (marca, modelo, versão e ano) aberto no visualizador
 *  2. Peças por veículo: produtos do catálogo da loja, por marca e modelo
 *  3. Plano de manutenção por quilometragem
 *  4. Luzes do painel: o que cada uma quer dizer e as peças ligadas a ela
 *  5. Tipos de peça (original, OEM, paralela, remanufaturada) e glossário
 * Recebe o contexto da landing (encontre-pecas.js) em window.__ep. */
const EP = window.__ep;
if (!EP) throw new Error('contexto da landing ausente');
const { $, $$, carros, CAT, A, reduz, track, norm, abrirNoViewer } = EP;
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const ler = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const garagem = () => { try { return JSON.parse(ler('apc_garagem_v1') || '{}') || {}; } catch (e) { return {}; } };
const entrar = (nos) => { if (A && !reduz && nos.length) { try { A.animate(nos, { opacity: [0, 1], translateY: [16, 0], delay: A.stagger(35), duration: 520, ease: 'outExpo' }); } catch (e) {} } };
const NOME_TIPO = { hatch: 'Hatch', sedan: 'Sedã', suv: 'SUV', pickup: 'Picape', wagon: 'Perua', coupe: 'Cupê', sports: 'Esportivo', van: 'Van' };

/* silhuetas por tipo de carroceria (vista lateral, frente à direita) */
const SILHUETA = {
  hatch: 'M18 70Q18 54 42 50L68 31Q74 27 88 27H148Q164 27 174 40L184 50Q212 54 218 62L220 70Z',
  sedan: 'M12 70Q12 55 38 51L64 33Q70 29 84 29H138Q150 29 160 38L174 50L208 54Q224 56 226 66V70Z',
  suv: 'M16 71Q16 47 38 45L56 25Q60 21 74 21H168Q180 21 187 31L196 45Q218 49 221 60L222 71Z',
  pickup: 'M10 71V47H96L104 26Q107 21 119 21H156Q167 21 173 31L183 46Q215 50 220 60L222 71Z',
  van: 'M14 71V31Q14 21 28 21H168Q183 21 193 34L205 50Q220 54 222 62L223 71Z',
  coupe: 'M12 70Q12 59 38 55L78 37Q89 31 108 31H138Q158 33 176 48L210 54Q226 58 227 66V70Z'
};
SILHUETA.wagon = SILHUETA.suv; SILHUETA.sports = SILHUETA.coupe;
function silhueta(tipo) {
  const d = SILHUETA[tipo] || SILHUETA.hatch;
  return '<svg class="ex-sil" viewBox="0 0 240 96" aria-hidden="true"><path class="c" d="' + d + '"/><path class="ch" d="M6 84H234"/><circle class="r" cx="64" cy="71" r="14"/><circle class="r" cx="178" cy="71" r="14"/><circle class="a" cx="64" cy="71" r="5.5"/><circle class="a" cx="178" cy="71" r="5.5"/></svg>';
}

/* ====================================================================== 1. TABELA FIPE */
{
  const box = $('#ep-fipe');
  if (box) {
    const API = 'https://parallelum.com.br/fipe/api/v1/carros', API2 = 'https://brasilapi.com.br/api/fipe';
    const cache = (k, v) => { try { if (v === undefined) { const s = sessionStorage.getItem('ep_fipe_' + k); return s ? JSON.parse(s) : null; } sessionStorage.setItem('ep_fipe_' + k, JSON.stringify(v)); } catch (e) {} return v === undefined ? null : v; };
    const pega = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); };
    async function marcas() {
      const c = cache('marcas'); if (c) return c;
      let l; try { l = (await pega(API + '/marcas')).map((m) => ({ c: String(m.codigo), n: m.nome })); }
      catch (e) { l = (await pega(API2 + '/marcas/v1/carros')).map((m) => ({ c: String(m.valor), n: m.nome })); }
      return cache('marcas', l);
    }
    async function modelos(cod) {
      const c = cache('mod_' + cod); if (c) return c;
      let l; try { l = ((await pega(API + '/marcas/' + cod + '/modelos')).modelos || []).map((m) => ({ c: String(m.codigo), n: m.nome })); }
      catch (e) { l = (await pega(API2 + '/veiculos/v1/carros/' + cod)).map((m) => ({ c: String(m.valor), n: m.modelo })); }
      return cache('mod_' + cod, l);
    }
    async function anos(marca, modelo) {
      const k = 'ano_' + marca + '_' + modelo, c = cache(k); if (c) return c;
      const l = (await pega(API + '/marcas/' + marca + '/modelos/' + modelo + '/anos')).map((a) => { const y = parseInt(a.nome, 10); return { y: y > 2100 || !y ? new Date().getFullYear() : y, n: /zero/i.test(a.nome) || y > 2100 ? '0 km' : a.nome }; });
      return cache(k, l);
    }
    /* nomes de marca como o cliente fala */
    const APELIDO = { 'gm - chevrolet': 'Chevrolet', 'vw - volkswagen': 'Volkswagen', 'kia motors': 'Kia', 'mini': 'Mini', 'caoa chery/chery': 'Caoa Chery', 'caoa chery': 'Caoa Chery', 'citroën': 'Citroën', 'land rover': 'Land Rover', 'mercedes-benz': 'Mercedes-Benz' };
    const nomeMarca = (n) => APELIDO[String(n).toLowerCase()] || n;
    const POPULARES = ['chevrolet', 'fiat', 'volkswagen', 'hyundai', 'toyota', 'honda', 'jeep', 'renault', 'nissan', 'ford', 'byd', 'gwm', 'caoa chery', 'peugeot', 'citroën', 'mitsubishi', 'ram', 'bmw', 'mercedes-benz', 'audi', 'kia', 'volvo', 'dodge', 'land rover'];
    /* modelo-base a partir do nome de versão da FIPE ("Argo Drive 1.0 6V Flex" -> "Argo") */
    const DUPLO = /^(grand (cherokee|siena|vitara|caravan|livina|santa|tour|c4)|santa f[eé]|range rover|land cruiser|dolphin( mini| plus)?|yaris cross|corolla cross|eclipse cross|onix plus|c4 cactus|c3 aircross|c5 aircross|new beetle|town & country|town e country|pt cruiser|song (plus|pro)|yuan (plus|pro)|king|pajero (sport|full|tr4|dakar|io)|discovery sport|haval h\d+|tiggo \d+( pro| sport)?|hb20[sx]?|série \d|serie \d|classe [a-z]|ram \d+|f-\d+|s10|d20|l200( triton)?|cr-v|hr-v|wr-v|zr-v|t-cross|up!|ka\+?|e-[a-z0-9]+|\d+[a-z]*)/i;
    function baseModelo(n) {
      const t = String(n).replace(/\s+/g, ' ').trim(), m = t.match(DUPLO);
      if (m) return m[0];
      return t.split(' ')[0];
    }
    const TIPOS = [
      ['pickup', /^(strada|toro|saveiro|hilux|s10|ranger|amarok|frontier|l200|montana|oroch|maverick|rampage|f-?\d+|titano|courier|d20|silverado|gladiator|triton|dakota|poer|shark|ram|1500|2500|3500|tundra|ridgeline|pampa)\b|pick-?up|\bcd\b|\bcs\b|cab\.|cabine/i],
      ['van', /^(spin|doblo|kangoo|master|ducato|sprinter|kombi|caravan|carnival|zafira|expert|jumpy|scudo|partner|berlingo|vito|transit|boxer|jumper|daily|town)\b|furg[aã]o|minivan/i],
      ['suv', /^(compass|renegade|commander|creta|tracker|t-cross|nivus|taos|tiguan|kicks|hr-v|wr-v|zr-v|cr-v|corolla cross|yaris cross|sw4|rav4|duster|captur|kardian|pulse|fastback|ecosport|territory|bronco|edge|tucson|ix35|santa|sportage|sorento|seltos|stonic|outlander|asx|eclipse cross|pajero|tiggo|haval|song|yuan|tan|2008|3008|5008|c4 cactus|c3 aircross|c5 aircross|basalt|evoque|discovery|defender|range|freelander|cayenne|macan|x[1-7]|q[2-8]|gla|glb|glc|gle|gls|glk|ml|xc\d+|wrangler|cherokee|grand cherokee|trailblazer|equinox|blazer|captiva|journey|freemont|durango|forester|vitara|grand vitara|jimny|tiguan|touareg|explorer|pathfinder|murano|x-trail|troller|t4|h6|h9|tank|kodiaq|karoq|koleos|stelvio|e-tron|ex30|ex90|ix|ux|nx|rx|fx35)\b/i],
      ['coupe', /^(mustang|camaro|911|cayman|boxster|718|challenger|charger|tt|z3|z4|corvette|370z|350z|gt-r|supra|brz|86|f-type|slk|slc|sl|amg gt|r8|viper)\b|coup[eé]|conv\.|cabrio|roadster/i],
      ['sedan', /^(corolla|civic|city|virtus|voyage|jetta|passat|cronos|siena|grand siena|logan|versa|sentra|onix plus|prisma|cobalt|cruze|hb20s|elantra|azera|sonata|cerato|fusion|a4|a5|a6|a7|a8|320|328|330|335|520|528|530|535|c180|c200|c250|c300|e250|e350|classe c|classe e|fluence|linea|king|seal|accord|camry|altima|lancer|impreza|legacy|s60|s80|s90|xf|xe|xj|300c|malibu|vectra|omega|santana|arrizo|optima|cadenza|maxima|symbol|bora|polo sedan|ka sedan|etios sedan|yaris sedan)\b|\bsed(an|ã|\.)/i],
      ['wagon', /\b(sw|weekend|variant|touring|avant|station|perua|parati|palio weekend|spacefox)\b/i]
    ];
    const tipoDe = (base, versao) => { const t = base + ' ' + (versao || ''); if (/hatch(back)?/i.test(versao || '')) return 'hatch'; if (/(sed[aã]|sedan)/i.test(versao || '')) return 'sedan'; for (const [k, re] of TIPOS) if (re.test(base) || (k !== 'suv' && k !== 'coupe' && re.test(t))) return k; return 'hatch'; };
    const motorDe = (v) => { const m = String(v).match(/\b\d\.\d\b/); if (!m) return ''; return m[0] + (/\b(v6|v8|v10|v12)\b/i.test(v) ? ' ' + v.match(/\b(v6|v8|v10|v12)\b/i)[0].toUpperCase() : '') + (/\b(tb|turbo|tsi|tfsi|thp|t200|t270|tgdi|ecoboost|biturbo)\b/i.test(v) ? ' Turbo' : '') + (/diesel|\btdi\b|crdi|\bdies\b|\btd\b/i.test(v) ? ' Diesel' : ''); };

    box.innerHTML = '<div class="ex-fipe-form"><ol class="ex-fipe-passos">' +
      '<li><label for="fp-marca"><i>1</i>Marca</label><select id="fp-marca" disabled><option value="">Carregando marcas…</option></select></li>' +
      '<li><label for="fp-modelo"><i>2</i>Modelo</label><select id="fp-modelo" disabled><option value="">Escolha a marca</option></select></li>' +
      '<li><label for="fp-versao"><i>3</i>Versão e motor</label><select id="fp-versao" disabled><option value="">Escolha o modelo</option></select></li>' +
      '<li><label for="fp-ano"><i>4</i>Ano</label><select id="fp-ano" disabled><option value="">Escolha a versão</option></select></li></ol>' +
      '<div class="ex-fipe-tipo" id="fp-tipos" role="group" aria-label="Tipo de carroceria"></div>' +
      '<p class="ex-fipe-msg" id="fp-msg" aria-live="polite"></p></div>' +
      '<aside class="ex-fipe-res" id="fp-res"><div class="ex-fipe-vis" id="fp-vis"></div><small id="fp-rot">Meu veículo</small><strong id="fp-nome">Escolha a marca para começar</strong><p id="fp-det">Mais de 100 marcas e todos os modelos vendidos no Brasil, com versão, motor e ano.</p>' +
      '<button type="button" class="ep-btn" id="fp-abrir" disabled>Abrir no 3D <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>' +
      '<div class="ex-fipe-rec" id="fp-rec"></div></aside>';
    const sMarca = $('#fp-marca'), sModelo = $('#fp-modelo'), sVersao = $('#fp-versao'), sAno = $('#fp-ano'), msg = $('#fp-msg'), bt = $('#fp-abrir');
    const st = { marca: '', marcaCod: '', base: '', versao: '', versaoCod: '', tipo: 'hatch', tipoManual: false, anos: null, ano: '', lista: [] };
    const opcoes = (sel, primeira, itens) => { sel.textContent = ''; sel.appendChild(new Option(primeira, '')); itens.forEach((i) => sel.appendChild(i)); sel.disabled = !itens.length; };
    const tipos = $('#fp-tipos');
    tipos.innerHTML = '<span>Carroceria</span>' + ['hatch', 'sedan', 'suv', 'pickup', 'van', 'coupe'].map((t) => '<button type="button" data-t="' + t + '" aria-pressed="false">' + NOME_TIPO[t] + '</button>').join('');
    function existente() { /* veículo que já está na lista da loja (3D próprio ou catálogo) */
      if (!st.marca || !st.base) return null;
      const b = norm(st.marca), m = norm(st.base);
      return carros.find((c) => { const cb = norm(c.brand), cm = norm(c.model.split(' / ')[0]); return (cb === b && cm === m) || cb + cm === b + m || cm === b + m || (b === 'ram' && cm === 'ram' + m); }) || null;
    }
    function pintar() {
      $$('button', tipos).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.t === st.tipo)));
      const ex = existente(), tipo = ex ? ex.category || st.tipo : st.tipo;
      $('#fp-vis').innerHTML = silhueta(tipo);
      const nome = st.marca ? st.marca + (st.base ? ' ' + st.base : '') : 'Escolha a marca para começar';
      $('#fp-nome').textContent = nome;
      const det = [];
      if (st.versao) det.push(st.versao);
      if (st.ano) det.push('Ano ' + st.ano);
      if (st.base) det.push(ex ? (ex.generico === false || ex.file ? 'Tem modelo 3D próprio' : 'Já está no catálogo da loja') : 'Carroceria ilustrativa: ' + NOME_TIPO[tipo].toLowerCase());
      $('#fp-det').textContent = det.length ? det.join(' · ') : 'Mais de 100 marcas e todos os modelos vendidos no Brasil, com versão, motor e ano.';
      tipos.classList.toggle('off', !!ex || !st.base);
      bt.disabled = !st.base;
    }
    tipos.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) return; st.tipo = b.dataset.t; st.tipoManual = true; pintar(); });
    const erro = (t) => { msg.textContent = t; msg.classList.add('erro'); };
    const limpaMsg = () => { msg.textContent = ''; msg.classList.remove('erro'); };

    let iniciou = false;
    async function iniciar() {
      if (iniciou) return; iniciou = true;
      try {
        const l = (await marcas()).map((m) => ({ c: m.c, n: nomeMarca(m.n) })).sort((a, b) => a.n.localeCompare(b.n, 'pt-BR'));
        st.lista = l; sMarca.textContent = ''; sMarca.appendChild(new Option('Escolha a marca', ''));
        const g1 = document.createElement('optgroup'); g1.label = 'Mais buscadas'; const g2 = document.createElement('optgroup'); g2.label = 'Todas as marcas';
        POPULARES.forEach((p) => { const m = l.find((x) => x.n.toLowerCase() === p); if (m) g1.appendChild(new Option(m.n, m.c)); });
        l.forEach((m) => g2.appendChild(new Option(m.n, m.c)));
        sMarca.appendChild(g1); sMarca.appendChild(g2); sMarca.disabled = false;
        if (pendente) { const p = pendente; pendente = null; preencher(p); }
      } catch (e) { iniciou = false; sMarca.textContent = ''; sMarca.appendChild(new Option('Não foi possível carregar', '')); erro('A Tabela FIPE não respondeu agora. Tente de novo em instantes ou procure o carro pelo nome no visualizador.'); }
    }
    let grupos = new Map();
    sMarca.addEventListener('change', async () => {
      limpaMsg(); st.marcaCod = sMarca.value; st.marca = sMarca.value ? sMarca.selectedOptions[0].textContent : ''; st.base = ''; st.versao = ''; st.versaoCod = ''; st.ano = ''; st.anos = null; st.tipoManual = false;
      opcoes(sModelo, sMarca.value ? 'Carregando…' : 'Escolha a marca', []); opcoes(sVersao, 'Escolha o modelo', []); opcoes(sAno, 'Escolha a versão', []); pintar();
      if (!sMarca.value) return;
      try {
        const l = await modelos(st.marcaCod); if (sMarca.value !== st.marcaCod) return;
        grupos = new Map(); l.forEach((m) => { const b = baseModelo(m.n), k = norm(b); if (!grupos.has(k)) grupos.set(k, { nome: b, itens: [] }); grupos.get(k).itens.push(m); });
        const ord = [...grupos.entries()].sort((a, b) => a[1].nome.localeCompare(b[1].nome, 'pt-BR', { numeric: true }));
        opcoes(sModelo, 'Escolha o modelo (' + ord.length + ')', ord.map(([k, g]) => new Option(g.nome, k)));
        track('ep_fipe_marca', { marca: st.marca });
        if (pendenteModelo) { const alvo = pendenteModelo; pendenteModelo = null; const k = [...grupos.keys()].find((x) => alvo.indexOf(x) >= 0 && x.length > 1); if (k) { sModelo.value = k; sModelo.dispatchEvent(new Event('change')); } }
      } catch (e) { opcoes(sModelo, 'Não foi possível carregar', []); erro('Não consegui carregar os modelos desta marca. Tente outra vez.'); }
    });
    sModelo.addEventListener('change', () => {
      limpaMsg(); const g = grupos.get(sModelo.value); st.base = g ? g.nome : ''; st.versao = ''; st.versaoCod = ''; st.ano = ''; st.anos = null;
      opcoes(sAno, 'Escolha a versão', []);
      if (!g) { opcoes(sVersao, 'Escolha o modelo', []); pintar(); return; }
      if (!st.tipoManual) st.tipo = tipoDe(g.nome, '');
      opcoes(sVersao, 'Qualquer versão (' + g.itens.length + ')', g.itens.map((m) => new Option(m.n, m.c)));
      pintar();
    });
    sVersao.addEventListener('change', async () => {
      limpaMsg(); st.versaoCod = sVersao.value; st.versao = sVersao.value ? sVersao.selectedOptions[0].textContent : ''; st.ano = ''; st.anos = null;
      if (st.versao && !st.tipoManual) st.tipo = tipoDe(st.base, st.versao);
      opcoes(sAno, sVersao.value ? 'Carregando…' : 'Escolha a versão', []); pintar();
      if (!sVersao.value) return;
      const cod = st.versaoCod;
      try {
        const l = await anos(st.marcaCod, cod); if (sVersao.value !== cod) return;
        const ys = [...new Set(l.map((a) => a.y))].sort((a, b) => b - a);
        st.anos = ys.length ? [ys[ys.length - 1], ys[0]] : null;
        opcoes(sAno, 'Escolha o ano', l.map((a) => new Option(a.n, String(a.y))));
      } catch (e) { /* sem a lista de anos: oferece os últimos 30 */
        const y0 = new Date().getFullYear(), itens = []; for (let y = y0; y > y0 - 30; y--) itens.push(new Option(String(y), String(y)));
        opcoes(sAno, 'Escolha o ano', itens);
      }
    });
    sAno.addEventListener('change', () => { st.ano = sAno.value; pintar(); });

    function abrir() {
      if (!st.base) return;
      const ex = existente(), motor = motorDe(st.versao), ano = st.ano ? +st.ano : null;
      track('ep_fipe_abrir', { marca: st.marca, modelo: st.base, versao: st.versao, ano: ano || '', existente: ex ? ex.id : '' });
      if (ex) { abrirNoViewer({ carro: ex.id, anoV: ano, motorV: motor }); return; }
      abrirNoViewer({ veiculo: { brand: st.marca, model: st.base, category: st.tipo, anos: st.anos || (ano ? [ano, ano] : null), motor: motor }, anoV: ano, motorV: motor });
      setTimeout(recentes, 1500);
    }
    bt.addEventListener('click', abrir);

    /* veículos FIPE já usados neste navegador */
    function recentes() {
      const rec = $('#fp-rec'); let l = []; try { l = JSON.parse(ler('apc_meus_veiculos') || '[]') || []; } catch (e) {}
      rec.textContent = ''; if (!Array.isArray(l) || !l.length) return;
      rec.appendChild(el('small', null, 'Abertos por você'));
      l.slice(0, 4).forEach((v) => { if (!v || !v.brand || !v.model) return; const b = el('button', null, v.brand + ' ' + v.model); b.type = 'button'; b.onclick = () => abrirNoViewer({ veiculo: v }); rec.appendChild(b); });
    }
    recentes();

    /* texto vindo da busca ("gol 2015"): tenta achar a marca pelo nome do modelo mais conhecido */
    const DICA_MARCA = { gol: 'volkswagen', polo: 'volkswagen', virtus: 'volkswagen', nivus: 'volkswagen', fox: 'volkswagen', voyage: 'volkswagen', saveiro: 'volkswagen', amarok: 'volkswagen', jetta: 'volkswagen', golf: 'volkswagen', up: 'volkswagen', uno: 'fiat', palio: 'fiat', mobi: 'fiat', argo: 'fiat', cronos: 'fiat', siena: 'fiat', strada: 'fiat', toro: 'fiat', pulse: 'fiat', fastback: 'fiat', punto: 'fiat', onix: 'chevrolet', prisma: 'chevrolet', celta: 'chevrolet', corsa: 'chevrolet', cruze: 'chevrolet', spin: 'chevrolet', cobalt: 'chevrolet', s10: 'chevrolet', tracker: 'chevrolet', montana: 'chevrolet', hb20: 'hyundai', creta: 'hyundai', tucson: 'hyundai', ix35: 'hyundai', i30: 'hyundai', corolla: 'toyota', etios: 'toyota', yaris: 'toyota', hilux: 'toyota', sw4: 'toyota', civic: 'honda', fit: 'honda', city: 'honda', 'hr-v': 'honda', hrv: 'honda', 'wr-v': 'honda', kwid: 'renault', sandero: 'renault', logan: 'renault', duster: 'renault', captur: 'renault', oroch: 'renault', clio: 'renault', kicks: 'nissan', versa: 'nissan', march: 'nissan', sentra: 'nissan', frontier: 'nissan', ka: 'ford', fiesta: 'ford', focus: 'ford', ecosport: 'ford', ranger: 'ford', fusion: 'ford', compass: 'jeep', renegade: 'jeep', commander: 'jeep', '208': 'peugeot', '2008': 'peugeot', '206': 'peugeot', '207': 'peugeot', c3: 'citroën', c4: 'citroën', l200: 'mitsubishi', pajero: 'mitsubishi', asx: 'mitsubishi', lancer: 'mitsubishi', tiggo: 'caoa chery', dolphin: 'byd', song: 'byd', haval: 'gwm' };
    let pendente = null, pendenteModelo = null;
    function preencher(txt) {
      if (!st.lista.length) { pendente = txt; iniciar(); return; }
      const t = String(txt || '').toLowerCase(), limpo = norm(t.replace(/\b(19|20)\d{2}\b/, ''));
      let m = st.lista.find((x) => t.indexOf(x.n.toLowerCase()) >= 0);
      if (!m) { const p = t.split(/\s+/).find((w) => DICA_MARCA[w]); if (p) m = st.lista.find((x) => x.n.toLowerCase() === DICA_MARCA[p]); }
      if (!m) { msg.textContent = 'Escolha a marca de “' + txt + '” para continuar.'; return; }
      pendenteModelo = limpo.replace(norm(m.n), '') || limpo;
      sMarca.value = m.c; sMarca.dispatchEvent(new Event('change'));
    }
    window.addEventListener('ep:fipe', (ev) => { const s = $('#fipe'); if (s) s.scrollIntoView({ behavior: reduz ? 'auto' : 'smooth', block: 'start' }); preencher((ev.detail && ev.detail.texto) || ''); });
    EP.fipe = preencher;

    pintar();
    if ('IntersectionObserver' in window) new IntersectionObserver((es, io) => { if (es[0].isIntersecting) { io.disconnect(); iniciar(); } }, { rootMargin: '500px 0px' }).observe(box); else iniciar();
  }
}

/* ====================================================================== 2. PEÇAS POR VEÍCULO (catálogo) */
{
  const sec = $('#catalogo'), box = $('#ep-cat');
  const prods = (CAT && CAT.produtos) || [];
  if (sec && box && prods.length) {
    sec.hidden = false;
    const SIS = [
      ['motor', 'Motor', /^(motor|motor-v6|junta|cabecote|correia|distribuicao|vela|filtro-oleo|bloco|carter|pistao|virabrequim|comando|valvulas|coletor|turbo|bomba-comb|corpo-borboleta)/, 'M5 9h3l2-3h5l2 3h2v3h2v5h-3v2H9l-2-2H5z'],
      ['arrefecimento', 'Arrefecimento', /^(arrefecimento|radiador)/, 'M6 4h12v16H6zM9 4v16M12 4v16M15 4v16M4 8h2M4 16h2M18 8h2M18 16h2'],
      ['suspensao', 'Suspensão', /^(suspensao|lift)/, 'M12 3v3M8 7h8M8 7l8 3-8 3 8 3-8 3M12 19v2'],
      ['freios', 'Freios', /^freios/, 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM12 9a3 3 0 1 0 0 6a3 3 0 0 0 0-6zM18 6l2-2'],
      ['direcao', 'Direção', /^direcao/, 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM12 10a2 2 0 1 0 0 4a2 2 0 0 0 0-4zM3.5 10h6.7M13.8 10h6.7M12 14v7'],
      ['cambio', 'Transmissão', /^(cambio|embreagem)/, 'M6 5v14M12 5v14M18 5v7H6M6 5a1.5 1.5 0 1 0 0-.01M12 5a1.5 1.5 0 1 0 0-.01M18 5a1.5 1.5 0 1 0 0-.01'],
      ['alternador', 'Elétrica', /^(alternador|bateria|partida)/, 'M13 2L5 13h6l-1 9l9-12h-6z'],
      ['farol', 'Carroceria', /^(farol|lanterna|retrovisor|rodas|portas|portamalas|limpador|parachoque|capo|teto|parabrisa)/, 'M3 15l2-6q1-3 4-3h6q3 0 4 3l2 6v3H3zM6 15h2M16 15h2M5 11h14'],
      ['escapamento', 'Escapamento', /^escapamento/, 'M3 10h9v4H3zM12 11h5l4-2v6l-4-2h-5']
    ];
    const sisDe = (p) => { const ult = p.pecas[p.pecas.length - 1] || ''; return SIS.find((s) => s[2].test(ult)) || SIS.find((s) => p.pecas.some((k) => s[2].test(k))) || SIS[0]; };
    const zonaDe = (p) => { const s = sisDe(p); return s[0]; };
    const veic = new Map(((CAT && CAT.veiculos) || []).map((v) => [v.id, v]));
    const cont = {}; prods.forEach((p) => (p.veiculos || []).forEach((v) => { cont[v] = (cont[v] || 0) + 1; }));
    const lista = carros.filter((c) => cont[c.id]);
    const marcas = [...new Set(lista.map((c) => c.brand))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    const og = CAT.origem;
    const nota = $('#ep-cat-nota');
    if (nota && og && og.nome) { nota.textContent = 'Demonstração com ' + prods.length.toLocaleString('pt-BR') + ' produtos de ' + lista.length + ' veículos do catálogo da '; const a = el('a', null, og.nome); if (/^https:\/\//.test(og.url || '')) { a.href = og.url; a.target = '_blank'; a.rel = 'noopener'; } nota.appendChild(a); nota.appendChild(document.createTextNode('. O botão “Ver na loja” abre o produto lá, com preço e estoque do dia.')); }
    box.innerHTML = '<div class="ex-cat-marcas" id="ct-marcas" role="group" aria-label="Marcas"></div><div class="ex-cat-modelos" id="ct-modelos" role="group" aria-label="Modelos"></div><div class="ex-cat-topo"><strong id="ct-tit"></strong><div class="ex-cat-sis" id="ct-sis" role="group" aria-label="Sistema"></div></div><div class="ex-cat-grade" id="ct-grade" aria-live="polite"></div><p class="ex-cat-pe"><a class="ep-btn sec" id="ct-3d" href="#visualizador">Ver este veículo no 3D</a></p>';
    const st = { marca: '', id: '', sis: '' };
    const g0 = garagem(); const ini = lista.find((c) => c.id === g0.v) || lista.find((c) => c.id === 'jeep-wrangler') || lista[0];
    st.marca = ini.brand; st.id = ini.id;
    const bMarcas = $('#ct-marcas'), bModelos = $('#ct-modelos'), grade = $('#ct-grade');
    bMarcas.innerHTML = marcas.map((m) => '<button type="button" data-m="' + m.replace(/"/g, '') + '">' + m + '</button>').join('');
    const fx = (v) => { const a = v && v.anos; return a && a.length ? a[0] + (a[1] && a[1] !== a[0] ? '–' + a[1] : '') : ''; };
    function desenhar(animar) {
      $$('button', bMarcas).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === st.marca)));
      const ms = lista.filter((c) => c.brand === st.marca);
      if (!ms.some((c) => c.id === st.id)) st.id = ms[0].id;
      bModelos.textContent = ''; ms.forEach((c) => { const b = el('button'); b.type = 'button'; b.dataset.id = c.id; b.setAttribute('aria-pressed', String(c.id === st.id)); b.appendChild(el('b', null, c.model)); b.appendChild(el('small', null, cont[c.id] + (cont[c.id] > 1 ? ' peças' : ' peça'))); bModelos.appendChild(b); });
      const c = lista.find((x) => x.id === st.id), v = veic.get(st.id) || {};
      const meus = prods.filter((p) => (p.veiculos || []).indexOf(st.id) >= 0);
      const usados = SIS.filter((s) => meus.some((p) => sisDe(p) === s));
      if (st.sis && !usados.some((s) => s[0] === st.sis)) st.sis = '';
      $('#ct-tit').textContent = c.brand + ' ' + c.model + (fx(v) ? ' · ' + fx(v) : '') + (v.motor ? ' · ' + v.motor : '');
      const bs = $('#ct-sis'); bs.textContent = '';
      [['', 'Tudo']].concat(usados.map((s) => [s[0], s[1]])).forEach(([k, n]) => { const b = el('button', null, n); b.type = 'button'; b.dataset.s = k; b.setAttribute('aria-pressed', String(k === st.sis)); bs.appendChild(b); });
      grade.textContent = '';
      meus.filter((p) => !st.sis || sisDe(p)[0] === st.sis).slice(0, 12).forEach((p) => {
        const s = sisDe(p), art = el('article', 'ex-prod');
        art.innerHTML = '<div class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="' + s[3] + '"/></svg></div>';
        const tx = el('div', 'tx'); tx.appendChild(el('small', null, s[1] + (p.anos ? ' · ' + p.anos[0] + (p.anos[1] !== p.anos[0] ? '–' + p.anos[1] : '') : ''))); tx.appendChild(el('b', null, p.nome));
        const pr = el('div', 'pr'); if (p.preco) pr.appendChild(el('strong', null, 'R$ ' + p.preco)); if (p.pix) pr.appendChild(el('span', null, 'R$ ' + p.pix + ' no Pix')); tx.appendChild(pr); art.appendChild(tx);
        const ac = el('div', 'ac');
        const a1 = el('a', 'ex-b1', 'Ver na loja ↗'); if (/^https?:\/\//.test(p.url) || p.url.charAt(0) === '/') { a1.href = p.url; if (/^https?:/.test(p.url)) { a1.target = '_blank'; a1.rel = 'noopener'; } } a1.addEventListener('click', () => track('ep_cat_produto', { produto: p.nome, veiculo: st.id }));
        const a2 = el('a', 'ex-b2', 'Ver no 3D'); a2.href = '#visualizador'; a2.dataset.carro = st.id; a2.dataset.parte = zonaDe(p);
        ac.appendChild(a1); ac.appendChild(a2); art.appendChild(ac); grade.appendChild(art);
      });
      const b3 = $('#ct-3d'); b3.dataset.carro = st.id; b3.textContent = 'Abrir o ' + c.model + ' no visualizador 3D';
      if (animar) entrar($$('.ex-prod', grade));
    }
    bMarcas.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) return; st.marca = b.dataset.m; st.id = ''; st.sis = ''; desenhar(true); track('ep_cat_marca', { marca: st.marca }); });
    bModelos.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) return; st.id = b.dataset.id; st.sis = ''; desenhar(true); track('ep_cat_modelo', { veiculo: st.id }); });
    $('#ct-sis').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) return; st.sis = b.dataset.s; desenhar(true); });
    desenhar(false);
    const ativo = bMarcas.querySelector('[aria-pressed="true"]'); if (ativo) bMarcas.scrollLeft = Math.max(0, ativo.offsetLeft - 40);
  }
}

/* ====================================================================== 3. PLANO DE MANUTENÇÃO POR KM */
{
  const box = $('#ep-rev');
  if (box) {
    /* [nome, intervalo normal (km), intervalo severo (km), parte no 3D, observação] — valores típicos; o manual do veículo prevalece */
    const ITENS = [
      ['Óleo do motor e filtro de óleo', 10000, 5000, 'filtro-oleo', 'Ou a cada 12 meses, o que vier primeiro. Use a especificação do manual.'],
      ['Filtro de ar do motor', 10000, 5000, 'motor', 'Em estrada de terra ou muita poeira, confira a cada troca de óleo.'],
      ['Filtro de combustível', 10000, 10000, 'bomba-comb', 'Combustível de má qualidade encurta a vida do filtro e da bomba.'],
      ['Alinhamento, balanceamento e rodízio dos pneus', 10000, 10000, 'rodas', 'Antes disso se o volante puxar, vibrar ou depois de um buraco forte.'],
      ['Palhetas do limpador', 20000, 10000, 'limpador', 'Troque uma vez por ano ou quando deixarem faixas no vidro.'],
      ['Pastilhas de freio', 30000, 20000, 'freios', 'Inspecione a cada 10.000 km. Chiado ou pedal baixo pedem troca antes.'],
      ['Velas de ignição', 40000, 30000, 'vela', 'Velas de irídio duram mais (até 100.000 km). Confira o tipo do seu motor.'],
      ['Fluido de freio', 40000, 40000, 'freios', 'Ou a cada 2 anos: o fluido absorve umidade e perde eficiência.'],
      ['Líquido de arrefecimento', 40000, 30000, 'arrefecimento', 'Nunca complete só com água. Use o aditivo indicado, na proporção certa.'],
      ['Amortecedores (inspeção)', 40000, 30000, 'suspensao', 'Vazamento de óleo, carro balançando demais ou pneus com desgaste irregular.'],
      ['Correia dentada e tensor', 60000, 50000, 'distribuicao', 'Se romper, pode destruir o motor. Motores com corrente não têm troca programada.'],
      ['Correia de acessórios (alternador)', 60000, 50000, 'alternador', 'Trincas, chiado ao ligar ou luz da bateria acesa são sinais de troca.'],
      ['Discos de freio', 60000, 40000, 'freios', 'Costumam durar duas trocas de pastilha. Meça a espessura mínima gravada no disco.'],
      ['Bateria (teste de carga)', 60000, 40000, 'bateria', 'Vida média de 3 a 5 anos. Partida lenta pela manhã é o primeiro aviso.'],
      ['Óleo do câmbio', 60000, 40000, 'cambio', 'Câmbio automático e CVT têm fluido e intervalo próprios: siga o manual.'],
      ['Amortecedores, coxins e batentes', 80000, 60000, 'suspensao', 'Troque sempre aos pares, no mesmo eixo.'],
      ['Embreagem (câmbio manual)', 90000, 60000, 'embreagem', 'Depende muito do uso. Pedal alto e marcha arranhando indicam o fim da vida.'],
      ['Bomba d’água e mangueiras', 100000, 80000, 'radiador', 'Em muitos motores vale trocar a bomba junto com a correia dentada.']
    ];
    box.innerHTML = '<div class="ex-rev-ctl"><div class="ex-rev-km"><label for="rv-km">Quilometragem do seu carro</label><output id="rv-out" for="rv-km"></output></div>' +
      '<input type="range" id="rv-km" min="5000" max="200000" step="5000" value="40000" aria-label="Quilometragem atual">' +
      '<div class="ex-rev-marcas" id="rv-at" role="group" aria-label="Atalhos de quilometragem"></div>' +
      '<div class="ex-rev-uso" role="group" aria-label="Tipo de uso"><button type="button" data-u="n" aria-pressed="true">Uso normal</button><button type="button" data-u="s" aria-pressed="false">Uso severo</button><small>Severo: trânsito intenso, trajetos curtos, poeira, reboque ou muito calor.</small></div></div>' +
      '<div class="ex-rev-cols"><section><h3><i class="a"></i>Nesta revisão <em id="rv-n0"></em></h3><ul id="rv-l0"></ul></section><section><h3><i class="b"></i>Nos próximos 10.000 km <em id="rv-n1"></em></h3><ul id="rv-l1"></ul></section><section><h3><i class="c"></i>Mais adiante <em id="rv-n2"></em></h3><ul id="rv-l2"></ul></section></div>' +
      '<div class="ex-rev-pe"><p>Intervalos típicos de carros de passeio, só para planejamento. O manual do seu veículo sempre prevalece.</p><button type="button" class="ep-btn sec" id="rv-copiar">Copiar a lista</button></div>';
    const km = $('#rv-km'), out = $('#rv-out'), fmt = (n) => n.toLocaleString('pt-BR');
    $('#rv-at').innerHTML = [10000, 20000, 40000, 60000, 80000, 100000, 150000].map((k) => '<button type="button" data-k="' + k + '">' + (k / 1000) + ' mil</button>').join('');
    let severo = false, texto = '';
    function desenhar(animar) {
      const k = +km.value; out.textContent = fmt(k) + ' km';
      km.style.setProperty('--p', ((k - 5000) / 195000 * 100).toFixed(1) + '%');
      $$('#rv-at button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.k === k)));
      const g = garagem(), meu = carros.find((c) => c.id === g.v), cols = [[], [], []];
      ITENS.forEach((it) => {
        const iv = severo ? it[2] : it[1], resto = k % iv, falta = resto === 0 ? 0 : iv - resto;
        cols[k >= iv && resto < 5000 ? 0 : falta <= 10000 ? 1 : 2].push({ it: it, iv: iv, falta: falta, prox: k + falta });
      });
      const linhas = ['Plano de manutenção aos ' + fmt(k) + ' km (' + (severo ? 'uso severo' : 'uso normal') + ')' + (meu ? ' — ' + meu.brand + ' ' + meu.model : '')];
      cols.forEach((col, i) => {
        col.sort((a, b) => a.falta - b.falta);
        const ul = $('#rv-l' + i); ul.textContent = ''; $('#rv-n' + i).textContent = col.length ? String(col.length) : '';
        if (!col.length) ul.appendChild(el('li', 'vazio', i === 0 ? 'Nada vence exatamente agora. Aproveite para inspecionar freios, pneus e níveis.' : 'Nenhum item nesta faixa.'));
        if (col.length) linhas.push('', ['NESTA REVISÃO', 'NOS PRÓXIMOS 10.000 KM', 'MAIS ADIANTE'][i]);
        col.forEach((o) => {
          const li = el('li'), a = el('a'); a.href = '#visualizador'; a.dataset.parte = o.it[3]; if (meu) a.dataset.carro = meu.id;
          a.appendChild(el('b', null, o.it[0]));
          a.appendChild(el('span', null, i === 0 ? 'A cada ' + fmt(o.iv) + ' km' : 'Aos ' + fmt(o.prox) + ' km (faltam ' + fmt(o.falta) + ')'));
          a.appendChild(el('small', null, o.it[4])); a.appendChild(el('em', null, 'Ver no 3D'));
          li.appendChild(a); ul.appendChild(li);
          linhas.push('- ' + o.it[0] + (i === 0 ? '' : ' (aos ' + fmt(o.prox) + ' km)'));
        });
      });
      texto = linhas.join('\n');
      if (animar) entrar($$('#rv-l0 li', box));
    }
    let t = 0;
    km.addEventListener('input', () => { desenhar(false); clearTimeout(t); t = setTimeout(() => track('ep_revisao_km', { km: +km.value, uso: severo ? 'severo' : 'normal' }), 1200); });
    $('#rv-at').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) return; km.value = b.dataset.k; desenhar(true); });
    $('.ex-rev-uso', box).addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) return; severo = b.dataset.u === 's'; $$('.ex-rev-uso button', box).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); desenhar(true); });
    $('#rv-copiar').addEventListener('click', async () => {
      const b = $('#rv-copiar'); let ok = false;
      try { await navigator.clipboard.writeText(texto); ok = true; } catch (e) {}
      b.textContent = ok ? 'Lista copiada ✓' : 'Não foi possível copiar'; setTimeout(() => { b.textContent = 'Copiar a lista'; }, 2200); track('ep_revisao_copiar', { km: +km.value });
    });
    desenhar(false);
  }
}

/* ====================================================================== 4. LUZES DO PAINEL */
{
  const box = $('#ep-luz');
  if (box) {
    /* [id, nome, cor (v = vermelha: pare; a = amarela: verifique), desenho SVG, o que significa, o que fazer, [[parte, rótulo]...]] */
    const LUZES = [
      ['oleo', 'Pressão do óleo', 'v', '<path d="M3 11h4l2 2h6l5-3 1 1-5 6H8l-3-2z"/><path d="M9 13V9h4v4M10 7h2M21 15q1.4 2 0 3t0-3z"/>', 'A pressão do óleo caiu: o motor está girando sem lubrificação suficiente.', 'Pare em local seguro e desligue o motor. Confira o nível na vareta; se estiver normal, não rode: chame o guincho.', [['filtro-oleo', 'Filtro de óleo'], ['corte-sensor-oleo', 'Sensor de pressão'], ['carter', 'Cárter']]],
      ['temp', 'Temperatura do motor', 'v', '<path d="M12 3v10M12 13a3 3 0 1 0 .01 0M12 6h3M12 9h3M3 19q2-2 4 0t4 0M13 19q2-2 4 0t4 0"/>', 'O motor está superaquecendo.', 'Pare, desligue e espere esfriar. Nunca abra a tampa do reservatório com o motor quente.', [['arrefecimento', 'Sistema de arrefecimento'], ['corte-termostato', 'Termostato'], ['radiador', 'Radiador']]],
      ['bateria', 'Bateria e carga', 'v', '<rect x="3" y="7" width="18" height="12" rx="1.5"/><path d="M7 7V5h3v2M14 7V5h3v2M6.5 13h4M15.5 11v4M13.5 13h4"/>', 'O alternador não está carregando a bateria: o carro roda só com a carga que resta.', 'Desligue o que puder (ar, som) e vá direto a uma oficina. Não desligue o motor no caminho.', [['alternador', 'Alternador'], ['bateria', 'Bateria'], ['correia', 'Correia']]],
      ['freio', 'Sistema de freio', 'v', '<circle cx="12" cy="12" r="6"/><path d="M12 9v3.5M12 15v.2M4.5 6.5a9 9 0 0 0 0 11M19.5 6.5a9 9 0 0 1 0 11"/>', 'Freio de mão puxado, fluido baixo ou falha no circuito hidráulico.', 'Solte o freio de mão. Se continuar acesa, confira o fluido e não rode com o pedal baixo ou esponjoso.', [['freios', 'Freios']]],
      ['motor', 'Injeção eletrônica', 'a', '<path d="M4 10h2V8h3l1.5-2h4L16 8h2.5v2.5H21v5h-2.5V17H8l-2-2H4z"/><path d="M10 4h4"/>', 'A central registrou uma falha na injeção, na ignição ou nas emissões.', 'Luz fixa: dá para rodar, mas agende o diagnóstico. Piscando: reduza a velocidade, há falha de combustão.', [['vela', 'Velas'], ['corte-borboleta', 'Corpo de borboleta'], ['escapamento', 'Sonda e catalisador'], ['bomba-comb', 'Bomba de combustível']]],
      ['abs', 'ABS', 'a', '<circle cx="12" cy="12" r="6.5"/><path d="M4.2 6.8a9.5 9.5 0 0 0 0 10.4M19.8 6.8a9.5 9.5 0 0 1 0 10.4"/><text x="12" y="14.4" text-anchor="middle" font-size="5.6" font-weight="700" stroke="none" fill="currentColor" font-family="system-ui,sans-serif">ABS</text>', 'O antitravamento está desligado. O freio comum continua funcionando.', 'Dirija com mais distância e evite frear forte no molhado. Geralmente é sensor de roda sujo ou danificado.', [['freios', 'Freios e sensor ABS']]],
      ['pneu', 'Pressão dos pneus', 'a', '<path d="M6 19q-3-5-1-10 2-5 7-5t7 5q2 5-1 10M6 19h12M7 21h1M11 21h2M16 21h1M12 9v5M12 16.5v.2"/>', 'Um ou mais pneus estão com a pressão abaixo do recomendado.', 'Calibre os quatro pneus (e o estepe) a frio. Se a luz voltar, há furo lento ou válvula vazando.', [['rodas', 'Rodas e pneus']]],
      ['direcao', 'Direção assistida', 'a', '<circle cx="10" cy="12" r="7"/><circle cx="10" cy="12" r="1.8"/><path d="M3.3 11h4.9M11.8 11h4.9M10 13.8V19M20.5 7v6M20.5 15.5v.2"/>', 'Falha na assistência elétrica ou hidráulica: o volante fica pesado.', 'O carro continua dirigível, mas exige força. Confira o fluido (se hidráulica) e procure diagnóstico.', [['direcao', 'Direção']]],
      ['airbag', 'Airbag', 'a', '<circle cx="8" cy="6" r="2"/><path d="M8 9v5l4 5M8 14l-3 5M8 10l6 2"/><circle cx="17" cy="9" r="4"/>', 'O sistema de airbags ou os pré-tensionadores dos cintos têm uma falha registrada.', 'Os airbags podem não abrir em uma batida. Leve para diagnóstico: é comum ser a cinta do volante.', []],
      ['incand', 'Velas aquecedoras (diesel)', 'a', '<path d="M2 14h2.5q2-6 3.5 0t3.5 0 3.5 0 3.5 0H22"/>', 'Em motores diesel: as velas estão aquecendo a câmara para a partida a frio.', 'Espere apagar antes de dar a partida. Se piscar com o carro andando, há falha no sistema de injeção.', [['partida', 'Partida'], ['bateria', 'Bateria']]]
    ];
    box.innerHTML = '<div class="ex-luz-grade" id="lz-grade" role="tablist" aria-label="Luzes do painel"></div><article class="ex-luz-det" id="lz-det" aria-live="polite"></article>';
    const grade = $('#lz-grade'), det = $('#lz-det');
    const svg = (d) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
    grade.innerHTML = LUZES.map((l, i) => '<button type="button" role="tab" class="' + l[2] + '" data-i="' + i + '" aria-selected="false">' + svg(l[3]) + '<span>' + l[1] + '</span></button>').join('');
    function mostrar(i, animar) {
      const l = LUZES[i]; $$('button', grade).forEach((b) => b.setAttribute('aria-selected', String(+b.dataset.i === i)));
      det.className = 'ex-luz-det ' + l[2]; det.textContent = '';
      const ic = el('div', 'ic'); ic.innerHTML = svg(l[3]); det.appendChild(ic);
      const tx = el('div'); tx.appendChild(el('small', null, l[2] === 'v' ? 'Vermelha · pare assim que for seguro' : 'Amarela · verifique em breve')); tx.appendChild(el('h3', null, l[1]));
      const p1 = el('p'); p1.appendChild(el('b', null, 'O que significa: ')); p1.appendChild(document.createTextNode(l[4])); tx.appendChild(p1);
      const p2 = el('p'); p2.appendChild(el('b', null, 'O que fazer: ')); p2.appendChild(document.createTextNode(l[5])); tx.appendChild(p2);
      if (l[6].length) { const ch = el('div', 'pecas'); ch.appendChild(el('span', null, 'Peças ligadas a esta luz')); const g = garagem(); l[6].forEach(([k, n]) => { const a = el('a', null, n); a.href = '#visualizador'; a.dataset.parte = k; if (g.v && carros.some((c) => c.id === g.v)) a.dataset.carro = g.v; ch.appendChild(a); }); tx.appendChild(ch); }
      det.appendChild(tx);
      if (animar && A && !reduz) { try { A.animate(det, { opacity: [0, 1], translateY: [10, 0], duration: 420, ease: 'outQuad' }); } catch (e) {} }
    }
    grade.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) return; mostrar(+b.dataset.i, true); track('ep_luz', { luz: LUZES[+b.dataset.i][0] }); });
    mostrar(0, false);
  }
}

/* ====================================================================== 5. TIPOS DE PEÇA E GLOSSÁRIO */
{
  const box = $('#ep-tipos');
  if (box) {
    const TIPOS = [
      ['Original (genuína)', 'Vendida pela montadora, na embalagem com a marca do carro.', ['Encaixe e acabamento idênticos aos de fábrica', 'Mantém a garantia do veículo'], ['Costuma ser a opção mais cara'], 'Carro na garantia, peças de segurança e itens de acabamento aparente.'],
      ['OEM (primeira linha)', 'Feita pelo mesmo fabricante que fornece para a montadora, com a marca dele.', ['Mesma engenharia da original', 'Preço menor, sem o logotipo da montadora'], ['Nem toda peça tem versão OEM disponível'], 'Melhor custo-benefício para motor, freios, suspensão e arrefecimento.'],
      ['Paralela (aftermarket)', 'Produzida por fabricantes independentes, compatível com o original.', ['Maior variedade e pronta entrega', 'Preço mais baixo; existem linhas de alto desempenho'], ['A qualidade varia muito entre marcas: prefira as reconhecidas'], 'Manutenção de carros fora da garantia e melhorias (escapamento, suspensão, filtros).'],
      ['Remanufaturada', 'Peça usada, desmontada e reconstruída com componentes novos e teste final.', ['Custa bem menos que a nova', 'Reaproveita a carcaça original'], ['Exige a devolução da peça antiga (casco) em muitos casos'], 'Alternador, motor de partida, caixa de direção, turbina e compressor de ar.']
    ];
    const GLOS = [
      ['Lado esquerdo (LE) e direito (LD)', 'Sempre sentado no banco do motorista, olhando para a frente. No Brasil, esquerdo é o lado do motorista.'],
      ['Código OEM', 'Número que a montadora dá a cada peça. Vem gravado na peça antiga ou na etiqueta e é a forma mais segura de achar a peça certa.'],
      ['Chassi (VIN)', 'Sequência de 17 caracteres no documento e gravada no carro. Identifica ano-modelo, motor e versão exatos.'],
      ['Ano de fabricação e ano-modelo', 'Um carro 2019/2020 foi fabricado em 2019 já com as peças da linha 2020. Para comprar peças, vale o ano-modelo.'],
      ['Cilindrada e motor', 'O “1.0”, “2.0” ou “3.6 V6” do nome. Mesmos modelos com motores diferentes usam peças diferentes.'],
      ['Kit', 'Conjunto de peças que se trocam juntas, como correia, tensor e bomba d’água, ou pastilhas e discos do mesmo eixo.'],
      ['Casco', 'A peça antiga que volta para o fornecedor quando você compra uma remanufaturada.'],
      ['Dianteiro e traseiro, superior e inferior', 'Bandejas, amortecedores, coxins e sensores mudam conforme a posição. Confira sempre antes de comprar.']
    ];
    const cards = el('div', 'ex-tipos');
    TIPOS.forEach((t, i) => {
      const a = el('article'); a.appendChild(el('span', null, String(i + 1).padStart(2, '0'))); a.appendChild(el('h3', null, t[0])); a.appendChild(el('p', null, t[1]));
      const ul = el('ul'); t[2].forEach((x) => ul.appendChild(el('li', 'pro', x))); t[3].forEach((x) => ul.appendChild(el('li', 'con', x))); a.appendChild(ul);
      const q = el('p', 'qd'); q.appendChild(el('b', null, 'Quando escolher: ')); q.appendChild(document.createTextNode(t[4])); a.appendChild(q); cards.appendChild(a);
    });
    const gl = el('div', 'ex-glos'); gl.appendChild(el('h3', null, 'Palavras que aparecem na hora de comprar'));
    const dl = el('dl'); GLOS.forEach((g) => { const d = el('div'); d.appendChild(el('dt', null, g[0])); d.appendChild(el('dd', null, g[1])); dl.appendChild(d); }); gl.appendChild(dl);
    box.appendChild(cards); box.appendChild(gl);
  }
}
