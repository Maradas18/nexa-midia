import { ligar, orcar, STATUS, NO_AR, TIPOS_IMOVEL, NEXA_ZAP } from './dados.js';

export const $ = (i) => document.getElementById(i);
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
export const rs = (n) => (+n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
export const so = (t) => String(t || '').replace(/\D/g, '');
export const wa = (n, t) => `https://wa.me/55${so(n).replace(/^55(?=\d{10,11}$)/, '')}?text=${encodeURIComponent(t)}`;
const pl = (n, u, v) => +n ? `${n} ${+n === 1 ? u : v}` : '';
export const fichaDe = (m) => [+m.quartos ? pl(m.quartos, 'quarto', 'quartos') + (+m.suites ? ` (${pl(m.suites, 'suíte', 'suítes')})` : '') : '', pl(m.banheiros, 'banheiro', 'banheiros'), pl(m.vagas, 'vaga', 'vagas'), +m.area ? `${String(m.area).replace('.', ',')} m²` : ''].filter(Boolean);
export const tituloDe = (m) => / modelo$/.test(m.bairro) ? m.bairro : `${m.tipo}${m.bairro ? (/^(jardim|parque|centro|condomínio|residencial|bairro|setor|distrito)/i.test(m.bairro) ? ' no ' : ' no ') + m.bairro : ''}`;
const precoDe = (m) => +m.preco ? rs(m.preco) + (m.final === 'Aluguel' ? '/mês' : '') : '';
export const api = await ligar();
let precos = await api.precos();
export const usarPrecos = (p) => { precos = p; conta(); };
$('avisoTeste').hidden = !api.teste;

// ---------- abrir a maquete (tela cheia, dentro de um quadro separado)
let quadro = null;
export async function abrir3d(im, { capa } = {}) {
  const fotos = []; for (const f of im.fotos || []) fotos.push(f.src ? { src: f.src, leg: f.leg } : api.fotoUrl(f.k) && !im.previa ? { src: api.fotoUrl(f.k), leg: f.leg } : { blob: await api.arquivo(f.k, im.chave), leg: f.leg });
  const m = im.im, t = tituloDe(m), modelo = im.status === 'modelo';
  const dados = { tipo: 'imovel', projeto: im.projeto || im.plan?.exata, im: m, modelo: im.modelo, plan: im.plan, predio: im.predio, titulo: t, preco: precoDe(m), ficha: fichaDe(m), anunciante: im.an.empresa, local: modelo ? 'Exemplo, não está à venda' : [m.bairro, m.cidade].filter(Boolean).join(', '), fotos,
    zap: im.previa || im.status === 'vendido' ? '' : modelo ? wa(NEXA_ZAP, `Olá! Vi ${/^Prédio/.test(m.tipo) ? 'o prédio modelo' : 'a casa modelo'} na Nexa Imóveis 3D e quero anunciar o meu imóvel.`) : wa(im.an.zap, `Olá! Vi em 3D: ${t}${+m.preco ? `, ${precoDe(m)}` : ''} (cód. ${im.id}). Quero mais informações.`), zapNome: modelo ? 'Quero o meu imóvel assim' : 'Chamar no WhatsApp' };
  $('ver').innerHTML = '<iframe title="Maquete 3D do imóvel" src="ver.html" allow="fullscreen"></iframe>'; $('ver').hidden = false; document.body.style.overflow = 'hidden';
  return new Promise((ok) => { quadro = { w: $('ver').firstChild.contentWindow, dados, id: im.id, previa: im.previa, capa, ok }; });
}
export function fechar3d() { if (!quadro) return; const q = quadro; quadro = null; $('ver').hidden = true; $('ver').innerHTML = ''; document.body.style.overflow = ''; q.ok(q.blob); if (/^#imovel-/.test(location.hash)) location.hash = '#imoveis'; }
addEventListener('message', (e) => {
  if (!quadro || e.source !== quadro.w) return; const t = e.data?.tipo, alvo = location.origin === 'null' ? '*' : location.origin;
  if (t === 'pronto') quadro.w.postMessage(quadro.dados, alvo);
  if (t === 'aberto') { if (quadro.capa) quadro.w.postMessage({ tipo: 'capa' }, alvo); else if (!quadro.previa) api.evento(quadro.id, 'visto'); }
  if (t === 'capa') { quadro.blob = e.data.blob; if (quadro.capa === 'fechar') fechar3d(); }
  if (t === 'zap' && !quadro.previa) api.evento(quadro.id, 'zaps');
  if (t === 'fechar') fechar3d();
});
addEventListener('keydown', (e) => { if (e.key === 'Escape' && quadro) fechar3d(); });

// ---------- mapa da cidade em 3D (fica aberto por baixo da maquete)
let cidade = null;
async function abrirCidade() {
  if (cidade) return; $('cid').innerHTML = '<iframe title="Mapa 3D de Primavera do Leste" src="cidade.html" allow="fullscreen; clipboard-write"></iframe>'; $('cid').hidden = false; document.body.style.overflow = 'hidden'; cidade = { w: $('cid').firstChild.contentWindow };
}
function fecharCidade() { if (!cidade) return; cidade = null; $('cid').hidden = true; $('cid').innerHTML = ''; document.body.style.overflow = ''; if (location.hash === '#mapa') location.hash = '#' + deOnde; }
addEventListener('message', async (e) => {
  if (!cidade || e.source !== cidade.w) return; const t = e.data?.tipo, w = cidade.w, alvo = location.origin === 'null' ? '*' : location.origin;
  if (t === 'fechar') fecharCidade();
  if (t === 'pronto') { const l = lista.length ? lista : await api.vitrine().catch(() => []); lista = l; const caps = await Promise.all(l.map(i => i.capa && !/\//.test(i.capa) && api.fotoUrl(i.capa) ? api.fotoUrl(i.capa) : img(i.capa || i.fotos?.[0]?.k))); w.postMessage({ tipo: 'cidade', marcar: api.teste, imoveis: l.map((i, n) => ({ i, n })).filter(({ i }) => i.status !== 'modelo').map(({ i, n }) => ({ id: i.id, titulo: tituloDe(i.im), curto: i.im.bairro || i.im.tipo, preco: precoDe(i.im), capa: caps[n], geo: i.geo, aprox: i.aprox })) }, alvo); }
  if (t === 'abrir') { const i = lista.find(q => q.id === e.data.id); if (!i) return; w.postMessage({ tipo: 'pausa', v: true }, alvo); await abrir3d(i); if (cidade) { document.body.style.overflow = 'hidden'; w.postMessage({ tipo: 'pausa', v: false }, alvo); } }
});

// ---------- vitrine
let lista = []; const urls = new Map();
export async function img(k, chave) { if (!k) return ''; if (/\//.test(k)) return k; if (!urls.has(k)) { try { const b = await api.arquivo(k, chave); urls.set(k, b ? URL.createObjectURL(b) : ''); } catch (e) { return ''; } } return urls.get(k); }
async function vitrine() {
  $('grade').innerHTML = '<p class="dim">Buscando os imóveis…</p>'; try { lista = await api.vitrine(); } catch (e) { $('grade').innerHTML = `<p class="erro">${esc(e.message)}</p>`; return; } mostrar();
}
async function mostrar() {
  const f = $('fFinal').value, t = $('fTipo').value, q = +$('fQ').value, l = lista.filter(i => (!f || i.im.final === f) && (!t || i.im.tipo === t) && (+i.im.quartos || 0) >= q);
  const caps = await Promise.all(l.map(i => i.capa && !/\//.test(i.capa) && api.fotoUrl(i.capa) ? api.fotoUrl(i.capa) : img(i.capa || i.fotos?.[0]?.k)));
  $('grade').innerHTML = l.map((i, n) => `<article class="car"><div class="im">${caps[n] ? `<img src="${esc(caps[n])}" alt="${esc(tituloDe(i.im))} em 3D" loading="lazy" width="800" height="600">` : ''}<span class="selo ${esc(i.status)}">${{ disponivel: i.im.final === 'Aluguel' ? 'Para alugar' : 'À venda', reservado: 'Reservado', vendido: i.im.final === 'Aluguel' ? 'Alugado' : 'Vendido', modelo: 'Exemplo', projeto: 'Projeto da construtora' }[i.status]}</span></div><div class="t"><div class="pr">${precoDe(i.im) || (i.status === 'modelo' ? esc(tituloDe(i.im)) : 'Preço a consultar')}</div><h3>${i.status === 'modelo' ? (i.predio ? 'Entre em qualquer andar' : 'Montada só com a planta') : esc(tituloDe(i.im))}</h3><p>${fichaDe(i.im).map(x => `<span class="nw">${esc(x)}</span>`).join(' · ')}</p><p>${i.status === 'modelo' ? 'Para você ver como o seu pode ficar' : `${esc(i.an.empresa)}${i.im.cidade ? ', ' + esc(i.im.cidade) : ''}`}</p><a class="bt" href="#imovel-${esc(i.id)}">Abrir em 3D</a></div></article>`).join('')
    + '<article class="car vaga"><div class="t"><h3>O próximo pode ser o seu</h3><p>Mande a planta e as fotos e veja o valor antes de fechar.</p><a class="bt" href="#anunciar">Anunciar imóvel</a></div></article>';
}
TIPOS_IMOVEL.forEach(t => $('fTipo').add(new Option(t))); ['fFinal', 'fTipo', 'fQ'].forEach(i => { $(i).onchange = mostrar; });

// ---------- calculadora da página inicial
let cTipo = 'Casa';
const opcoes = (ops, v, nome) => ops.map(o => `<button type="button" data-${nome}="${esc(o)}" aria-pressed="${o === v}">${esc(o)}</button>`).join('');
function conta() {
  const o = orcar({ tipo: cTipo, area: $('cArea').value }, precos); $('cTipo').innerHTML = opcoes(TIPOS_IMOVEL, cTipo, 'tp'); $('cAreaL').hidden = o.sob;
  $('conta').innerHTML = o.sob ? `<b>${esc(cTipo)}</b><div class="v" style="font-size:38px">Sob medida</div><p class="m">Envie a planta e a gente responde com o valor no WhatsApp.</p><a class="bt" href="#anunciar">Pedir orçamento</a>` : `<b>Criação do 3D, uma vez</b><div class="v">${rs(o.criacao)}</div><p class="m">+ ${rs(o.mes)} por mês enquanto estiver na vitrine</p><a class="bt" href="#anunciar">Anunciar imóvel</a><small>Até ${precos.ate} m² o valor é ${rs(precos.casa)}. Acima disso, cresce na proporção da área.</small>`;
}
$('cTipo').onclick = (e) => { const b = e.target.closest('[data-tp]'); if (b) { cTipo = b.dataset.tp; f0.tipo = cTipo; conta(); } }; $('cArea').oninput = conta;

// ---------- cadastro em 4 passos (o rascunho fica guardado no aparelho)
const f0 = { tipo: 'Casa', final: 'Venda', perfil: 'Corretor(a)', cidade: 'Primavera do Leste – MT' }, arqs = [];
let passo = 1, enviado = null; try { Object.assign(f0, JSON.parse(localStorage.getItem('nexa3d-rasc') || '{}')); } catch (e) {}
const guarda = () => { try { localStorage.setItem('nexa3d-rasc', JSON.stringify(f0)); } catch (e) {} };
const cp = (k, rot, o = {}) => `<label class="c">${rot}<input id="i-${k}" data-k="${k}" type="${o.t || 'text'}" ${o.m ? `inputmode="${o.m}"` : ''} ${o.a ? `autocomplete="${o.a}"` : ''} value="${esc(f0[k])}" maxlength="${o.max || 120}">${o.d ? `<small>${o.d}</small>` : ''}</label>`;
const NUM = { m: 'numeric', max: 3 }, UP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V5M7.500 9.500 12 5l4.500 4.500M5 16v3h14v-3"/></svg>';
const solta = (t, b, d, ac, mult) => `<div><label class="solta">${UP}<span><b>${b}</b><span>${d}</span></span><input type="file" data-t="${t}" accept="${ac}" ${mult ? 'multiple' : ''}></label><div class="mini" id="m-${t}"></div></div>`;
function ficha(foco) {
  const o = orcar(f0, precos), terreno = f0.tipo === TIPOS_IMOVEL[4], el = $('ficha');
  if (foco) requestAnimationFrame(() => scrollTo({ top: 0, behavior: 'instant' }));
  if (enviado) { el.innerHTML = `<div class="et"><h2>Recebemos o seu imóvel</h2><p class="dim">Guarde este código. É com ele que você acompanha, aprova o 3D e marca como vendido.</p><div class="cx"><div class="cod">${esc(enviado.id)}-${esc(enviado.chave)}</div></div><a class="bt" href="${wa(NEXA_ZAP, `Olá! Enviei um imóvel pela Nexa Imóveis 3D. Código ${enviado.id}. ${o.sob ? 'Quero o orçamento.' : `Orçamento: ${rs(o.criacao)} + ${rs(o.mes)}/mês.`}`)}" target="_blank" rel="noopener">Avisar a Nexa no WhatsApp</a><a class="bt s" href="#acompanhar">Acompanhar o anúncio</a></div>`; return; }
  const prog = `<div class="prog" role="img" aria-label="Passo ${passo} de 4">${[1, 2, 3, 4].map(n => `<i class="${n <= passo ? 'f' : ''}"></i>`).join('')}</div>`;
  const corpo = {
    1: `<h2>Sobre o imóvel</h2><div class="c">Tipo<div class="op" style="margin-top:8px">${opcoes(TIPOS_IMOVEL, f0.tipo, 'tipo')}</div></div><div class="c">É para<div class="op" style="margin-top:8px">${opcoes(['Venda', 'Aluguel'], f0.final, 'final')}</div></div><div class="g2">${cp('area', terreno ? 'Área total (m²)' : 'Área construída (m²)', { m: 'decimal', max: 8 })}${cp('preco', f0.final === 'Aluguel' ? 'Aluguel por mês (R$)' : 'Preço (R$)', { m: 'numeric', max: 14 })}${terreno ? '' : cp('quartos', 'Quartos, com suítes', NUM) + cp('suites', 'Destes, suítes', NUM) + cp('banheiros', 'Banheiros', NUM) + cp('vagas', 'Vagas', NUM)}</div><div class="g2">${cp('bairro', 'Bairro')}${cp('cidade', 'Cidade e estado')}</div><label class="c">O que mais o comprador precisa saber<textarea id="i-desc" data-k="desc" maxlength="1500">${esc(f0.desc)}</textarea></label>`,
    2: `<h2>Planta e fotos</h2>${solta('planta', 'Planta do imóvel', 'PDF ou foto. As medidas precisam estar legíveis.', 'image/*,application/pdf', 1)}${solta('foto', 'Fotos do imóvel', 'Fachada, cada cômodo e quintal. Até 20 fotos.', 'image/*', 1)}<label class="lk"><input type="checkbox" data-k="semPlanta" ${f0.semPlanta ? 'checked' : ''}><span>Não tenho a planta. Quero fazer pelas fotos e passar as medidas depois.</span></label>${cp('video', 'Link de vídeo ou drone, se tiver', { t: 'url', max: 300 })}`,
    3: `<h2>Quem anuncia</h2><div class="c">Você é<div class="op" style="margin-top:8px">${opcoes(['Corretor(a)', 'Imobiliária', 'Construtora'], f0.perfil, 'perfil')}</div></div>${cp('nome', 'Seu nome', { a: 'name' })}${cp('empresa', 'Nome que aparece no anúncio', { a: 'organization', d: 'Imobiliária, construtora ou seu nome profissional' })}<div class="g2">${cp('zap', 'WhatsApp com DDD', { t: 'tel', m: 'tel', a: 'tel-national', max: 20 })}${cp('creci', 'CRECI, se tiver', { max: 30 })}</div>${cp('email', 'E-mail', { t: 'email', a: 'email' })}`,
    4: `<h2>Confira o orçamento</h2><div class="cx res"><div><span>Imóvel</span><b>${esc(tituloDe(f0))}</b></div>${f0.area ? `<div><span>Área</span><b>${esc(f0.area)} m²</b></div>` : ''}<div><span>Arquivos</span><b>${arqs.filter(a => a.t === 'planta').length ? 'Planta' : 'Sem planta'} e ${pl(arqs.filter(a => a.t === 'foto').length, 'foto', 'fotos') || 'nenhuma foto'}</b></div><div><span>Anunciante</span><b>${esc(f0.empresa || f0.nome)}</b></div></div><div class="cx">${o.sob ? '<div class="tot">Sob medida</div><p class="dim" style="margin-top:6px">A Nexa analisa a planta e manda o valor no seu WhatsApp.</p>' : `<p class="dim">Criação do 3D, uma vez</p><div class="tot">${rs(o.criacao)}</div><p style="margin-top:10px;font-weight:700">+ ${rs(o.mes)} por mês na vitrine</p>`}<p class="dim" style="margin-top:10px;font-size:15px">Enviar não cobra nada. O pagamento é combinado com a Nexa pelo WhatsApp.</p></div><label class="lk"><input type="checkbox" id="aut"><span>Tenho autorização do proprietário para anunciar este imóvel e usar a planta e as fotos.</span></label><label class="lk"><input type="checkbox" id="lgpd"><span>Concordo que a Nexa use estes dados para montar e publicar o anúncio. Nome do anunciante e WhatsApp ficam visíveis; e-mail e planta original, não.</span></label>`,
  }[passo];
  el.innerHTML = `${prog}<div class="et">${corpo}<p class="erro" id="err" role="alert"></p><div class="nav2">${passo > 1 ? '<button class="bt s" data-vai="-1">Voltar</button>' : ''}<button class="bt" data-vai="1">${passo < 4 ? 'Continuar' : o.sob ? 'Enviar para orçamento' : 'Enviar imóvel'}</button></div></div>`;
  if (passo === 2) minis();
}
function minis() { for (const t of ['planta', 'foto']) $('m-' + t).innerHTML = arqs.map((a, i) => a.t === t ? `<div>${a.url ? `<img src="${a.url}" alt="">` : esc(a.nome)}<button type="button" data-tira="${i}" aria-label="Tirar ${esc(a.nome)}"></button></div>` : '').join(''); }
export async function reduz(f, max = 1600) { if (!/^image\//.test(f.type) || f.type === 'image/svg+xml') return f; try { const b = await createImageBitmap(f, { imageOrientation: 'from-image' }), k = Math.min(1, max / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = b.width * k; c.height = b.height * k; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); return await new Promise(ok => c.toBlob(x => ok(x || f), 'image/jpeg', .84)); } catch (e) { throw new Error(`Não consegui abrir “${f.name}”. Envie em JPG ou PNG.`); } }
const num = (v) => { const t = String(v || '').replace(/[^\d.,]/g, ''); return /,\d{1,2}$/.test(t) ? +t.replace(/\./g, '').replace(',', '.') : /\.\d{1,2}$/.test(t) ? +t : +t.replace(/[.,]/g, ''); };
function falta() {
  if (passo === 1) { if (!num(f0.area) && !orcar(f0, precos).sob) return ['area', 'Informe a área construída para calcular o valor.']; if (!f0.bairro?.trim()) return ['bairro', 'Informe o bairro.']; if (!f0.cidade?.trim()) return ['cidade', 'Informe a cidade.']; }
  if (passo === 2 && !arqs.some(a => a.t === 'planta') && !f0.semPlanta) return ['', 'Envie a planta ou marque que você não tem.']; if (passo === 2 && f0.semPlanta && !arqs.some(a => a.t === 'foto')) return ['', 'Sem a planta, precisamos de pelo menos uma foto.'];
  if (passo === 3) { if (!f0.nome?.trim()) return ['nome', 'Informe o seu nome.']; if (![10, 11].includes(so(f0.zap).replace(/^55(?=\d{10,11}$)/, '').length)) return ['zap', 'Confira o WhatsApp: DDD e número.']; if (f0.email && !/^\S+@\S+\.\S+$/.test(f0.email)) return ['email', 'Confira o e-mail.']; }
  if (passo === 4) { if (!$('aut').checked) return ['', 'Marque que você tem autorização do proprietário.']; if (!$('lgpd').checked) return ['', 'Marque que concorda com o uso dos dados.']; }
}
$('ficha').addEventListener('input', (e) => { const k = e.target.dataset.k; if (k) { f0[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; guarda(); } });
$('ficha').addEventListener('change', async (e) => { const t = e.target.dataset.t; if (!t) return; const fs = [...e.target.files]; e.target.value = ''; $('err').textContent = '';
  for (const f of fs) { if (arqs.filter(a => a.t === t).length >= (t === 'foto' ? 20 : 5)) { $('err').textContent = 'Chegou no limite de arquivos.'; break; } if (!/^image\/|application\/pdf/.test(f.type)) { $('err').textContent = 'Use foto ou PDF.'; continue; } try { const blob = await reduz(f, t === 'planta' ? 2400 : 1600); if (blob.size > 15e6) throw new Error('Arquivo maior que 15 MB.'); arqs.push({ t, nome: f.name, blob, url: /^image/.test(blob.type) ? URL.createObjectURL(blob) : '' }); } catch (x) { $('err').textContent = x.message; } } if (passo === 2) minis(); });
$('ficha').addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return; for (const k of ['tipo', 'final', 'perfil']) if (b.dataset[k]) { f0[k] = b.dataset[k]; guarda(); return ficha(); }
  if (b.dataset.tira) { arqs.splice(+b.dataset.tira, 1); return minis(); } if (!b.dataset.vai) return; if (b.dataset.vai < 0) { passo--; return ficha(1); }
  const x = falta(); if (x) { $('err').textContent = x[1]; $('i-' + x[0])?.focus(); return; } if (passo < 4) { passo++; return ficha(1); }
  b.disabled = true; const t = b.textContent; b.textContent = 'Enviando…';
  try { const n = (k) => num(f0[k]) || 0, im = { tipo: f0.tipo, final: f0.final, area: n('area'), preco: n('preco'), quartos: n('quartos'), suites: n('suites'), banheiros: n('banheiros'), vagas: n('vagas'), bairro: f0.bairro.trim(), cidade: f0.cidade.trim(), desc: f0.desc || '', video: /^https?:\/\//.test(f0.video || '') ? f0.video : '', semPlanta: !!f0.semPlanta };
    enviado = await api.enviar({ im, an: { perfil: f0.perfil, nome: f0.nome.trim(), empresa: (f0.empresa || f0.nome).trim(), zap: so(f0.zap), creci: f0.creci || '', email: f0.email || '' }, orc: orcar(im, precos) }, arqs, p => { b.textContent = `Enviando ${Math.round(p * 100)}%`; });
    try { localStorage.setItem('nexa3d-cod', enviado.id + '-' + enviado.chave); localStorage.removeItem('nexa3d-rasc'); } catch (e2) {} arqs.length = 0; ficha(1); } catch (er) { b.disabled = false; b.textContent = t; $('err').textContent = er.message; }
});

// ---------- acompanhar o anúncio
let atual = null;
const dia = (t) => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
async function acompanhar(cod) {
  let c = cod; if (c == null) try { c = localStorage.getItem('nexa3d-cod') || ''; } catch (e) { c = ''; }
  const el = $('acomp'), entra = (m = '') => { el.innerHTML = `<div class="et"><h2>Acompanhar o anúncio</h2><label class="c">Código do imóvel<input id="cod" placeholder="ABC123-XYZ789" autocapitalize="characters" autocomplete="off" value="${esc(c)}"></label><p class="erro" role="alert">${esc(m)}</p><button class="bt" id="codB">Ver meu anúncio</button></div>`; $('codB').onclick = () => acompanhar($('cod').value); $('cod').onkeydown = (e) => e.key === 'Enter' && acompanhar(e.target.value); };
  const [id, ch] = c.toUpperCase().trim().split('-'); if (!id || !ch) return entra(cod != null ? 'O código tem duas partes, como ABC123-XYZ789.' : '');
  try { atual = await api.acompanhar(id, ch); atual.chave = ch; try { localStorage.setItem('nexa3d-cod', id + '-' + ch); } catch (e) {} } catch (e) { return entra(e.message); }
  const r = atual, ordem = ['novo', 'criando', 'aprovacao', 'aprovado', 'disponivel'], pos = { novo: 0, criando: 1, ajuste: 1, aprovacao: 2, aprovado: 3 }[r.status] ?? 4, o = r.orc, link = `${location.origin}/i/${r.id}`, ar = NO_AR.includes(r.status);
  el.innerHTML = `<div class="linha"><h2>${esc(tituloDe(r.im))}</h2><p class="dim" style="margin-top:6px">Código ${esc(r.id)} · ${o.sob && !o.criacao ? 'Orçamento em análise' : `${rs(o.criacao)} + ${rs(o.mes)}/mês`}${r.pago ? ' · Pago' : ''}</p></div><div class="bl">
  ${r.status === 'recusado' ? `<div class="cx"><h3>Este anúncio não foi aceito</h3><p class="dim" style="margin-top:6px">${esc(r.hist.at(-1).o || 'Fale com a Nexa para entender o motivo.')}</p></div>` : `<div class="cx"><ul class="lin">${ordem.map((s, i) => { const h = r.hist.find(x => x.s === s); return `<li class="${i <= pos ? 'ok' : ''}"><span><b>${{ novo: 'Imóvel recebido', criando: r.status === 'ajuste' ? 'Fazendo o seu ajuste' : 'Montando o 3D', aprovacao: 'Você confere a maquete', aprovado: 'Aprovado por você', disponivel: r.status === 'pausado' ? 'Pausado' : 'No ar na vitrine' }[s]}</b>${i <= pos && h ? dia(h.q) : ''}</span></li>`; }).join('')}</ul></div>`}
  ${['aprovacao', 'aprovado'].includes(r.status) || ar ? '<button class="bt" id="aVer">Ver a maquete</button>' : ''}
  ${r.status === 'aprovacao' ? '<div class="cx et"><h3>Está tudo certo?</h3><button class="bt" id="aOk">Aprovar maquete</button><label class="c">Se não, diga o que mudar<textarea id="aTx" maxlength="1000"></textarea></label><button class="bt s" id="aAj">Pedir ajuste</button></div>' : ''}
  ${ar ? `<div class="nums"><div class="cx"><b>${r.visto || 0}</b>${r.visto === 1 ? 'visita' : 'visitas'} em 3D</div><div class="cx"><b>${r.zaps || 0}</b>${r.zaps === 1 ? 'toque' : 'toques'} no WhatsApp</div></div><div class="cx"><h3 style="margin-bottom:10px">Situação do imóvel</h3><div class="op">${[['disponivel', 'Disponível'], ['reservado', 'Reservado'], ['vendido', r.im.final === 'Aluguel' ? 'Alugado' : 'Vendido']].map(([k, n]) => `<button data-st="${k}" aria-pressed="${r.status === k}">${n}</button>`).join('')}</div></div>${api.teste ? '' : `<div class="cx et"><h3>Link para mandar ao cliente</h3><p style="overflow-wrap:anywhere">${esc(link)}</p><button class="bt s" id="aCp">Copiar link</button></div>`}` : ''}
  <p class="erro" id="aEr" role="alert"></p><a class="bt s" href="${wa(NEXA_ZAP, `Olá! É sobre o imóvel ${r.id} na Nexa Imóveis 3D.`)}" target="_blank" rel="noopener">Falar com a Nexa</a><button class="bt s" id="aOut">Usar outro código</button></div>`;
  const faz = async (a, t) => { try { await api.acao(id, ch, a, t); acompanhar(id + '-' + ch); } catch (e) { $('aEr').textContent = e.message; } }, on = (i, f) => { if ($(i)) $(i).onclick = f; };
  on('aVer', () => abrir3d({ ...r, previa: true, fotos: r.arquivos.filter(a => a.t === 'foto') })); on('aOk', () => faz('aprovar')); on('aAj', () => $('aTx').value.trim() ? faz('ajuste', $('aTx').value.trim()) : ($('aEr').textContent = 'Escreva o que precisa mudar.'));
  on('aCp', async (e) => { try { await navigator.clipboard.writeText(link); e.target.textContent = 'Link copiado'; } catch (x) { $('aEr').textContent = 'Toque e segure no link para copiar.'; } }); on('aOut', () => { try { localStorage.removeItem('nexa3d-cod'); } catch (e) {} c = ''; entra(); }); el.querySelectorAll('[data-st]').forEach(b => { b.onclick = () => faz(b.dataset.st); });
}

// ---------- telas
$('v-inicio').addEventListener('click', (e) => { const b = e.target.closest('[data-abre]'); if (b) location.hash = '#imovel-' + b.dataset.abre; });
let deOnde = 'inicio';
async function rota() {
  let h = location.hash.slice(1) || 'inicio'; if (h === 'mapa') { abrirCidade(); if (!$('v-' + deOnde).hidden) return; h = deOnde; } else if (cidade && !h.startsWith('imovel-')) fecharCidade(); const im = h.startsWith('imovel-') ? h.slice(7) : null, v = deOnde = im ? 'imoveis' : ['inicio', 'imoveis', 'anunciar', 'acompanhar', 'painel'].includes(h) ? h : 'inicio';
  if (!im && quadro) fechar3d(); const mudou = $('v-' + v).hidden;
  for (const s of document.querySelectorAll('main>section')) s.hidden = s.id !== 'v-' + v; document.querySelectorAll('#topo nav a,#abas a').forEach(a => a.getAttribute('href') === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (mudou) scrollTo({ top: 0, behavior: 'instant' }); $('pe').hidden = v === 'painel';
  if (v === 'imoveis') { const p = vitrine(); if (im) try { abrir3d(await api.imovel(im)); } catch (e) { await p; $('grade').insertAdjacentHTML('afterbegin', '<p class="erro">Este imóvel não está mais no ar.</p>'); } }
  if (v === 'anunciar') { if (enviado && mudou) { enviado = null; passo = 1; } ficha(); } if (v === 'acompanhar') acompanhar(); if (v === 'painel') (await import('./painel.js')).painel();
}
addEventListener('hashchange', rota); conta(); rota();
if (!api.teste && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
