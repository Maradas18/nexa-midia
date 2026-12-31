// Casa do Pioneiro. Medidas aproximadas, tiradas das fotos (sem planta).
// x = largura do lote (0 a 12), y = altura, d = profundidade a partir do muro da frente (0 a 25).
import * as THREE from 'three';
import { acervo } from './moveis.js';
import { decora, luzesTeto } from './decora.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { real, parede as paredeR, copa, folhagem, espalha, fazCarro } from './real.js';

const cubo = new THREE.BoxGeometry(1, 1, 1);
const cor = (c, r = .85, m = 0, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...extra });

export function textura(tam, desenha, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = c.height = tam;
  desenha(c.getContext('2d'), tam);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export const brita = (rx, ry, tons = ['#8f8b85', '#77736e', '#a8a39b', '#625f5b', '#bdb6aa']) => textura(256, (g, n) => {
  g.fillStyle = '#847f79'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 2600; i++) { g.fillStyle = tons[i % tons.length]; g.beginPath(); g.ellipse(Math.random() * n, Math.random() * n, 1 + Math.random() * 2.4, 1 + Math.random() * 1.8, Math.random() * 3, 0, 7); g.fill(); }
}, rx, ry);

// divisão da casa do Pioneiro no mesmo formato das plantas (y = 17,5 menos a profundidade)
const CS = [{ t: 'garagem', x: .075, y: 6.925, l: 3.2, p: 5.5 }, { t: 'sala', x: 3.275, y: 7.5, l: 3.2, p: 4.925, lado: 'W' }, { t: 'churrasco', foco: [.6, -12.6], ocupa: [[.1, .85, -13.95, -11], [2.15, 3.05, -11.65, -10.75]], x: .075, y: 3.425, l: 3.2, p: 3.5 }, { t: 'servico', foco: [.6, -14.8], ocupa: [[.1, .9, -15.05, -14.35], [2.45, 3.2, -16.3, -15.2]], x: .075, y: .075, l: 3.2, p: 3.35 }, { t: 'quarto', x: 6.475, y: 9.025, l: 3.35, p: 3.4 }, { t: 'banheiro', x: 6.475, y: 7.525, l: 3.35, p: 1.5 }, { t: 'quarto', x: 6.475, y: 4.025, l: 3.35, p: 3.5 }, { t: 'suite', x: 5.275, y: .075, l: 4.55, p: 3.95 }, { t: 'banheiro', x: 3.275, y: .075, l: 2, p: 3.95 }, { t: 'jantar', x: 3.275, y: 4.025, l: 3.2, p: 3.475 }];
const VAOS = [['h', 12.425, 4.85, 1.7, 'janela'], ['h', 12.425, 8, 1, 'janela'], ['v', 9.825, 8.35, .7, 'basc'], ['v', 9.825, 5.95, 1.5, 'janela'], ['v', 9.825, 2.15, 1.5, 'janela'], ['h', .075, 1.675, 2.75, 'vidro'], ['h', .075, 4.25, .7, 'basc'], ['v', 3.275, 10.875, 1.05, 'entrada'], ['v', 3.275, 5.5, 2.2, 'aberto'], ['h', 6.925, 1.65, 1.9, 'vidro'], ['h', 3.425, 1.55, 1.9, 'livre'], ['v', 6.475, 9.8, .8, 'porta'], ['v', 6.475, 8.325, .75, 'porta'], ['v', 6.475, 6.8, .8, 'porta'], ['h', 4.025, 5.9, .8, 'porta'], ['v', 5.275, 2.525, .75, 'porta'], ['h', 7.5, 4.875, 3.2, 'livre']].map(([dir, c, m, l, k]) => ({ dir, c, m, l, k }));

