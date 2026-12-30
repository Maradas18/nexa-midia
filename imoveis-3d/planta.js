// Regras da planta, sem 3D: paredes, portas, janelas e caminho do tour.
// Cômodo: { n: nome, t: tipo, x, y, l, p }  em metros; y = 0 é o fundo da casa e a frente fica embaixo do desenho.
// Cômodo com canto cortado leva pts: [[x, y], ...]. alt = altura da platibanda dele, em metros.
// Vão: { k: porta|entrada|aberto|vidro|janela|basc, dir: 'h'|'v', c: posição da parede, m: centro, l: largura }
export const TIPOS = { sala: 'Sala', cozinha: 'Cozinha', quarto: 'Quarto', suite: 'Suíte', banheiro: 'Banheiro', corredor: 'Corredor', lavanderia: 'Lavanderia', garagem: 'Garagem', varanda: 'Varanda', gourmet: 'Área gourmet', escritorio: 'Escritório', outro: 'Outro' };
export const VAOS = { porta: 'Porta', entrada: 'Porta de entrada', aberto: 'Passagem aberta', vidro: 'Porta de vidro', janela: 'Janela', basc: 'Janela pequena', livre: 'Sem parede' };
export const cantos = (c) => c.pts || [[c.x, c.y], [c.x + c.l, c.y], [c.x + c.l, c.y + c.p], [c.x, c.y + c.p]];
export const caixa = (c) => { if (c.pts) { const xs = c.pts.map(q => q[0]), ys = c.pts.map(q => q[1]); c.x = Math.min(...xs); c.y = Math.min(...ys); c.l = r2(Math.max(...xs) - c.x); c.p = r2(Math.max(...ys) - c.y); } return c; };
const r2 = (n) => Math.round(n * 100) / 100, TOL = .13;

// junta bordas quase iguais, para paredes vizinhas virarem uma só
export function encaixar(comodos) {
  if (comodos.some(c => c.pts)) return comodos.map(c => caixa({ ...c })); // planta com medidas exatas
  const cs = comodos.map(c => ({ ...c, x2: c.x + c.l, y2: c.y + c.p }));
  for (const [a, b] of [['x', 'x2'], ['y', 'y2']]) {
    const v = cs.flatMap((c, i) => [[c[a], i, a], [c[b], i, b]]).sort((m, n) => m[0] - n[0]);
    let g = [v[0]]; const fecha = () => { const m = r2(g.reduce((s, q) => s + q[0], 0) / g.length); g.forEach(q => { cs[q[1]][q[2]] = m; }); };
    for (const q of v.slice(1)) { if (q[0] - g[0][0] <= TOL * 1.6) g.push(q); else { fecha(); g = [q]; } } fecha();
  }
  return cs.map(({ x2, y2, ...c }) => ({ ...c, l: r2(x2 - c.x), p: r2(y2 - c.y) })).filter(c => c.l > .3 && c.p > .3);
}
export const limites = (cs) => ({ x0: Math.min(...cs.map(c => c.x)), x1: Math.max(...cs.map(c => c.x + c.l)), y0: Math.min(...cs.map(c => c.y)), y1: Math.max(...cs.map(c => c.y + c.p)) });
const acha = (cs, x, y) => cs.findIndex(c => { if (!(x > c.x && x < c.x + c.l && y > c.y && y < c.y + c.p)) return false; if (!c.pts) return true; let d = false; for (let i = 0, j = c.pts.length - 1; i < c.pts.length; j = i++) { const [x1, y1] = c.pts[i], [x2, y2] = c.pts[j]; if ((y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1) d = !d; } return d; });
const bordas = (cs) => cs.flatMap(c => cantos(c).map((q, i, t) => [q, t[(i + 1) % t.length]]));

// trechos de parede com o cômodo de cada lado (-1 = lado de fora). lado A = menor coordenada
export function trechos(cs) {
  const saida = [], B0 = bordas(cs), k3 = (n) => Math.round(n * 1000) / 1000;
  for (const dir of ['h', 'v']) {
    const c0 = dir === 'h' ? 1 : 0, a0 = 1 - c0, retas = B0.filter(([p, q]) => Math.abs(p[c0] - q[c0]) < .002);
    const linhas = [...new Set(retas.map(b => k3(b[0][c0])))].sort((m, n) => m - n), cortes = [...new Set(B0.map(b => k3(b[0][a0])))].sort((m, n) => m - n);
    for (const c of linhas) {
      let at = null;
      for (let i = 0; i < cortes.length - 1; i++) {
        const i0 = cortes[i], i1 = cortes[i + 1], m = (i0 + i1) / 2; if (!retas.some(([p, q]) => Math.abs(p[c0] - c) < .003 && m > Math.min(p[a0], q[a0]) && m < Math.max(p[a0], q[a0]))) { at = null; continue; }
        const A = dir === 'h' ? acha(cs, m, c - .05) : acha(cs, c - .05, m), B = dir === 'h' ? acha(cs, m, c + .05) : acha(cs, c + .05, m);
        if (A === B) { at = null; continue; }
        if (at && at.A === A && at.B === B) at.b = i1; else saida.push(at = { dir, c, a: i0, b: i1, A, B });
      }
    }
  }
  const vistas = new Set(); // paredes na diagonal
  for (let [p, q] of B0) { if (Math.abs(p[0] - q[0]) < .002 || Math.abs(p[1] - q[1]) < .002) continue; if (p[0] > q[0]) [p, q] = [q, p]; const id = [...p, ...q].map(k3).join(); if (vistas.has(id)) continue; vistas.add(id); const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / l * .1, (q[0] - p[0]) / l * .1], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; saida.push({ dir: 'd', x1: p[0], y1: p[1], x2: q[0], y2: q[1], a: 0, b: l, A: acha(cs, mx - n[0], my - n[1]), B: acha(cs, mx + n[0], my + n[1]) }); }
  return saida;
}

