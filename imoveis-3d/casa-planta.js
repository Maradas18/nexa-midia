// Monta a casa em 3D a partir da planta. Devolve os mesmos controles da casa do Pioneiro (casa.js).
import * as THREE from 'three';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { textura } from './casa.js';
import { contato, arte, real, parede as paredeR, copa, folhagem, espalha, gramado, fazCarro, fazContato, rnd } from './real.js';
import { acervo } from './moveis.js';
import { decora, luzesTeto } from './decora.js';
import { FACHADAS } from './fachadas.js';
import { encaixar, limites, trechos, vaosAutomaticos, caminho, lados, cantos, centro } from './planta.js';

const cubo = new THREE.BoxGeometry(1, 1, 1), S = THREE.MathUtils.smoothstep;
const cor = (c, r = .85, m = 0, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...extra });

export function criarCasaPlanta(planta, { apto = false } = {}) {
  const cs = encaixar(planta.comodos), vaos = planta.vaos?.length ? planta.vaos : vaosAutomaticos(cs), lim = limites(cs), T = trechos(cs);
  const W = lim.x1 - lim.x0, P = lim.y1 - lim.y0, recuo = apto ? 0 : planta.recuo ?? 4.5;
  const L = apto ? W + 1 : Math.max(planta.lote?.l || 0, W + (planta.afasta == null ? 1.2 : .2)), F = apto ? P + 1 : Math.max(planta.lote?.p || 0, recuo + P + 3), ox = -L / 2 + (planta.afasta == null || apto ? (L - W) / 2 : planta.afasta) - lim.x0;
  const X = (x) => x + ox, D = (y) => recuo + (lim.y1 - y); // y do desenho -> profundidade a partir da rua
  const Z = (y) => -D(y), H = planta.pe || 3, dH = H - 3, aguas = planta.aguas || [];
  const [c1, c2] = FACHADAS[planta.fachada?.cores] || FACHADAS.claro, telhaCer = !apto && planta.fachada?.telhado === 'ceramica';
  const grupo = new THREE.Group(), u = { tij: { value: 0 }, reb: { value: 0 }, corte: { value: 0 } };
  const parede = (c) => paredeR(c, u);
  const corI = (c, r = .85, m = 0, ex = {}) => real({ color: c, roughness: r, metalness: m, ...ex }, { ao: 4 });
  const M = { par: parede(c1), det: parede(c2), muro: parede(c1), preto: corI('#17181A', .4, .5), porta: real({ color: '#8A5234', mapa: 'veio', roughness: .5 }, { m: 1.5, gira: true, ao: 4 }), madeira: real({ color: '#C08F5C', mapa: 'veio', roughness: .5 }, { m: 1.5, gira: true, ao: 4 }), movel: real({ color: '#CFA57A', mapa: 'veio', roughness: .55 }, { m: 1.5, ao: 4 }), granito: corI('#1D1E20', .18, .1), branco: corI('#F7F6F3', .4), armario: corI('#EFECE6', .35), inox: corI('#C6C9CC', .36, .3), ferro: corI('#26282A', .6, .4), tela: cor('#08090B', .08, .3), espelho: cor('#DDE4E8', .03, 1), rufo: cor('#C4C7CA', .45, .5), laje: real({ color: '#F6F5F2', roughness: .95, emissive: '#FFF3E4', emissiveIntensity: 0 }, { ao: 3 }), telha: real({ mapa: 'telha', relevo: 'telha_n', roughness: .9, shadowSide: THREE.FrontSide }, { m: 1.06 }), barro: real({ mapa: 'barro', relevo: 'barro_n', roughness: .85 }, { m: 1 }), concreto: real({ mapa: 'concreto', relevo: 'concreto_n', forca: .6, roughness: .9 }, { m: 2.4, ao: 1 }), paver: real({ color: '#C9C4BA', mapa: 'concreto', relevo: 'concreto_n', forca: .5, roughness: .9 }, { m: 1.7, ao: 1 }),
    vidro: cor('#8FA3AE', .03, 1, { transparent: true, opacity: .5, depthWrite: false, emissive: '#FFB765', emissiveIntensity: 0 }), box: cor('#BFD6DE', .05, .1, { transparent: true, opacity: .3, depthWrite: false }),
    led: cor('#FFF3DC', .5, 0, { emissive: '#FFC56B', emissiveIntensity: .9 }), tecido: real({ color: '#7D8794', relevo: 'tecido_n', roughness: .97 }, { m: .22, ao: 4 }), claro: real({ color: '#E3DED4', relevo: 'tecido_n', forca: .5, roughness: .95 }, { m: .22, ao: 4 }), tapete: real({ color: '#CFC7B8', relevo: 'tecido_n', forca: 1.6, roughness: 1 }, { m: .35, ao: 4 }), azul: real({ color: '#5E7391', relevo: 'tecido_n', forca: .7, roughness: .95 }, { m: .2, ao: 4 }), cortina: corI('#F2EEE6', .95, 0, { side: THREE.DoubleSide }), terra: real({ mapa: 'terra', roughness: 1 }, { m: 3 }), areia: real({ color: '#D9BC86', relevo: 'concreto_n', roughness: 1 }), grama: real({ mapa: 'grama', roughness: 1 }, { m: 1.9, ao: 1 }), brita: real({ mapa: 'brita', roughness: .95 }, { m: 1.1, ao: 1 }), folha: folhagem('#e6f0d0') };
  M.cupula = cor('#1B1C1E', .5, .3, { side: THREE.DoubleSide }); M.abajur = cor('#F3E7D2', .9, 0, { emissive: '#FFCE8A', emissiveIntensity: .25, side: THREE.DoubleSide }); M.cimento = real({ color: '#B4B1AB', mapa: 'concreto', relevo: 'concreto_n', forca: .25, roughness: .38 }, { m: 3, ao: 1 });
  M.piso = real({ mapa: 'porcelanato', relevo: 'porcelanato_n', forca: .4, roughness: .2 }, { m: 1.8, ao: 1 });
  M.taco = real({ mapa: 'piso_madeira', relevo: 'piso_madeira_n', forca: .4, roughness: .42 }, { m: 1.2, ao: 1 });

  const partes = { casa: [], muro: [] };
  function bloco(x0, x1, y0, y1, d0, d1, mat, pai = grupo, corte) { const m = new THREE.Mesh(cubo, mat); m.scale.set(x1 - x0, y1 - y0, d1 - d0); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, -(d0 + d1) / 2); m.castShadow = mat !== M.vidro && mat !== M.box; m.receiveShadow = true; pai.add(m); if (corte) partes[corte].push({ m, y0, y1 }); return m; }
  const macio = (l, a, p, x, y, d, mat, pai, r = .06) => { const m = new THREE.Mesh(new RoundedBoxGeometry(l, a, p, 2, Math.min(r, l / 2.1, a / 2.1, p / 2.1)), mat); m.position.set(x, y + a / 2, -d); m.castShadow = m.receiveShadow = true; pai.add(m); return m; };
  const piso = (x0, x1, d0, d1, y, mat, pai) => { const g = new THREE.PlaneGeometry(x1 - x0, d1 - d0).rotateX(-Math.PI / 2), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0), uv.getY(i) * (d1 - d0)); const m = new THREE.Mesh(g, mat); m.position.set((x0 + x1) / 2, y, -(d0 + d1) / 2); m.receiveShadow = true; pai.add(m); };

  // ---------- pisos
  const patio = new THREE.Group(), fund = new THREE.Group(), ceram = new THREE.Group(), esq = new THREE.Group(), moveis = new THREE.Group(), decor = new THREE.Group(), telhado = new THREE.Group(), frente = new THREE.Group(), canteiro = new THREE.Group(), carro = new THREE.Group(), jardim = new THREE.Group();
  const topo = new THREE.Group(); topo.position.y = dH; telhado.add(topo); // topo sobe junto com o pé-direito
  patio.add(jardim); moveis.add(decor); grupo.add(patio, fund, ceram, esq, moveis, telhado, frente, canteiro);
  let canto = null; const terra = new THREE.Group(); grupo.add(terra);
  if (apto) grupo.userData.laje = bloco(X(lim.x0) - .6, X(lim.x1) + .6, -.5, .02, D(lim.y1) - .6, D(lim.y0) + .6, cor('#3A4254', .8));
  else {
    piso(-L / 2, L / 2, 0, F, .03, M.terra, terra); piso(-L / 2, L / 2, 0, F, .04, M.grama, patio);
    const gar = cs.find(c => c.t === 'garagem'), vg = planta.vaga, g0 = gar ? X(gar.x) : -L / 2 + (vg ? vg.x : .4), g1 = gar ? X(gar.x + gar.l) : g0 + (vg ? vg.l : 3); piso(g0, g1, .1, recuo + (gar ? D(gar.y + gar.p) - recuo : 0), .06, M.concreto, patio);
    const e = vaos.find(v => v.k === 'entrada' && v.dir === 'h'); if (e && lados(cs, e)[1] < 0) piso(X(e.m) - .6, X(e.m) + .6, .1, D(e.c), .06, M.paver, patio); canto = [g0, g1, e ? X(e.m) : 1e3];
    piso(-L / 2, L / 2, recuo + P, F, .05, M.brita, patio);
  }
  const chapa = (c, y, mat, pai, alt) => { const s = new THREE.Shape(cantos(c).map(q => new THREE.Vector2(X(q[0]), D(q[1])))), g = alt ? new THREE.ExtrudeGeometry(s, { depth: alt, bevelEnabled: false }) : new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, mat); m.position.y = y; m.receiveShadow = true; m.castShadow = !!alt; pai.add(m); };
  for (const c of cs) { if (c.pts) { chapa(c, 0, M.concreto, fund, .12); chapa(c, .13, ['quarto', 'suite', 'escritorio'].includes(c.t) ? M.taco : M.piso, ceram); continue; } const x0 = X(c.x), x1 = X(c.x + c.l), d0 = D(c.y + c.p), d1 = D(c.y); bloco(x0 - .08, x1 + .08, 0, .12, d0 - .08, d1 + .08, M.concreto, fund); piso(x0, x1, d0, d1, .13, ['quarto', 'suite', 'escritorio'].includes(c.t) ? M.taco : M.piso, ceram); }

  // ---------- paredes com os vãos descontados
  const E = .15, ALT = { porta: [0, 2.1], entrada: [0, 2.2], aberto: [0, 2.55], vidro: [0, 2.35], janela: [1, 2.15], basc: [1.6, 2.15], livre: [0, H] }, altV = (v) => [v.z0 ?? ALT[v.k][0], v.z1 ?? ALT[v.k][1]], corP = {}, paredeCor = (c) => corP[c] ||= parede(c);
  const diag = (t) => { const g = new THREE.Group(); g.position.set(X(t.x1), 0, Z(t.y1)); g.rotation.y = -Math.atan2(t.y2 - t.y1, t.x2 - t.x1); return g; };
  // altura do telhado inclinado em um ponto (0 = sem telhado inclinado ali)
  const teto = (x, y) => aguas.reduce((h, g) => g.parede !== false && x >= g.x0 && x <= g.x1 && y >= g.y0 && y <= g.y1 ? Math.max(h, g.z0 + (g.z1 - g.z0) * (y - g.y0) / (g.y1 - g.y0)) : h, 0);
  const jogo = {}; for (const t of T) { if (t.dir === 'd') continue; const k = t.dir + t.c; (jogo[k] ||= []).push(t); }
  for (const k in jogo) {
    const dir = k[0], c = jogo[k][0].c, vs = vaos.filter(v => v.dir === dir && Math.abs(v.c - c) < .02);
    for (const t of jogo[k]) {
      const ext = t.A < 0 || t.B < 0, nafrente = dir === 'h' && t.B < 0, mat = nafrente && cs[t.A]?.cor ? paredeCor(cs[t.A].cor) : nafrente && ['garagem', 'varanda'].includes(cs[t.A]?.t) ? M.det : M.par;
      const poe = (i, f, y0, y1) => { if (f - i < .01 || y1 - y0 < .01) return; const a = i - (Math.abs(i - t.a) < .001 ? E / 2 : 0), b = f + (Math.abs(f - t.b) < .001 ? E / 2 : 0); dir === 'h' ? bloco(X(a) - .004, X(b) + .004, y0, y1 + (y1 === H ? .002 : 0), D(c) - E / 2 - .004, D(c) + E / 2 + .004, mat, grupo, 'casa') : bloco(X(c) - E / 2, X(c) + E / 2, y0, y1, D(b), D(a), mat, grupo, 'casa'); };
      const roda = (i, f) => { if (f - i < .08) return; for (const s of [-1, 1]) { const q = s < 0 ? t.B : t.A; if (q < 0 || cs[q].t === 'lavanderia') continue; const e0 = E / 2 + .004, e1 = E / 2 + .016; // A fica do lado de menor x/y
        dir === 'h' ? bloco(X(i), X(f), .13, .2, D(c) + (s > 0 ? e0 : -e1), D(c) + (s > 0 ? e1 : -e0), M.branco, esq, 'casa') : bloco(X(c) + (s > 0 ? -e1 : e0), X(c) + (s > 0 ? -e0 : e1), .13, .2, D(f), D(i), M.branco, esq, 'casa'); } };
      let at = t.a; const meus = vs.filter(v => v.m > t.a && v.m < t.b).sort((a, b) => a.m - b.m);
      for (const v of meus) { const i = Math.max(t.a, v.m - v.l / 2), f = Math.min(t.b, v.m + v.l / 2), [y0, y1] = altV(v); poe(at, i, 0, H); roda(at, i); if (y0) roda(i, f); poe(i, f, 0, y0); poe(i, f, y1, H); at = f; }
      poe(at, t.b, 0, H); roda(at, t.b);
      if (aguas.length) { if (ext) sobe(t, dir, c); continue; }
      const hA = cs[t.A]?.alt || 0, hB = cs[t.B]?.alt || 0;
      if (hA || hB) { const h = Math.max(hA, hB); if (hA !== hB || ext) { const dono = cs[hA >= hB ? t.A : t.B], mt = nafrente && dono.cor ? paredeCor(dono.cor) : M.par, a = t.a - E / 2 - .004, b = t.b + E / 2 + .004; dir === 'h' ? bloco(X(a), X(b), H, h, D(c) - E / 2 - .004, D(c) + E / 2 + .004, mt, telhado) : bloco(X(c) - E / 2, X(c) + E / 2, H, h, D(b), D(a), mt, telhado); const r = E / 2 + .025; dir === 'h' ? bloco(X(a) - .02, X(b) + .02, h, h + .03, D(c) - r, D(c) + r, M.rufo, telhado) : bloco(X(c) - r, X(c) + r, h, h + .03, D(b) - .02, D(a) + .02, M.rufo, telhado); } continue; }
      if (ext && !telhaCer) { const a = t.a - E / 2, b = t.b + E / 2; dir === 'h' ? (bloco(X(a), X(b), H, 3.75, D(c) - E / 2, D(c) + E / 2, M.par, telhado), bloco(X(a) - .03, X(b) + .03, 3.75, 3.87, D(c) - .13, D(c) + .13, M.det, telhado)) : (bloco(X(c) - E / 2, X(c) + E / 2, H, 3.75, D(b), D(a), M.par, telhado), bloco(X(c) - .13, X(c) + .13, 3.75, 3.87, D(b) - .03, D(a) + .03, M.det, telhado)); }
    }
  }
  for (const t of T.filter(q => q.dir === 'd')) { // paredes na diagonal
    const g = diag(t), poe = (i, f, y0, y1) => { if (f - i > .01 && y1 - y0 > .01) bloco(i, f, y0, y1, -E / 2, E / 2, M.par, g, 'casa'); }; grupo.add(g); let at = -.03;
    for (const v of vaos.filter(v => v.dir === 'd' && Math.abs(v.x1 - t.x1) + Math.abs(v.y1 - t.y1) + Math.abs(v.x2 - t.x2) + Math.abs(v.y2 - t.y2) < .05).sort((a, b) => a.m - b.m)) { const i = Math.max(0, v.m - v.l / 2), f = Math.min(t.b, v.m + v.l / 2), [y0, y1] = altV(v); poe(at, i, 0, H); poe(i, f, 0, y0); poe(i, f, y1, H); at = f; }
    poe(at, t.b + .03, 0, H); const h = Math.max(cs[t.A]?.alt || 0, cs[t.B]?.alt || 0), ext = t.A < 0 || t.B < 0;
    if (ext && h) { const k = diag(t); telhado.add(k); bloco(-.03, t.b + .03, H, h, -E / 2, E / 2, M.par, k); } else if (ext && aguas.length) sobe(t, 'd'); else if (ext && !telhaCer) { const k = diag(t); telhado.add(k); bloco(-.03, t.b + .03, H, 3.75 + dH, -E / 2, E / 2, M.par, k); }
  }
  // completa a parede de fora até encostar no telhado inclinado
  function sobe(t, dir, c) {
    const dono = cs[t.A < 0 ? t.B : t.A], [cx, cy] = centro(dono), p = dir === 'h' ? [[t.a, c], [t.b, c]] : dir === 'v' ? [[c, t.a], [c, t.b]] : [[t.x1, t.y1], [t.x2, t.y2]], N = 12, pt = [];
    for (let i = 0; i <= N; i++) { const x = p[0][0] + (p[1][0] - p[0][0]) * i / N, y = p[0][1] + (p[1][1] - p[0][1]) * i / N, d = Math.hypot(cx - x, cy - y), ix = x + (cx - x) / d * .06, iy = y + (cy - y) / d * .06; pt.push([i / N * (t.b - t.a), Math.max(H, teto(ix, iy) - .07)]); }
    const s = new THREE.Shape([new THREE.Vector2(-.07, H), ...pt.map((q, i) => new THREE.Vector2(q[0] + (i ? i === N ? .07 : 0 : -.07), q[1])), new THREE.Vector2(t.b - t.a + .07, H)]), g = new THREE.ExtrudeGeometry(s, { depth: E, bevelEnabled: false }); g.translate(0, 0, -E / 2);
    const k = new THREE.Group(), m = new THREE.Mesh(g, dir === 'h' && t.B < 0 && dono.cor ? paredeCor(dono.cor) : M.par); k.position.set(X(p[0][0]), 0, Z(p[0][1])); k.rotation.y = -Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]); m.castShadow = m.receiveShadow = true; k.add(m); telhado.add(k);
  }
  const mTelha = planta.fachada?.corTelha ? real({ color: planta.fachada.corTelha, relevo: 'telha_n', roughness: .7 }, { m: 1.06 }) : cor('#fff', .85, 0, { map: textura(64, (g, n) => { g.fillStyle = planta.fachada?.corTelha || '#8A8D92'; g.fillRect(0, 0, n, n); g.fillStyle = 'rgba(0,0,0,.28)'; for (let i = 0; i < 4; i++) g.fillRect(i * 16, 0, 4, n); }, 1, 1) });
  for (const g of aguas) { const dy = g.y1 - g.y0, dz = g.z1 - g.z0, l = Math.hypot(dy, dz), geo = new THREE.BoxGeometry(g.x1 - g.x0, .09, l), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (g.x1 - g.x0) * 1.1); const m = new THREE.Mesh(geo, mTelha); m.position.set(X((g.x0 + g.x1) / 2), (g.z0 + g.z1) / 2, Z((g.y0 + g.y1) / 2)); m.rotation.x = -Math.atan2(dz, dy); m.castShadow = m.receiveShadow = true; telhado.add(m); }
  // volumes avulsos: torre, moldura, marquise, bancada
  for (const v of planta.volumes || []) { if (v.mat === 'guarda') { bloco(X(v.x0), X(v.x1), .12, 1.12, D(v.y1), D(v.y0), M.vidro, esq, 'casa'); bloco(X(v.x0), X(v.x1), 1.12, 1.17, D(v.y1) - .015, D(v.y0) + .015, M.preto, esq, 'casa'); continue; } const mat = v.mat === 'granito' ? M.granito : v.mat === 'telha' ? mTelha : paredeCor(v.cor || c2); bloco(X(v.x0), X(v.x1), v.z0, v.z1, D(v.y1), D(v.y0), mat, v.dentro ? esq : v.fixo ? grupo : telhado, v.dentro || v.fixo ? 'casa' : undefined); }

  // ---------- portas e janelas
  const portas = [], folhas = [], pano = [];
  for (const v of vaos) {
    const [y0, y1] = altV(v), a = v.m - v.l / 2, b = v.m + v.l / 2, dg = v.dir === 'd' && diag(v), ret = (i, f, yy0, yy1, e, mat, pai = esq) => dg ? bloco(i, f, yy0, yy1, -e, e, mat, pai === esq ? dg : (dg.add(pai), pai), 'casa') : v.dir === 'h' ? bloco(X(i), X(f), yy0, yy1, D(v.c) - e, D(v.c) + e, mat, pai, 'casa') : bloco(X(v.c) - e, X(v.c) + e, yy0, yy1, D(f), D(i), mat, pai, 'casa');
    if (v.k === 'aberto' || v.k === 'livre') continue; if (dg) esq.add(dg);
    if (['janela', 'basc', 'vidro'].includes(v.k)) {
      const n = v.k === 'basc' ? 1 : v.l > 1.5 ? 4 : 2, abre = v.k === 'vidro', cam = new THREE.Group(); esq.add(cam);
      for (let i = 0; i < n; i++) { const p = a + v.l * i / n, q = a + v.l * (i + 1) / n, pai = abre && i > 0 && i < n - 1 || (abre && n === 2 && i) ? cam : esq; ret(p, q, y0, y1, .012, M.vidro, pai); ret(p, p + .04, y0, y1, .035, M.preto, pai); }
      ret(b - .04, b, y0, y1, .035, M.preto); ret(a, b, y1 - .045, y1, .04, M.preto); if (y0) ret(a, b, y0, y0 + .045, .04, M.preto); if (abre) portas.push({ some: cam });
      if (y0) ret(a - .03, b + .03, y0 - .03, y0 + .002, E / 2 + .035, M.granito);
      const [vA, vB] = lados(cs, v), dono = cs[vA < 0 ? vB : vA]; if (y0 && v.k === 'janela' && !dg && (vA < 0 || vB < 0) && ['quarto', 'suite', 'sala', 'escritorio'].includes(dono?.t)) { const dd = vA < 0 ? -1 : 1, l = v.l * .3; // dd: para dentro
        if (acervo.ok) { pano.push([v, dd, a, b, l, y1]); continue; }
        for (const m of [a + l / 2 - .12, b - l / 2 + .12]) { const w = l + .1, g = new THREE.PlaneGeometry(1, 1, 40, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * w * 62) * .022 + Math.sin(p.getX(i) * 9) * .01); g.computeVertexNormals(); const c = new THREE.Mesh(g, M.cortina); c.scale.set(w, 1, 1); if (v.dir === 'h') c.position.set(X(m), 0, -D(v.c) - dd * .15); else { c.rotation.y = Math.PI / 2; c.position.set(X(v.c) - dd * .15, 0, -D(m)); } c.castShadow = c.receiveShadow = true; moveis.add(c); partes.casa.push({ m: c, y0: .17, y1: y1 + .2 }); } }
      continue;
    }
    const piv = new THREE.Group(), ent = v.k === 'entrada'; (dg || esq).add(piv); piv.userData.porta = true; dg ? piv.position.set(a, 0, 0) : piv.position.set(v.dir === 'h' ? X(a) : X(v.c), 0, -(v.dir === 'h' ? D(v.c) : D(b))); const hz = v.dir !== 'v';
    bloco(hz ? 0 : -.02, hz ? v.l : .02, 0, y1, hz ? -.02 : 0, hz ? .02 : v.l, ent ? M.porta : M.madeira, piv, 'casa');
    for (const s of [-1, 1]) { const k0 = s < 0 ? -.075 : .02, k1 = s < 0 ? -.02 : .075, h0 = ent ? .75 : 1.0, h1 = ent ? 1.45 : 1.025, i = ent ? v.l - .12 : v.l - .2, f = ent ? v.l - .09 : v.l - .07; hz ? bloco(i, f, h0, h1, k0, k1, M.rufo, piv, 'casa') : bloco(k0, k1, h0, h1, i, f, M.rufo, piv, 'casa'); }
    if (!dg) { const w = .055, g = E / 2 + .02, mt = ent ? M.preto : M.branco; ret(a - w, a, .12, y1 + w, g, mt); ret(b, b + w, .12, y1 + w, g, mt); ret(a - w, b + w, y1, y1 + w, g, mt); }
    const [A] = lados(cs, v), s = v.dir === 'h' ? (A < 0 || cs[A]?.t === 'banheiro' ? -1 : 1) : 1; piv.rotation.y = ent ? 0 : 1.3 * (v.abre || s); if (ent) portas.push({ piv, s }); folhas.push({ piv, ab: ent ? 1.45 * s : piv.rotation.y, ent, x: v.dir === 'd' ? 0 : v.dir === 'h' ? X(v.m) : X(v.c), z: v.dir === 'd' ? 0 : v.dir === 'h' ? Z(v.c) : Z(v.m), l: v.l, dg: !!dg });
  }

  // ---------- telhado
  if (telhaCer) {
    const g = new THREE.BufferGeometry(), x0 = X(lim.x0) - .7, x1 = X(lim.x1) + .7, z0 = -(D(lim.y1) - .7), z1 = -(D(lim.y0) + .7), h = Math.min(2.6, Math.min(W, P) * .24), r = Math.min(x1 - x0, z0 - z1) / 2;
    const larg = x1 - x0 > z0 - z1, c = larg ? [[x0 + r, 0, (z0 + z1) / 2], [x1 - r, 0, (z0 + z1) / 2]] : [[(x0 + x1) / 2, 0, z0 - r], [(x0 + x1) / 2, 0, z1 + r]], A = [x0, 0, z0], B = [x1, 0, z0], C = [x1, 0, z1], Dd = [x0, 0, z1], e = [...c[0]], f = [...c[1]]; e[1] = f[1] = h;
    const tri = larg ? [[A, B, f], [A, f, e], [C, Dd, e], [C, e, f], [B, C, f], [Dd, A, e]] : [[A, B, e], [B, C, f], [B, f, e], [C, Dd, f], [Dd, A, e], [Dd, e, f]];
    g.setAttribute('position', new THREE.Float32BufferAttribute(tri.flat(2), 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, M.barro); m.position.y = 3.12; m.castShadow = m.receiveShadow = true; telhado.add(m); bloco(x0, x1, 3, 3.14, -z0, -z1, M.det, telhado);
  } else if (!aguas.length) for (const c of cs) if (c.pts) chapa(c, 3, M.telha, topo, .22); else bloco(X(c.x) - .07, X(c.x + c.l) + .07, 3, 3.22, D(c.y + c.p) - .07, D(c.y) + .07, M.telha, topo);
  for (const c of cs) { if (c.pts) { chapa(c, 2.97, M.laje, topo, .02); const [mx, my] = centro(c); bloco(X(mx) - .15, X(mx) + .15, 2.94, 2.968, D(my) - .15, D(my) + .15, M.led, topo); continue; } const x0 = X(c.x) + .06, x1 = X(c.x + c.l) - .06, d0 = D(c.y + c.p) + .06, d1 = D(c.y) - .06; bloco(x0, x1, 2.985, 3, d0, d1, M.laje, topo);
    if (c.t === 'sala' && x1 - x0 > 2 && d1 - d0 > 2) for (const [a, b, e, f] of [[x0 + .5, x1 - .5, d0 + .5, d0 + .58], [x0 + .5, x1 - .5, d1 - .58, d1 - .5], [x0 + .5, x0 + .58, d0 + .5, d1 - .5], [x1 - .58, x1 - .5, d0 + .5, d1 - .5]]) bloco(a, b, 2.95, 2.985, e, f, M.led, topo);
    else { const mx = (x0 + x1) / 2, md = (d0 + d1) / 2; bloco(mx - .15, mx + .15, 2.955, 2.985, md - .15, md + .15, M.led, topo); } }
  if (!apto && !telhaCer && !aguas.length && !cs.some(c => c.alt)) { const c = cs.reduce((a, b) => b.l * b.p > a.l * a.p ? b : a), x = X(c.x + c.l / 2), d = D(c.y + c.p / 2); bloco(x - .8, x + .8, 3.2, 4.5, d - .8, d + .8, M.det, telhado); }

  // ---------- muro e portão
  const portao = new THREE.Group(); frente.add(portao);
  if (!apto) {
    const mu = (...a) => bloco(...a, 'muro'), h = 2.4;
    mu(-L / 2, -L / 2 + .15, 0, 2.2, 0, F, M.muro, frente); mu(L / 2 - .15, L / 2, 0, 2.2, 0, F, M.muro, frente); mu(-L / 2, L / 2, 0, 2.2, F - .15, F, M.muro, frente);
    if (planta.fachada?.muro !== 'aberta') {
      const gar = cs.find(c => c.t === 'garagem'), g0 = Math.max(-L / 2 + .3, gar ? X(gar.x) : -L / 2 + .3), g1 = Math.min(L / 2 - 2, g0 + 3.2), s0 = g1 + .5, s1 = s0 + .95;
      mu(-L / 2, g0, 0, h, 0, .2, M.muro, frente); mu(g1, s0, 0, h + .3, -.05, .3, M.det, frente); mu(s1, Math.min(L / 2, s1 + .3), 0, h + .3, -.05, .3, M.det, frente); mu(s0, s1, h, h + .3, -.05, .3, M.det, frente); mu(Math.min(L / 2, s1 + .3), L / 2, 0, h, 0, .2, M.muro, frente);
      for (let i = 0; i < 14; i++) { mu(g0, g1, .06 + i * .165, .17 + i * .165, .06, .13, M.preto, portao); mu(s0, s1, .06 + i * .165, .17 + i * .165, .06, .13, M.preto, frente); }
      portao.userData.l = g1 - g0;
    }
  }

  // ---------- móveis por tipo de cômodo, encostados na parede mais livre
  const F0 = .13, deco = acervo.ok ? decora({ cs, vaos, X, D, H, M, moveis, decor, partes, teto: telhado }) : null;
  if (!deco) for (const c of cs) {
    const dx = c.ao || 0, q = { S: [c.x, c.x + c.l, 'h', c.y + c.p], N: [c.x, c.x + c.l, 'h', c.y], W: [c.y, c.y + c.p, 'v', c.x], E: [c.y, c.y + c.p, 'v', c.x + c.l] };
    const ocup = (s) => vaos.filter(v => v.dir === q[s][2] && Math.abs(v.c - q[s][3]) < .03 && v.m > q[s][0] && v.m < q[s][1]);
    const nota = (s) => (q[s][1] - q[s][0]) - ocup(s).reduce((n, v) => n + (['janela', 'basc'].includes(v.k) ? .4 : v.l + 1.2), 0), ord = Object.keys(q).sort((a, b) => nota(b) - nota(a));
    if (c.t === 'sala') { const v = [c.x + c.l - .45, c.y + .42]; macio(.3, .32, .3, X(v[0]), F0, D(v[1]), M.concreto, moveis, .05); espalha(copa(34, 1.1, .9), M.folha, [[X(v[0]), F0 + .72, -D(v[1]), .34, .42, .34, 1, '#b7cc94']], moveis); }
    // quadro na parede do lado s
    const quadro = (s, ao, l, a, y) => { const hv = q[s][2] === 'h', m = (q[s][0] + q[s][1]) / 2 + ao + dx, sn = s === 'N' || s === 'W' ? 1 : -1, g = new THREE.Group(), md = new THREE.Mesh(new THREE.BoxGeometry(l + .04, a + .04, .025), M.preto), ar = new THREE.Mesh(new THREE.PlaneGeometry(l, a), real({ color: '#fff', map: arte(cs.indexOf(c) * 3 + Math.round(ao * 10)), roughness: .6 }, { ao: 4, uv: true })); ar.position.z = .0135; g.add(md, ar); const k = .09; g.position.set(X(hv ? m : q[s][3] + sn * k), F0 + y, Z(hv ? q[s][3] + sn * k : m)); g.rotation.y = s === 'N' ? 0 : s === 'S' ? Math.PI : s === 'W' ? Math.PI / 2 : -Math.PI / 2; md.castShadow = true; decor.add(g); };
    const pendente = (x, d, y = 1.92) => { const cp = new THREE.Mesh(new THREE.CylinderGeometry(.06, .2, .2, 28, 1, true), M.cupula), f = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, 2.95 - y - .2, 6), M.preto), b = new THREE.Mesh(new THREE.SphereGeometry(.05, 14, 10), M.led); cp.position.set(x, y + .1, -d); b.position.set(x, y + .05, -d); f.position.set(x, (y + .2 + 2.95) / 2, -d); cp.castShadow = true; decor.add(cp, b, f); };
    // põe um móvel: lado, posição ao longo (metros a partir do meio), distância da parede, largura, altura, fundo
    const poe = (s, ao, dist, l, a, f, y, mat, r) => { const m = (q[s][0] + q[s][1]) / 2 + ao + dx, k = dist + f / 2 + .09, hv = q[s][2] === 'h', x = hv ? m : q[s][3] + (s === 'W' ? k : -k), yy = hv ? q[s][3] + (s === 'N' ? k : -k) : m; return macio(hv ? l : f, a, hv ? f : l, X(x), F0 + y, D(yy), mat, moveis, r); };
    const [mx0, frestas] = [0, (s, ao, dist, l, y, a, n) => { for (let i = 0; i <= n; i++) poe(s, ao - l / 2 + l * i / n, dist, .006, a, .004, y, M.preto, .001); for (let i = 0; i < n; i++) poe(s, ao - l / 2 + l * (i + (i % 2 ? .12 : .88)) / n, dist, .014, Math.min(.3, a * .4), .022, y + a * (a > 1 ? .4 : .55), M.rufo, .004); }];
    const geladeira = (s, ao) => { poe(s, ao, 0, .7, 1.8, .64, 0, M.inox, .025); poe(s, ao, .642, .69, .01, .004, 1.22, M.preto, .001); for (const [y, a] of [[.62, .5], [1.32, .3]]) poe(s, ao - .28, .645, .022, a, .035, y, M.preto, .008); };
    const fogao = (s, ao) => { poe(s, ao, 0, .6, .88, .58, 0, M.inox, .015); poe(s, ao, .01, .58, .012, .52, .88, M.preto, .004); poe(s, ao, .582, .48, .38, .008, .2, M.preto, .003); poe(s, ao, .59, .5, .022, .03, .64, M.rufo, .008); for (let i = -2; i < 3; i++) poe(s, ao + i * .095, .585, .036, .036, .025, .76, M.preto, .01); for (const i of [-.15, .15]) for (const k of [.1, .34]) poe(s, ao + i, k, .17, .02, .17, .89, M.ferro, .008); };
    const pia = (s, ao, l) => { poe(s, ao, .03, l, .1, .5, 0, M.preto, .005); poe(s, ao, 0, l, .77, .56, .09, M.armario, .008); frestas(s, ao, .56, l, .1, .75, Math.max(2, Math.round(l / .42))); poe(s, ao, 0, l + .02, .035, .6, .86, M.granito, .008); poe(s, ao, .13, .52, .012, .36, .89, M.inox, .005); poe(s, ao, .16, .44, .006, .3, .9, M.ferro, .004); poe(s, ao, .06, .028, .3, .028, .89, M.rufo, .01); poe(s, ao, .06, .028, .024, .2, 1.17, M.rufo, .01); };
    const A = c.lado || ord[0], op = { N: 'S', S: 'N', W: 'E', E: 'W' }[A], comp = q[A][1] - q[A][0], prof = ['N', 'S'].includes(A) ? c.p : c.l;
    if (Math.min(c.l, c.p) < 1.1) continue;
    if (c.t === 'quarto' || c.t === 'suite') { const l = c.t === 'suite' ? 1.6 : comp > 2.9 && prof > 2.9 ? 1.4 : .95; if (prof < 2.3) continue; poe(A, 0, 0, l + .1, 1, .08, 0, M.claro, .03); poe(A, 0, .08, l, .3, 1.95, 0, M.movel, .04); poe(A, 0, .1, l - .06, .22, 1.88, .3, M.branco, .1); poe(A, 0, .7, l - .02, .1, 1.28, .45, c.t === 'suite' ? M.tecido : M.azul, .05); for (const d of l > 1.2 ? [-.36, .36] : [0]) poe(A, d, .18, .58, .13, .38, .52, M.branco, .06); if (comp > l + 1.2) { poe(A, l / 2 + .32, 0, .42, .45, .4, 0, M.movel, .03); const b = poe(A, l / 2 + .32, .13, .1, .16, .1, .45, M.concreto, .03), cp = new THREE.Mesh(new THREE.CylinderGeometry(.09, .13, .18, 24, 1, true), M.abajur); cp.position.copy(b.position); cp.position.y += .16; moveis.add(cp); } quadro(A, 0, Math.min(1.1, l * .7), .55, 1.62); if (prof > 3.1 && !ocup(op).some(v => !['janela', 'basc'].includes(v.k))) { const lg = Math.min(1.8, comp - .8); poe(op, 0, 0, lg, 2.1, .55, 0, M.armario, .01); frestas(op, 0, .55, lg, .05, 2, Math.max(2, Math.round(lg / .45))); } }
    else if (c.t === 'sala') { const l = Math.min(2.3, comp - .6 - 2 * Math.abs(dx)); if (prof < 2.4) continue; poe(A, 0, .6, Math.min(2.4, comp - .3), .02, Math.min(2, prof - 1), 0, M.tapete, .01); poe(A, 0, 0, l, .8, .26, 0, M.tecido, .1); poe(A, 0, .05, l - .1, .24, .84, .05, M.tecido, .05); for (let i = 0, k = l > 1.9 ? 3 : 2, w = (l - .44) / k; i < k; i++) { poe(A, (i - (k - 1) / 2) * w, .22, w - .015, .18, .7, .27, M.tecido, .07); poe(A, (i - (k - 1) / 2) * w, .14, w - .03, .42, .2, .42, M.tecido, .09); } for (const d of [-1, 1]) poe(A, d * (l / 2 - .02), 0, .24, .62, .92, 0, M.tecido, .1); poe(A, -.6, .22, .45, .38, .18, .42, M.azul, .08); if (prof > 3) poe(A, 0, 1.35, 1, .32, .55, 0, M.movel, .05); poe(op, 0, 0, Math.min(1.7, comp - .8 - 2 * Math.abs(dx)), .4, .32, 0, M.movel, .03); poe(op, 0, 0, Math.min(1.9, comp - .6 - 2 * Math.abs(dx)), 1.5, .025, .45, M.movel, .004); poe(op, 0, .03, 1.3, .74, .04, .9, M.tela, .008); quadro(A, -.42, .62, .82, 1.6); quadro(A, .42, .62, .82, 1.6); for (const [i, a, w] of [[-.5, .2, .06], [-.42, .24, .05], [-.35, .18, .07]]) poe(op, i, .06, w, a, .16, .4, [M.azul, M.claro, M.tecido][Math.round(a * 50) % 3], .005); if (prof > 3) { poe(A, .2, 1.5, .26, .03, .2, .32, M.azul, .005); poe(A, -.2, 1.5, .1, .16, .1, .32, M.concreto, .04); } }
    else if (c.pia) { const [s, i, f] = c.pia, m = (i + f) / 2 - (q[s][0] + q[s][1]) / 2, l = f - i; pia(s, m, l); geladeira('W', -c.p / 2 + 1.75); fogao('W', -c.p / 2 + 2.45); const mx = X(c.x + c.l - .95), d = D(c.y + c.p * .62); macio(.7, .05, 1, mx, F0 + .7, d, M.movel, moveis, .03); macio(.1, .7, .5, mx, F0, d, M.preto, moveis, .02); pendente(mx, d); macio(.22, .07, .22, mx, F0 + .75, d, M.concreto, moveis, .03); for (const k of [-.3, .3]) for (const j of [-.55, .55]) macio(.36, .45, .36, mx + j, F0, d + k, M.claro, moveis, .04); }
    else if (['cozinha', 'gourmet'].includes(c.t)) { const l = Math.max(1.2, comp - .4); const fg = c.t === 'cozinha' && l > 2.6, lp = l - .78 - (fg ? .66 : 0); pia(A, -l / 2 + lp / 2, lp); if (fg) fogao(A, -l / 2 + lp + .32); geladeira(A, l / 2 - .37); if (c.t === 'cozinha' && !ocup(A).some(v => v.k === 'janela')) { poe(A, -l / 2 + lp / 2, 0, lp, .62, .33, 1.5, M.armario, .008); frestas(A, -l / 2 + lp / 2, .33, lp, 1.5, .62, Math.max(2, Math.round(lp / .42))); } else if (c.t === 'gourmet') { poe(A, -l / 2 + .5, 0, .9, 1.75, .62, 0, M.det, .02); poe(A, -l / 2 + .5, .62, .6, .5, .02, 1.05, M.preto, .01); } if (prof > 2.7) { const m = [c.x + c.l / 2, c.y + c.p / 2], mx = X(m[0]) + (A === 'W' ? .5 : A === 'E' ? -.5 : 0), d = D(m[1]) + (A === 'N' ? -.5 : A === 'S' ? .5 : 0); macio(1.3, .06, .8, mx, F0 + .7, d, M.movel, moveis, .03); macio(.8, .7, .1, mx, F0, d, M.preto, moveis, .03); pendente(mx - .32, d); pendente(mx + .32, d); macio(.24, .07, .24, mx, F0 + .76, d, M.concreto, moveis, .03); for (const i of [-.35, .35]) for (const j of [-.62, .62]) { macio(.4, .06, .4, mx + i, F0 + .42, d + j, M.claro, moveis, .03); macio(.28, .42, .28, mx + i, F0, d + j, M.preto, moveis, .02); } } }
    else if (c.t === 'banheiro') { poe(A, -comp / 4, 0, Math.min(.8, comp / 2), .22, .45, .62, M.concreto, .03); poe(A, -comp / 4, 0, .6, .8, .015, 1.05, M.espelho, .004); poe(A, -comp / 4, 0, Math.min(.8, comp / 2), .03, .47, .84, M.branco, .01); poe(A, -comp / 4, .05, .03, .16, .03, .87, M.rufo, .01); poe(A, -comp / 4, .05, .03, .02, .14, 1.02, M.rufo, .008); poe(A, comp / 4, 0, .36, .38, .55, 0, M.branco, .12); poe(A, comp / 4, 0, .38, .4, .17, .38, M.branco, .05); poe(A, comp / 4, .16, .37, .035, .43, .39, M.branco, .017); { const jb = Object.keys(q).find(s => ocup(s).some(v => v.k === 'basc')); if (jb && (['N', 'S'].includes(jb) ? c.p : c.l) > 2.3) { const w = q[jb][1] - q[jb][0]; poe(jb, w * .22, .95, w * .5, 1.9, .01, 0, M.box, .002); poe(jb, -w * .22, .98, w * .5, 1.9, .01, 0, M.box, .002); poe(jb, 0, .955, w - .16, .03, .04, 1.9, M.rufo, .005); } } }
    else if (c.t === 'lavanderia') { poe(A, -.4, 0, .62, .85, .6, 0, M.branco, .05); poe(A, .4, 0, .6, .5, .5, .4, M.claro, .04); }
    else if (c.t === 'varanda' && c.l * c.p > 5) { const x = X(c.x + c.l / 2), d = D(c.y + c.p / 2); macio(.8, .05, .8, x, F0 + .7, d, M.movel, moveis, .02); macio(.1, .7, .1, x, F0, d, M.preto, moveis, .02); for (const j of [-.75, .75]) { macio(.44, .05, .44, x + j, F0 + .43, d, M.claro, moveis, .02); macio(.05, .42, .44, x + j + Math.sign(j) * .2, F0 + .46, d, M.claro, moveis, .02); for (const a of [-.18, .18]) for (const b of [-.18, .18]) macio(.03, .43, .03, x + j + a, F0, d + b, M.preto, moveis, .01); } }
    else if (c.t === 'escritorio') { poe(A, 0, 0, Math.min(1.5, comp - .4), .05, .6, .7, M.movel, .02); poe(A, 0, .1, .1, .7, .4, 0, M.preto, .02); poe(A, 0, .1, .6, .36, .04, .8, M.preto, .01); poe(A, 0, .75, .5, .45, .5, 0, M.tecido, .08); }
  }
  if (deco) for (const [v, dd, a, b, l, y1] of pano) for (const m of [a + l / 2 - .2, b - l / 2 + .2]) { const w = l + .16, alt = Math.min(H - .25, y1 + .28) - F0, c = v.dir === 'h' ? deco.cortina(X(m), -D(v.c) - dd * .16, w, 0, alt) : deco.cortina(X(v.c) - dd * .16, -D(m), w, Math.PI / 2, alt); partes.casa.push({ m: c, y0: F0, y1: F0 + alt }); }
  const gar = cs.find(c => c.t === 'garagem'); grupo.add(carro);
  { carro.add(fazCarro());
    if (gar && gar.l > 2.2) carro.position.set(X(gar.x + gar.l / 2), .1, -Math.min(D(gar.y) - 2.3, D(gar.y + gar.p) + 2.4)); else if (!apto && recuo > 4.2) carro.position.set(-L / 2 + (planta.vaga ? planta.vaga.x + planta.vaga.l / 2 : 1.7), .05, -2.5); else carro.scale.setScalar(.0001); }
  const temCarro = carro.scale.x > .5;

  // ---------- sombra de contato e jardim
  { const pr = [], mv = [], cx = new THREE.Box3(); grupo.updateMatrixWorld(true);
    for (const { m, y0, y1 } of partes.casa) if (y0 === 0 && y1 > 2 && [M.par, M.det, ...Object.values(corP)].includes(m.material)) { if (m.parent === grupo) { cx.setFromObject(m); pr.push([cx.min.x, cx.max.x, cx.min.z, cx.max.z]); } else for (let i = -5; i <= 5; i++) { const p = m.localToWorld(new THREE.Vector3(i / 10, 0, 0)); pr.push([p.x - .07, p.x + .07, p.z - .07, p.z + .07]); } }
    for (const m of moveis.children) { cx.setFromObject(m); if (!m.isInstancedMesh && !m.userData.passa && m.material !== M.cortina && cx.min.y < .5 && cx.max.y > .3) mv.push([cx.min.x, cx.max.x, cx.min.z, cx.max.z]); }
    fazContato({ x0: -L / 2 - 1, x1: L / 2 + 1, z0: -F - 1, z1: 1, paredes: pr, moveis: mv, janelas: vaos.flatMap(v => { if (['porta', 'entrada', 'livre'].includes(v.k) || v.dir === 'd') return []; const [a, b] = lados(cs, v); const aberta = (i) => i < 0 || ['garagem', 'varanda'].includes(cs[i].t); if (aberta(a) === aberta(b)) return []; const s = aberta(a) ? 1 : -1, [y0, y1] = altV(v), n = v.l > 1.2 ? 2 : 1; return Array.from({ length: n }, (_, i) => { const m = v.m + ((i + .5) / n - .5) * v.l, ar = v.l * (y1 - y0) / n; return v.dir === 'h' ? [X(m), Z(v.c), 0, s, ar] : [X(v.c), Z(m), s, 0, ar]; }); }), dentro: cs.flatMap(c => c.pts ? (() => { const o = [], xs = c.pts.map(q => q[0]), ys = c.pts.map(q => q[1]); for (let x = Math.min(...xs); x < Math.max(...xs); x += .1) for (let y = Math.min(...ys); y < Math.max(...ys); y += .1) { let d = false; c.pts.forEach((a, i) => { const b = c.pts[(i + 1) % c.pts.length]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) d = !d; }); if (d) o.push([X(x), X(x) + .11, Z(y), Z(y) + .11]); } return o; })() : [[X(c.x), X(c.x + c.l), Z(c.y), Z(c.y + c.p), ['garagem', 'varanda'].includes(c.t) ? .7 : 1]]), teto: H });
    if (!apto) { const [g0, g1, ex] = canto || [1e3, 1e3, 1e3], cobre = pr.map(p => p[3]), casaF = Math.max(...cobre), L0 = []; // arbustos embaixo das janelas da frente
      gramado(-L / 2 + .18, L / 2 - .18, -recuo - 1.2, planta.fachada?.muro === 'aberta' ? 0 : -.4, (x, z) => (x > g0 && x < g1) || Math.abs(x - ex) < .62 || (z < -recuo + .1 && pr.some(p => x > p[0] - .5 && x < p[1] + .5 && z < p[3] + .02)), jardim);
      for (const v of vaos) if (v.dir === 'h' && ['janela', 'basc'].includes(v.k) && lados(cs, v)[1] < 0) { const n = Math.max(1, Math.round((v.l + .5) / .62)), z = -(D(v.c) - .5); for (let i = 0; i < n; i++) { const x = X(v.m) + (i - (n - 1) / 2) * .6; if (Math.abs(x - ex) < .85 || (x > g0 - .3 && x < g1 + .3)) continue; const s = .27 + rnd() * .05; L0.push([x, .06 + s * .75, z, s, s * .95, s, rnd() * 6, ['#cfe0ae', '#b9cf96', '#dde8bd'][rnd() * 3 | 0]]); } if (n > 1 && X(v.m) + n * .31 < g0 - .1 || X(v.m) - n * .31 > g1 + .1) piso(X(v.m) - n * .31, X(v.m) + n * .31, -z - .3, -z + .3, .056, M.terra, jardim); }
      if (L0.length) espalha(copa(46, .85, .8), M.folha, L0, jardim); } }

  // ---------- canteiro de obra
  if (!apto) { const monte = (x, d, r, mat) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, r * .7, 18), mat); m.position.set(x, r * .35, -d); m.castShadow = true; canteiro.add(m); }; monte(-L / 2 + 2, 2.2, 1.2, M.areia); monte(-L / 2 + 4.2, 1.8, .8, M.concreto); for (const x of [L / 2 - 3, L / 2 - 1.7]) for (let i = 0; i < 4; i++) bloco(x, x + 1, .05 + i * .22, .25 + i * .22, 1.6, 2.6, M.barro, canteiro); const b = new THREE.Mesh(new THREE.CylinderGeometry(.3, .5, .9, 16), cor('#F2B019', .5)); b.rotation.z = .8; b.position.set(0, .9, -2); canteiro.add(b); }

  const { luzes, poeLuz } = luzesTeto(cs.map((c, i) => ({ i, x: X(centro(c)[0]), z: Z(centro(c)[1]), a: Math.sqrt(c.l * c.p || 9) })), H, grupo);

  // ---------- tour: amostra o caminho a passo constante e alisa posição e olhar
  const { pts } = caminho(cs, vaos), am = [], V = 1.25, Q = 24; let ang = null;
  const guarda = (x, y, alt, a, nome) => am.push([x, y, alt, a, nome]), giro = (de, para) => { let d = (para - de) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return de + d; };
  for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], dist = Math.hypot(q.x - p.x, q.y - p.y); if (dist > .05) { const alvo = Math.atan2(q.x - p.x, -(q.y - p.y)); const novo = ang == null ? alvo : giro(ang, alvo), dif = Math.abs(novo - (ang ?? novo)); if (dif > .5) { const n = Math.ceil(dif * Q * .55); for (let k = 1; k <= n; k++) guarda(p.x, p.y, p.alt, ang + (novo - ang) * k / n, p.nome); } ang = novo; const n = Math.max(1, Math.round(dist / (i < 3 ? 4 : V) * Q)); for (let k = 1; k <= n; k++) { const t = k / n; guarda(p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t, p.alt + (q.alt - p.alt) * t, ang, q.nome); } }
    if (q.olhar === 'gira') { const n = Q * 2.2; for (let k = 1; k <= n; k++) guarda(q.x, q.y, q.alt, ang + Math.sin(k / n * Math.PI * 2) * .8, q.nome); } }
  const alisa = (i, w) => { const o = am.map(a => a[i]); let s = 0; const ac = [0]; o.forEach(v => ac.push(s += v)); am.forEach((a, k) => { const i0 = Math.max(0, k - w), i1 = Math.min(o.length, k + w + 1); a[i] = (ac[i1] - ac[i0]) / (i1 - i0); }); };
  alisa(0, 7); alisa(1, 7); alisa(2, 14); alisa(3, 12);
  const fimCam = new THREE.Vector3(L * .75, Math.max(13, P * 1.1), -F * .1), dur = Math.min(75, am.length / Q) + 5, corta = 1 - 5 / dur, ol = new THREE.Vector3(), ol2 = new THREE.Vector3(0, 0, -(recuo + P / 2)), ini = new THREE.Vector3();
  const tour = { dur, quadro(t, cam) {
    if (t < corta) { const f = t / corta * (am.length - 1), k = Math.floor(f), a = am[k], b = am[Math.min(am.length - 1, k + 1)], m = f - k, l = (i) => a[i] + (b[i] - a[i]) * m; cam.position.set(X(l(0)), l(2), -D(l(1))); const g = l(3); ol.set(cam.position.x + Math.sin(g) * 3, l(2) - (l(2) > 1.9 ? .5 : .28), cam.position.z - Math.cos(g) * 3); cam.lookAt(ol); return { nome: a[4], dentro: S(t, .03, .08) }; }
    const s = S(t, corta + .012, 1), a = am[am.length - 1]; ini.set(X(a[0]), a[2], -D(a[1])); cam.position.lerpVectors(ini, fimCam, s); if (s > 0) cam.position.y = Math.max(cam.position.y, 9); ol.set(ini.x, 1, ini.z - 3).lerp(ol2, s); cam.lookAt(ol2); return { nome: 'Visto de cima', dentro: 0 }; } };

  // o que o passeio livre precisa saber
  const off = new THREE.Vector3(), base = contato.uAOc.value.clone();
  const onde = (x, z) => { x -= off.x; z -= off.z; const i = cs.findIndex(c => { const a = X(c.x), b = X(c.x + c.l), e = Z(c.y), f = Z(c.y + c.p); if (x < a || x > b || z < e || z > f) return false; if (!c.pts) return true; let d = false; c.pts.forEach((p, k) => { const r = c.pts[(k + 1) % c.pts.length], [x1, z1, x2, z2] = [X(p[0]), Z(p[1]), X(r[0]), Z(r[1])]; if ((z1 > z) !== (z2 > z) && x < (x2 - x1) * (z - z1) / (z2 - z1) + x1) d = !d; }); return d; }); return i; };
  const comAr = (c) => ['garagem', 'varanda'].includes(c.t), salas = cs.map((c, i) => { const [x, y] = centro(c); let ar = 0; if (c.pts) { c.pts.forEach((a, k) => { const b = c.pts[(k + 1) % c.pts.length]; ar += a[0] * b[1] - b[0] * a[1]; }); ar = Math.abs(ar) / 2; } else ar = c.l * c.p; return { i, n: c.n, t: c.t, x: X(x), z: Z(y), area: ar, l: c.pts ? 0 : c.l, p: c.pts ? 0 : c.p, ar: comAr(c) }; });
  const porEnt = pts.findIndex(q => q.alt < 1.7);
  const setAltura = (q, h) => { for (const p of partes[q]) { const t = Math.min(p.y1, h); p.m.visible = t > p.y0 + .004; if (p.m.visible) { p.m.scale.y = t - p.y0; p.m.position.y = (t + p.y0) / 2; } } };
  const api = {
    grupo, moveis, carro, tour, M, folhas, off, onde, salas, telhado, esq, ceram, fund, limite: apto ? [X(lim.x0), X(lim.x1), Z(lim.y0), Z(lim.y1)] : [-L / 2, L / 2, -F, 2.2], entra: apto && vaos.some(v => v.k === 'entrada') ? (() => { const v = vaos.find(v => v.k === 'entrada'), [a] = lados(cs, v), d = (a >= 0 ? -1 : 1) * .7; return v.dir === 'h' ? [X(v.m), Z(v.c + d)] : [X(v.c + d), Z(v.m)]; })() : porEnt > 0 ? [X(pts[porEnt].x), Z(pts[porEnt].y)] : [0, 0],
    mover(x, y, z) { off.set(x, y, z); grupo.position.copy(off); contato.uAOc.value.set(base.x + x, base.y + z, base.z, base.w); contato.uBase.value = y; },
    pisoSocial(q) { ceram.children.forEach(m => { if (m.userData.social ??= m.material === M.piso) m.material = M[q]; }); }, medidas: { L, F, W, P, recuo, cx: X((lim.x0 + lim.x1) / 2) }, dentro: false, noite: 0, comodos: cs.map(c => { const [x, y] = centro(c); return { n: c.n, x: X(x), d: D(y), foto: c.f }; }),
    setCorte(k) { setAltura('casa', THREE.MathUtils.lerp(H, 1.5, S(k, .45, 1))); setAltura('muro', THREE.MathUtils.lerp(3, .9, S(k, .3, 1))); telhado.position.y = 14 * k * k; telhado.visible = k < .75; decor.visible = k < .02; u.corte.value = S(k, .6, 1); },
    setObra(p) { const ok = p >= .999; fund.visible = p > .1; fund.scale.y = Math.max(.01, S(p, .1, .2)); setAltura('casa', H * Math.min(1, Math.max(0, (p - .2) / .28))); setAltura('muro', 3 * Math.min(1, Math.max(0, (p - .74) / .12))); telhado.visible = p > .49; telhado.position.y = 9 * (1 - S(p, .49, .6)); u.tij.value = 1 - S(p, .6, .7); u.reb.value = 1 - S(p, .74, .84); esq.visible = p > .84; ceram.visible = p > .8; patio.visible = p > .92; jardim.visible = ok; contato.uPint.value = ok ? 1 : 0; terra.visible = !patio.visible; portao.visible = p > .9; canteiro.visible = !ok && p > .04 && p < .93; moveis.visible = ok; carro.visible = ok && temCarro; },
    poeLuz, luzes, pe: H, forca: (l) => 12.5 * (l.userData.e || 1) * Math.max(api.noite || 0, api.dentro ? .3 : 0), desenho: cs.map(c => (c.pts ? cantos(c) : [[c.x, c.y], [c.x + c.l, c.y], [c.x + c.l, c.y + c.p], [c.x, c.y + c.p]]).map(([a, b]) => [X(a), Z(b)])),
    setNoite(n) { M.vidro.emissiveIntensity = .28 * n; M.vidro.opacity = api.dentro ? .16 : THREE.MathUtils.lerp(.5, .3, n); M.led.emissiveIntensity = .9 + 1.8 * n; api.noite = n; contato.uDia.value = 1 - n; M.abajur.emissiveIntensity = .25 + 1.6 * n; luzes.forEach(l => { l.intensity = api.forca(l); }); M.laje.emissiveIntensity = api.dentro ? .2 - .1 * n : 0; deco?.noite(n, api.dentro); },
    estilo: deco && ((n) => deco.estilo(n)), cenas: deco?.cenas,
    setTour(on, t = 0) { portao.position.x = on ? (portao.userData.l || 0) * S(t, 0, .03) : 0; portas.forEach(p => { if (p.some) p.some.visible = !on; else p.piv.rotation.y = on ? 1.45 * p.s * S(t, .01, .05) : 0; }); carro.visible = !on && temCarro; },
  };
  return api;
}