export function criarCasa() {
  const grupo = new THREE.Group();
  const u = { tij: { value: 0 }, reb: { value: 0 }, corte: { value: 0 } };

  const parede = (c) => paredeR(c, u);

  const M = {
    par: parede('#EDEAE4'), cinza: parede('#8E949B'), muro: parede('#B9C0C9'), escuro: parede('#3A3B3D'),
    preto: cor('#17181A', .45, .5), porta: real({ color: '#8A5234', mapa: 'veio', roughness: .45 }, { m: .8, gira: true }), madeira: real({ color: '#C08F5C', mapa: 'veio', roughness: .5 }, { m: .8, gira: true }), granito: cor('#1D1E20', .18, .1),
    branco: cor('#FFFFFF', .35), laje: cor('#F4F4F2', .9, 0, { emissive: '#FFF3E4', emissiveIntensity: 0 }), telha: real({ mapa: 'telha', relevo: 'telha_n', roughness: .9 }, { m: 1.06 }), concreto: real({ mapa: 'concreto', relevo: 'concreto_n', forca: .6, roughness: .9 }, { m: 2.4 }),
    vidro: cor('#8FA3AE', .03, 1, { transparent: true, opacity: .5, depthWrite: false, emissive: '#FFB765', emissiveIntensity: 0 }),
    box: cor('#BFD6DE', .05, .1, { transparent: true, opacity: .3, depthWrite: false }),
    led: new THREE.MeshStandardMaterial({ color: '#FFF3DC', emissive: '#FFC56B', emissiveIntensity: .9 }),
    spot: new THREE.MeshStandardMaterial({ color: '#FFF3DC', emissive: '#FFC56B', emissiveIntensity: .5 }),
    tecido: real({ color: '#7D8794', relevo: 'tecido_n', roughness: .97 }, { m: .22 }), tecido2: real({ color: '#E3DED4', relevo: 'tecido_n', forca: .5, roughness: .95 }, { m: .22 }), tapete: real({ color: '#CFC7B8', relevo: 'tecido_n', forca: 1.6, roughness: 1 }, { m: .35 }), azul: cor('#46618F', .9),
    carro: cor('#C9CDD2', .28, .6), pneu: cor('#141414', .9), terra: real({ mapa: 'terra', roughness: 1 }, { m: 3 }), areia: cor('#D9BC86', 1),
    planta: cor('#4C7A35', .95),
  };
  M.piso = real({ mapa: 'porcelanato', relevo: 'porcelanato_n', forca: .4, roughness: .2 }, { m: 1.8 });
  M.marmore = real({ mapa: 'marmore', roughness: .18 }, { m: 1.7 });
  M.amadeirado = real({ color: '#8C6239', mapa: 'veio', roughness: .5 }, { m: .8 });

  const partes = { casa: [], muro: [], telhado: [] };
  function bloco(x0, x1, y0, y1, d0, d1, mat, pai = grupo, corte) {
    const m = new THREE.Mesh(cubo, mat);
    m.scale.set(x1 - x0, y1 - y0, d1 - d0);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, -(d0 + d1) / 2);
    m.castShadow = mat !== M.vidro && mat !== M.box; m.receiveShadow = true;
    pai.add(m);
    if (corte) partes[corte].push({ m, y0, y1 });
    return m;
  }
  const macio = (l, a, p, x, y, d, mat, pai, r = .06) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(l, a, p, 2, Math.min(r, l / 2.1, a / 2.1, p / 2.1)), mat);
    m.position.set(x, y + a / 2, -d); m.castShadow = m.receiveShadow = true; pai.add(m); return m;
  };
  const E = .15; // espessura
  // parede reta com vãos; eixo 'x' corre na largura, eixo 'd' corre na profundidade
  function corre(eixo, fixo, a, b, vaos = [], { h = 3, mat = M.par, corte = 'casa', e = E } = {}) {
    const p = (i, f, y0, y1) => { if (f - i < .005 || y1 - y0 < .005) return;
      eixo === 'x' ? bloco(i, f, y0, y1, fixo, fixo + e, mat, grupo, corte) : bloco(fixo, fixo + e, y0, y1, i, f, mat, grupo, corte); };
    let at = a;
    for (const v of [...vaos].sort((m, n) => m.a - n.a)) { p(at, v.a, 0, h); p(v.a, v.b, 0, v.y0 ?? 0); p(v.a, v.b, v.y1, h); at = v.b; }
    p(at, b, 0, h);
  }

  const esq = new THREE.Group(); grupo.add(esq); // esquadrias
  const folhas3 = [];
  function janela(eixo, fixo, a, b, y0, y1, folhas = 2) {
    const v = (i, f, yy0, yy1, k0, k1, mat) => eixo === 'x' ? bloco(i, f, yy0, yy1, fixo + k0, fixo + k1, mat, esq, 'casa') : bloco(fixo + k0, fixo + k1, yy0, yy1, i, f, mat, esq, 'casa');
    v(a, b, y0, y1, .06, .09, M.vidro);
    const t = .045; v(a, b, y0, y0 + t, .03, .12, M.preto); v(a, b, y1 - t, y1, .03, .12, M.preto);
    for (let i = 0; i <= folhas; i++) { const c = a + (b - a) * i / folhas; v(Math.max(a, c - t / 2), Math.min(b, c + t / 2), y0, y1, .03, .12, M.preto); }
  }
  function portaMad(eixo, fixo, a, b, aberta = .9, mat = M.madeira, alt = 2.1) {
    const piv = new THREE.Group(); esq.add(piv); piv.userData.porta = true; folhas3.push(piv);
    piv.position.set(eixo === 'x' ? a : fixo + .07, 0, eixo === 'x' ? -(fixo + .07) : -a);
    const m = bloco(eixo === 'x' ? 0 : -.02, eixo === 'x' ? b - a : .02, 0, alt, eixo === 'x' ? -.02 : 0, eixo === 'x' ? .02 : b - a, mat, piv, 'casa');
    piv.rotation.y = aberta; return piv;
  }

  // ---------- terreno e pisos
  const piso = (x0, x1, d0, d1, y, mat, pai = grupo) => {
    const g = new THREE.PlaneGeometry(x1 - x0, d1 - d0); g.rotateX(-Math.PI / 2);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0), uv.getY(i) * (d1 - d0));
    const m = new THREE.Mesh(g, mat); m.position.set((x0 + x1) / 2, y, -(d0 + d1) / 2); m.receiveShadow = true; pai.add(m); return m;
  };
  const terra = piso(0, 12, 0, 25, .03, M.terra);
  const patio = new THREE.Group(); grupo.add(patio);
  piso(0, 9.95, .1, 5, .05, M.concreto, patio);
  const mBrita = real({ mapa: 'brita', roughness: .95 }, { m: 1.1 }), mClara = cor('#FFFFFF', 1, 0, { map: brita(.6, .6, ['#d8c9b2', '#c9b79c', '#efe5d4', '#b8a88f', '#e2d6c2']) });
  piso(9.95, 12, .1, 17.5, .05, mClara, patio); piso(0, 12, 17.5, 25, .05, mBrita, patio);
  const fund = bloco(-.02, 9.97, 0, .12, 4.9, 17.6, M.concreto);
  const ceram = new THREE.Group(); grupo.add(ceram);
  piso(.05, 9.85, 4.95, 17.55, .13, M.piso, ceram);

  // ---------- paredes da casa (0 a 9,9 x 5 a 17,5)
  corre('x', 5, 3.2, 9.9, [{ a: 4.0, b: 5.7, y0: 1, y1: 2.15 }, { a: 7.5, b: 8.5, y0: 1.05, y1: 2.05 }]);
  bloco(0, 3.35, 2.65, 3, 4.98, 5.16, M.cinza, grupo, 'casa'); bloco(0, .2, 0, 2.65, 4.98, 5.4, M.cinza, grupo, 'casa'); bloco(3.05, 3.4, 0, 2.65, 4.97, 5.4, M.cinza, grupo, 'casa');
  corre('d', 0, 5.4, 17.5, []);
  corre('d', 9.75, 5.15, 17.35, [{ a: 8.8, b: 9.5, y0: 1.6, y1: 2.15 }, { a: 10.8, b: 12.3, y0: 1, y1: 2.1 }, { a: 14.6, b: 16.1, y0: 1, y1: 2.1 }]);
  corre('x', 17.35, .15, 9.9, [{ a: .3, b: 3.05, y1: 2.5 }, { a: 3.9, b: 4.6, y0: 1.6, y1: 2.15 }]);
  corre('d', 3.2, 5.4, 17.35, [{ a: 6.1, b: 7.15, y1: 2.25 }, { a: 10.9, b: 13.1, y1: 2.6 }]);
  corre('x', 10.5, .15, 3.2, [{ a: .7, b: 2.6, y1: 2.35 }]);
  corre('x', 14, .15, 3.2, [{ a: .6, b: 2.5, y1: 2.5 }]);
  corre('d', 6.4, 5.15, 13.4, [{ a: 7.3, b: 8.1, y1: 2.1 }, { a: 8.8, b: 9.55, y1: 2.1 }, { a: 10.3, b: 11.1, y1: 2.1 }]);
  corre('x', 8.4, 6.55, 9.75); corre('x', 9.9, 6.55, 9.75);
  corre('x', 13.4, 3.35, 9.75, [{ a: 5.5, b: 6.3, y1: 2.1 }]);
  corre('d', 5.2, 13.55, 17.35, [{ a: 14.6, b: 15.35, y1: 2.1 }]);

  janela('x', 5, 4.0, 5.7, 1, 2.15, 4); janela('x', 5, 7.5, 8.5, 1.05, 2.05);
  janela('d', 9.75, 8.8, 9.5, 1.6, 2.15, 1); janela('d', 9.75, 10.8, 12.3, 1, 2.1, 4); janela('d', 9.75, 14.6, 16.1, 1, 2.1, 4);
  janela('x', 17.35, 3.9, 4.6, 1.6, 2.15, 1);
  janela('x', 10.5, .7, 2.6, .02, 2.35, 4);
  janela('x', 17.35, .3, .98, .02, 2.5, 1); janela('x', 17.35, 2.36, 3.05, .02, 2.5, 1);
  const vidroFundo = new THREE.Group(); esq.add(vidroFundo);
  for (const [a, b] of [[.98, 1.67], [1.67, 2.36]]) { bloco(a, b, .02, 2.45, 17.41, 17.43, M.vidro, vidroFundo, 'casa'); bloco(a, a + .04, .02, 2.45, 17.39, 17.46, M.preto, vidroFundo, 'casa'); }
  const entrada = portaMad('d', 3.2, 6.1, 7.15, 0, M.porta, 2.25);
  portaMad('d', 6.4, 7.3, 8.1, -1.2); portaMad('d', 6.4, 8.8, 9.55, -1.2); portaMad('d', 6.4, 10.3, 11.1, -1.2);
  portaMad('x', 13.4, 5.5, 6.3, 1.25); portaMad('d', 5.2, 14.6, 15.35, 1.2);

  // ---------- cozinha com churrasqueira, banheiros e lavanderia (fazem parte da casa)
  const fixos = new THREE.Group(); grupo.add(fixos);
  bloco(.15, .8, .12, 3, 11, 12.1, M.amadeirado, fixos, 'casa');
  bloco(.79, .82, 1.05, 1.75, 11.2, 11.9, M.preto, fixos, 'casa');
  bloco(.8, .83, 1.13, 1.67, 11.28, 11.82, cor('#8A3F22', .95, 0, { emissive: '#FF6A1F', emissiveIntensity: .06 }), fixos, 'casa');
  bloco(.15, .75, .86, .92, 12.1, 13.95, M.granito, fixos, 'casa'); bloco(.152, .17, .92, 3, 12.1, 13.95, M.marmore, fixos, 'casa');
  bloco(.17, .7, .12, .86, 12.15, 13.9, M.tecido2, fixos, 'casa');
  const banheiro = (x0, x1, d0, d1, pia, vaso, esq) => {
    bloco(esq ? x0 : x1 - .02, esq ? x0 + .02 : x1, .12, 3, d0, d1, M.marmore, fixos, 'casa'); bloco(x0, x1, .12, 3, d1 - .02, d1, M.marmore, fixos, 'casa');
    if (!acervo.ok) macio(.75, .22, .45, pia[0], .72, pia[1], M.concreto, fixos, .03),  macio(.36, .38, .55, vaso[0], .13, vaso[1], M.branco, fixos, .12);
  };
  banheiro(6.55, 9.75, 8.55, 9.9, [7.5, 9.6], [8.3, 9.55]); if (!acervo.ok) bloco(8.8, 8.83, .13, 2, 8.55, 9.88, M.box, fixos, 'casa');
  banheiro(3.35, 5.2, 13.55, 17.35, [3.8, 14.6], [3.7, 15.5], true); if (!acervo.ok) bloco(3.35, 5.18, .13, 2, 16.2, 16.23, M.box, fixos, 'casa');
  bloco(2.5, 3.18, .84, .9, 15.2, 16.3, M.granito, fixos, 'casa'); bloco(3.17, 3.195, .8, 1.5, 15.1, 16.4, M.branco, fixos, 'casa');

  // ---------- telhado e platibanda
  const telhado = new THREE.Group(); grupo.add(telhado);
  bloco(0, 9.9, 3, 3.14, 5, 17.5, M.laje, telhado);
  bloco(.2, 9.7, 3.14, 3.26, 5.2, 17.3, M.telha, telhado); for (let i = 1; i < 24; i++) bloco(.2 + i * .4, .23 + i * .4, 3.26, 3.29, 5.2, 17.3, M.telha, telhado);
  for (const [a, b, c, d] of [[0, 9.9, 5, 5.15], [0, 9.9, 17.35, 17.5], [0, .15, 5.15, 17.35], [9.75, 9.9, 5.15, 17.35]]) bloco(a, b, 3, 3.85, c, d, M.par, telhado);
  bloco(-.02, 11.95, 3.85, 4, 4.45, 5.3, M.cinza, telhado); bloco(-.02, 10, 3.85, 3.93, 5.3, 17.55, M.cinza, telhado).visible = false;
  for (const [a, b, c, d] of [[-.04, .2, 5.3, 17.54], [9.7, 9.94, 5.3, 17.54], [-.04, 9.94, 17.3, 17.54]]) bloco(a, b, 3.85, 3.95, c, d, M.cinza, telhado);
  bloco(11.6, 11.95, 0, 3.85, 4.75, 5.25, M.cinza, telhado); // pórtico sobre o corredor
  bloco(6.5, 8.3, 3.2, 4.75, 7, 8.8, M.cinza, telhado); bloco(6.4, 8.4, 4.75, 4.85, 6.9, 8.9, M.telha, telhado);
  for (let i = 0; i < 7; i++) bloco(1 + i * 1.4, 1.14 + i * 1.4, 3.74, 3.86, 4.68, 4.82, M.spot, telhado);
  const moldura = (x0, x1, d0, d1) => { for (const [a, b, c, d] of [[x0, x1, d0, d0 + .1], [x0, x1, d1 - .1, d1], [x0, x0 + .1, d0, d1], [x1 - .1, x1, d0, d1]]) bloco(a, b, 2.95, 2.99, c, d, M.led, telhado); };
  moldura(3.8, 5.95, 6.2, 9.6); moldura(3.8, 5.95, 10.4, 12.8);
  for (const [x, d] of [[1.7, 7.7], [1.7, 12.2], [1.7, 15.7], [7.5, 15.4], [4.9, 7.9], [4.9, 11.6]]) bloco(x - .15, x + .15, 2.96, 2.995, d - .15, d + .15, M.spot, telhado);

  // ---------- muro da frente
  const frente = new THREE.Group(); grupo.add(frente);
  const mf = (...a) => bloco(...a, frente, 'muro');
  mf(0, .5, 0, 3, 0, .55, M.cinza); mf(3.95, 4.4, 0, 3, 0, .55, M.cinza); mf(.5, 3.95, 2.7, 3, 0, .55, M.cinza);
  for (let i = 0; i < 5; i++) mf(4.6 + i * .4, 4.8 + i * .4, 0, 2.95, 0, .5, M.cinza);
  mf(6.55, 6.8, 0, 2.95, -.25, .55, M.muro); mf(7.95, 8.2, 0, 2.95, -.25, .55, M.muro); mf(6.8, 7.95, 2.7, 2.95, -.25, .55, M.muro);
  mf(8.2, 9.75, 0, 2.85, .25, .4, M.escuro); mf(8.2, 9.75, 0, .3, -.15, .25, M.muro); mf(9.75, 12, 0, 2.9, -.2, .15, M.muro); mf(9.75, 9.95, 0, 2.9, -.2, .4, M.muro);
  mf(10.75, 11.2, 1.45, 1.95, -.26, -.2, M.concreto); mf(10.2, 10.8, .75, 1.3, -.42, -.2, M.preto);
  const portao = new THREE.Group(); frente.add(portao);
  const pt = (...a) => bloco(...a, portao, 'muro');
  pt(.5, .66, 0.04, 2.7, .1, .3, M.preto); pt(3.79, 3.95, .04, 2.7, .1, .3, M.preto); pt(.66, 3.79, .75, 2.05, .16, .24, M.preto);
  for (let i = 0; i < 6; i++) { pt(.66, 3.79, .1 + i * .11, .16 + i * .11, .16, .24, M.preto); pt(.66, 3.79, 2.1 + i * .1, 2.15 + i * .1, .16, .24, M.preto); }
  for (let i = 0; i < 17; i++) mf(6.8, 7.5, .1 + i * .155, .19 + i * .155, .1, .16, M.preto);
  corre('d', 0, .55, 5, [], { h: 2.3, mat: M.muro, corte: 'muro' }); corre('d', 11.85, .15, 25, [], { h: 2.3, mat: M.muro, corte: 'muro' });
  corre('d', 0, 17.5, 25, [], { h: 2.3, mat: M.muro, corte: 'muro' }); corre('x', 24.85, 0, 12, [], { h: 2.3, mat: M.muro, corte: 'muro' });

  // ---------- móveis (só para dar noção de espaço)
  const moveis = new THREE.Group(); grupo.add(moveis);
  const mv = (...a) => macio(...a.slice(0, 7), moveis, a[7]);
  let deco = null; const decor = new THREE.Group(); moveis.add(decor);
  if (acervo.ok) {
    deco = decora({ cs: CS, vaos: VAOS, X: (x) => x, D: (y) => 17.5 - y, H: 3, M: { tela: M.preto, box: M.box }, moveis, decor, partes, teto: telhado });
    for (const v of VAOS) if (v.k === 'janela') for (const s of [-1, 1]) { const w = v.l * .3 + .16, m = v.m + s * (v.l / 2 - w / 2 + .28), alt = 2.3, dd = v.c > 9 && v.dir === 'v' ? -1 : v.dir === 'h' && v.c > 12 ? -1 : 1, c = v.dir === 'h' ? deco.cortina(m, v.c - 17.5 + dd * .16, w, 0, alt) : deco.cortina(v.c + dd * .16, m - 17.5, w, Math.PI / 2, alt); partes.casa.push({ m: c, y0: .13, y1: .13 + alt }); }
    deco.solto('torneira', .22, .92, -13.1, Math.PI / 2); deco.solto('pia', .5, .922, -13.1, Math.PI / 2); deco.solto('suculenta', .35, .92, -13.7, 1); deco.solto('tabua', .5, .92, -12.45, .3); deco.solto('lavadora', .5, .13, -14.7, Math.PI / 2); deco.solto('poltrona_m', 2.6, .13, -11.2, -2.4);
  } else {
  const F = .13;
  mv(2.1, .02, 2.8, 4.95, F, 8.4, M.tapete, .01);
  mv(.9, .42, 2.3, 3.85, F, 8.5, M.tecido, .12); mv(.26, .8, 2.3, 3.5, F, 8.5, M.tecido, .1); mv(.9, .62, .24, 3.85, F, 7.35, M.tecido, .1); mv(.9, .62, .24, 3.85, F, 9.65, M.tecido, .1);
  mv(.2, .4, .5, 3.72, F + .42, 8.0, M.azul, .1); mv(.7, .32, 1, 5, F, 8.5, M.madeira, .05);
  mv(.32, .4, 1.6, 6.2, F, 6.3, M.madeira, .03); mv(.05, .75, 1.3, 6.33, 1.0, 6.3, M.preto, .02);
  mv(.95, .06, 1.5, 5.45, F + .7, 12.05, M.madeira, .03); mv(.12, .7, .9, 5.45, F, 12.05, M.preto, .03);
  for (const [x, d] of [[4.72, 11.7], [4.72, 12.4], [6.1, 11.75], [6.1, 12.4]]) { mv(.42, .08, .42, x, F + .42, d, M.tecido2, .04); mv(.3, .42, .3, x, F, d, M.preto, .02); }
  const cama = (x, d, l, mat, vira) => { mv(l, .3, 2, x, F, d, M.madeira, .04); mv(l - .06, .22, 1.95, x, F + .3, d, M.branco, .1); mv(l - .02, .1, 1.25, x, F + .45, d - .33 * vira, mat, .05);
    for (const s of l > 1.2 ? [-.38, .38] : [0]) mv(.6, .14, .38, x + s, F + .52, d + .72 * vira, M.branco, .07); mv(l + .1, 1, .08, x, F, d + 1.02 * vira, M.tecido2, .03); };
  cama(8.7, 7.2, 1.4, M.azul, 1); cama(8.7, 11.35, .95, M.tecido, 1); cama(7.7, 16.15, 1.6, M.tecido, 1);
  mv(.55, 2.1, 1.8, 6.85, F, 6.1, M.branco, .02); mv(.55, 2.1, 1.7, 6.85, F, 12.4, M.branco, .02); mv(2.2, 2.1, .5, 8.55, F, 13.85, M.branco, .02);
  mv(.7, .85, .65, 2.8, F, 14.6, M.branco, .05); mv(1.5, .06, .8, 1.6, F + .72, 12.9, M.granito, .02).visible = false;
  for (const [x, d] of [[2.8, 17], [5.95, 5.6]]) { mv(.32, .4, .32, x, F, d, M.concreto, .05); espalha(copa(34, 1.1, .9), folhagem('#e6f0d0'), [[x, .95, -d, .36, .46, .36, 1, '#b7cc94']], moveis); }

  }

  // carro na garagem
  const carro = new THREE.Group(); grupo.add(carro);
  carro.add(fazCarro());
  carro.position.set(1.65, .1, -7.9);

  // canteiro de obra
  const canteiro = new THREE.Group(); grupo.add(canteiro);
  const monte = (x, d, r, mat) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, r * .7, 18), mat); m.position.set(x, r * .35, -d); m.castShadow = true; canteiro.add(m); };
  monte(2, 2.4, 1.3, M.areia); monte(4.7, 2, .9, M.concreto);
  const mTij = cor('#A5522C', .95); for (const [x, d] of [[7, 2], [8.3, 2.2], [7.2, 21]]) for (let i = 0; i < 4; i++) bloco(x, x + 1, .05 + i * .22, .25 + i * .22, d, d + 1, mTij, canteiro);
  const betoneira = new THREE.Mesh(new THREE.CylinderGeometry(.3, .5, .9, 16), cor('#F2B019', .5)); betoneira.rotation.z = .8; betoneira.position.set(10.6, .95, -2.4); betoneira.castShadow = true; canteiro.add(betoneira);
  bloco(10.2, 11, 0, .6, 2.1, 2.7, M.preto, canteiro);
  const andaime = new THREE.Group(); canteiro.add(andaime);
  for (const x of [4.2, 6.4, 8.6]) for (const d of [3.7, 4.6]) bloco(x, x + .06, 0, 3.6, d, d + .06, M.telha, andaime);
  for (const y of [1.6, 3]) bloco(4.1, 8.75, y, y + .06, 3.65, 4.7, M.madeira, andaime);
  canteiro.visible = false;

  // luzes de dentro (sempre criadas, só muda a força)