const PESO = { corredor: 6, sala: 5, cozinha: 4, gourmet: 3.5, varanda: 2.4, garagem: 2, lavanderia: 1.6, escritorio: 1, quarto: .8, suite: .8, outro: 1, banheiro: 0 };
const social = ['sala', 'cozinha', 'gourmet', 'corredor'];
export function vaosAutomaticos(cs) {
  const T = trechos(cs), lim = limites(cs), vaos = [], usados = new Map();
  const poe = (t, k, l, onde = .5) => { const q = usados.get(t) || []; usados.set(t, q); l = Math.min(l, t.b - t.a - .3); if (l < .45) return false;
    const livre = [onde, .5, .25, .75, .15, .85].map(f => t.a + .15 + l / 2 + (t.b - t.a - .3 - l) * f).find(m => q.every(v => Math.abs(v.m - m) > (v.l + l) / 2 + .12)); if (livre == null) return false;
    const v = { k, dir: t.dir, c: t.c, m: r2(livre), l: r2(l), ...(t.dir === 'd' ? { x1: t.x1, y1: t.y1, x2: t.x2, y2: t.y2 } : {}) }; q.push(v); vaos.push(v); return true; };
  // portas de dentro: começa na sala e vai ligando cada cômodo ao vizinho mais natural
  let ini = cs.findIndex(c => c.t === 'sala'); if (ini < 0) ini = cs.findIndex(c => c.t === 'corredor'); if (ini < 0) ini = 0;
  const ok = new Set([ini]);
  while (ok.size < cs.length) {
    let melhor = null;
    for (const t of T) { if (t.A < 0 || t.B < 0 || t.b - t.a < .8 || ok.has(t.A) === ok.has(t.B)) continue;
      const pai = ok.has(t.A) ? t.A : t.B, fi = pai === t.A ? t.B : t.A, p = cs[pai].t, f = cs[fi].t;
      let n = PESO[p] ?? 1; if (f === 'banheiro' && p === 'suite') n = /su[ií]te/i.test(cs[fi].n) ? 9 : 1.2; if (f === 'banheiro' && /su[ií]te/i.test(cs[fi].n) && p !== 'suite') n = -1; if (social.includes(f)) n += 3; n += Math.min(1, (t.b - t.a) / 6);
      if (!melhor || n > melhor.n) melhor = { n, t, p, f, fi }; }
    if (!melhor) break; ok.add(melhor.fi);
    const { t, p, f } = melhor, amplo = social.includes(p) && social.includes(f), fora = ['varanda', 'gourmet'];
    poe(t, amplo ? 'aberto' : fora.includes(p) !== fora.includes(f) ? 'vidro' : p === 'garagem' || f === 'garagem' ? 'entrada' : 'porta', amplo ? Math.min(2.4, (t.b - t.a) * .7) : fora.includes(p) !== fora.includes(f) ? 1.8 : p === 'garagem' || f === 'garagem' ? .95 : f === 'banheiro' ? .7 : .8, f === 'banheiro' || f === 'quarto' || f === 'suite' ? .1 : .5);
  }
  // lado de fora
  const ext = T.filter(t => (t.A < 0) !== (t.B < 0)), dono = (t) => t.A < 0 ? t.B : t.A, frente = (t) => t.dir === 'h' && t.A >= 0 && t.B < 0, fundo = (t) => t.dir === 'h' && t.A < 0;
  let entrada = vaos.some(v => v.k === 'entrada');
  cs.forEach((c, i) => {
    const m = ext.filter(t => dono(t) === i).sort((a, b) => (b.b - b.a) - (a.b - a.a)); if (!m.length) return;
    const naFrente = m.find(t => frente(t) && t.b - t.a > 1.2), noFundo = m.find(t => fundo(t) && t.b - t.a > 1.2);
    if (c.t === 'garagem') return void poe(naFrente || m[0], 'aberto', 99);
    if (c.t === 'varanda') return void m.forEach(t => poe(t, 'aberto', 99));
    if (c.t === 'banheiro') return void poe(m[0], 'basc', .6);
    if (c.t === 'corredor' && !naFrente && !noFundo) return;
    if (naFrente && !entrada && social.includes(c.t)) entrada = poe(naFrente, 'entrada', .95, .1);
    if (noFundo && ['cozinha', 'lavanderia', 'gourmet'].includes(c.t)) return void poe(noFundo, 'vidro', 1.8);
    poe(naFrente || m[0], 'janela', c.t === 'sala' ? 1.8 : 1.4);
  });
  if (!entrada) { const t = ext.filter(frente).sort((a, b) => (PESO[cs[dono(b)].t] ?? 1) - (PESO[cs[dono(a)].t] ?? 1))[0] || ext[0]; if (t && cs[dono(t)].t !== 'garagem') poe(t, 'entrada', .95, .1); }
  return vaos;
}
// cômodos dos dois lados de um vão
const naDiag = (v, m, n) => { const l = Math.hypot(v.x2 - v.x1, v.y2 - v.y1), ux = (v.x2 - v.x1) / l, uy = (v.y2 - v.y1) / l; return [v.x1 + ux * m - uy * n, v.y1 + uy * m + ux * n]; };
export function lados(cs, v) { const e = .12; if (v.dir === 'd') return [acha(cs, ...naDiag(v, v.m, -e)), acha(cs, ...naDiag(v, v.m, e))]; return v.dir === 'h' ? [acha(cs, v.m, v.c - e), acha(cs, v.m, v.c + e)] : [acha(cs, v.c - e, v.m), acha(cs, v.c + e, v.m)]; }

export const centro = (c) => c.pts ? [c.pts.reduce((s, q) => s + q[0], 0) / c.pts.length, c.pts.reduce((s, q) => s + q[1], 0) / c.pts.length] : [c.x + c.l / 2, c.y + c.p / 2];
// caminho do tour: entra pela frente, visita os cômodos passando só pelas portas e termina vendo de cima
export function caminho(cs, vaos) {
  const lim = limites(cs), P = vaos.filter(v => !['janela', 'basc'].includes(v.k)).map(v => ({ v, l: lados(cs, v) })).filter(p => p.l[0] !== p.l[1]);
  const meio = (i) => centro(cs[i]);
  const travessia = (p, para) => { const s = p.l[1] === para ? 1 : -1, e = .5; if (p.v.dir === 'd') return [naDiag(p.v, p.v.m, -s * e), naDiag(p.v, p.v.m, s * e)]; return p.v.dir === 'h' ? [[p.v.m, p.v.c - s * e], [p.v.m, p.v.c + s * e]] : [[p.v.c - s * e, p.v.m], [p.v.c + s * e, p.v.m]]; };
  const deFora = P.filter(p => p.l.includes(-1)), n = (p) => (p.v.dir === 'h' && p.l[1] === -1 ? 10 : 0) + (p.v.k === 'entrada' ? 4 : 0) + (cs[p.l.find(i => i >= 0)].t === 'garagem' ? 2 : 0) + (cs[p.l.find(i => i >= 0)].t === 'varanda' ? 3 : 0);
  const porta = deFora.sort((a, b) => n(b) - n(a))[0], pts = []; // [x, y, altura, nome, olhar?]
  const add = (q, nome, alt = 1.6, olhar) => pts.push({ x: q[0], y: q[1], alt, nome, olhar });
  const ini = porta ? porta.l.find(i => i >= 0) : 0, cx = porta && porta.v.dir === 'h' ? porta.v.m : (lim.x0 + lim.x1) / 2;
  add([cx + 3.5, lim.y1 + 14], 'Chegando no imóvel', 5); add([cx, lim.y1 + 7], 'Chegando no imóvel', 2);
  if (porta) travessia(porta, ini).forEach(q => add(q, cs[ini].n));
  const visto = new Set([ini]);
  const visita = (i) => {
    const c = cs[i], filhos = P.map(p => ({ p, j: p.l[0] === i ? p.l[1] : p.l[1] === i ? p.l[0] : -1 })).filter(f => f.j >= 0 && !visto.has(f.j) && !['banheiro', 'garagem'].includes(cs[f.j].t)).sort((a, b) => (social.includes(cs[a.j].t) ? 1 : 0) - (social.includes(cs[b.j].t) ? 1 : 0));
    if (!['banheiro', 'corredor'].includes(c.t) || !filhos.length) { const [mx, my] = meio(i), u = pts[pts.length - 1]; if (Math.min(c.l, c.p) > 1.8) add([u.x + (mx - u.x) * .6, u.y + (my - u.y) * .6], c.n, 1.6, 'gira'); }
    else add(meio(i), c.n);
    for (const f of filhos) { if (visto.has(f.j)) continue; visto.add(f.j); const t = travessia(f.p, f.j); t.forEach((q, k) => add(q, k ? cs[f.j].n : c.n)); visita(f.j); if ([...cs.keys()].some(k => !visto.has(k) && !['banheiro', 'garagem'].includes(cs[k].t))) { add(t[1], cs[f.j].n); add(t[0], c.n); } }
  };
  visita(ini);
  return { pts, lim };
}