const { luzes, poeLuz } = luzesTeto(CS.map((c, i) => ({ i, x: c.x + c.l / 2, z: c.y + c.p / 2 - 17.5, a: Math.sqrt(c.l * c.p) })), 3, grupo);

  // ---------- controles
  const ALT = 3;
  function setAltura(qual, h) {
    for (const p of partes[qual]) { const t = Math.min(p.y1, h); p.m.visible = t > p.y0 + .004; if (p.m.visible) { p.m.scale.y = t - p.y0; p.m.position.y = (t + p.y0) / 2; } }
  }
  const faixa = (p, a, b) => THREE.MathUtils.smoothstep(p, a, b);
  const folhas = folhas3.map(piv => { const c = new THREE.Box3().setFromObject(piv).getCenter(new THREE.Vector3()); return { piv, ab: piv === entrada ? -1.45 : piv.rotation.y || .9, ent: piv === entrada, x: c.x - 6, z: c.z }; });
  telhado.name = 'telhado';
  const api = {
    folhas, grupo, M, moveis, carro, luzes, poeLuz, pe: 3, cs: CS, desenho: CS.map(c => [[c.x, c.y], [c.x + c.l, c.y], [c.x + c.l, c.y + c.p], [c.x, c.y + c.p]].map(([a, b]) => [a - 6, b - 17.5])), estilo: deco && ((n) => deco.estilo(n)), cenas: deco?.cenas.map(c => ({ ...c, de: [c.de[0] - 6, c.de[1]], ate: [c.ate[0] - 6, c.ate[1]], alvo: [c.alvo[0] - 6, c.alvo[1]] })), forca: (l) => 12.5 * (l.userData.e || 1) * Math.max(api.noite || 0, api.dentro ? .3 : 0),
    setCorte(k) { // 0 = casa inteira, 1 = aberta por cima
      const h = THREE.MathUtils.lerp(ALT, 1.5, faixa(k, .45, 1));
      setAltura('casa', h); setAltura('muro', THREE.MathUtils.lerp(3, .9, faixa(k, .3, 1)));
      telhado.position.y = 14 * k * k; telhado.visible = k < .75; decor.visible = k < .02; u.corte.value = faixa(k, .6, 1);
    },
    setObra(p) { // 0 = terreno, 1 = pronta
      const pronta = p >= .999;
      fund.visible = p > .1; const f = Math.max(.001, .12 * faixa(p, .1, .2)); fund.scale.y = f; fund.position.y = f / 2;
      setAltura('casa', 3 * Math.min(1, Math.max(0, (p - .2) / .28)));
      setAltura('muro', 3 * Math.min(1, Math.max(0, (p - .74) / .12)));
      telhado.visible = p > .49; telhado.position.y = 9 * (1 - faixa(p, .49, .6));
      u.tij.value = 1 - faixa(p, .6, .7); u.reb.value = 1 - faixa(p, .74, .84);
      esq.visible = fixos.visible = p > .84; ceram.visible = p > .8; patio.visible = p > .92; terra.visible = !patio.visible; portao.visible = p > .9;
      canteiro.visible = !pronta && p > .04 && p < .93; andaime.visible = p > .4 && p < .84;
      moveis.visible = carro.visible = pronta;
    },
    setNoite(n) {
      M.vidro.emissiveIntensity = .28 * n; M.vidro.opacity = this.dentro ? .16 : .5 - .2 * n; M.led.emissiveIntensity = .9 + 1.6 * n; M.spot.emissiveIntensity = .5 + 2.6 * n;
      api.noite = n; luzes.forEach(l => { l.intensity = api.forca(l); }); M.laje.emissiveIntensity = api.dentro ? .2 - .1 * n : 0; deco?.noite(n, api.dentro);
    },
    setTour(on, t = 0) {
      portao.position.x = on ? 3.35 * faixa(t, .02, .1) : 0; entrada.rotation.y = on ? -1.45 * faixa(t, .14, .24) : 0; vidroFundo.visible = !on; carro.visible = !on;
    },
    dentro: false, noite: 0,
  };
  terra.visible = false;
  return api;
}
