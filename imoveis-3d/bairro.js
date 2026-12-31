// Bairro ilustrativo em volta das casas. A rua fica em z = 0 a 13.
import * as THREE from 'three';
import { textura } from './casa.js';
import { real, copa, folhagem, espalha } from './real.js';

const std = (c, r = .9, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...extra });
let sem = 7; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;

function telhadoDuasAguas() { // base 1x1, altura 1
  const g = new THREE.BufferGeometry(), v = [];
  const a = [-.5, 0, .5], b = [.5, 0, .5], c = [.5, 0, -.5], d = [-.5, 0, -.5], e = [-.5, 1, 0], f = [.5, 1, 0];
  for (const t of [[a, b, f], [a, f, e], [c, d, e], [c, e, f], [b, c, f], [d, a, e]]) t.forEach(p => v.push(...p));
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
}

export function criarBairro({ larg = 12, fundo = 25 } = {}) {
  const g = new THREE.Group();
  const plano = (x0, x1, z0, z1, y, mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), mat); m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; g.add(m); return m; };
  const LX = 66;

  // lavoura de soja em volta, terra vermelha e quadras
  plano(-420, 420, -420, 420, -.12, std('#ffffff', 1, { map: textura(256, (c, n) => { c.fillStyle = '#7E9A3F'; c.fillRect(0, 0, n, n); for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#6C8A34' : '#93AC52'; c.fillRect(i * 16, 0, 7, n); } }, 90, 90) }));
  for (const [x, z, l, p, c] of [[-200, -160, 150, 120, '#C9A95A'], [190, -190, 160, 130, '#A65A33'], [220, 60, 150, 150, '#5F8A34'], [-220, 90, 160, 160, '#B9C26A'], [0, 240, 190, 150, '#4F7D34']]) plano(x - l / 2, x + l / 2, z - p / 2, z + p / 2, -.08, std(c, 1));
  const longe = g.children.slice(); // campo de mentira: some quando entra a cidade do mapa
  plano(-LX - 14, LX + 14, -72, 86, -.04, real({ mapa: 'terra', roughness: 1, color: '#e2d6c8' }, { m: 4 }));
  plano(-LX - 14, LX + 14, 13, 38, -.02, real({ mapa: 'grama', roughness: 1, color: '#e6dcc0' }, { m: 2.6 }));
  const asf = real({ mapa: 'asfalto', relevo: 'asfalto_n', forca: .6, roughness: .92 }, { m: 2.6 }), calc = real({ mapa: 'concreto', relevo: 'concreto_n', forca: .6, roughness: .92 }, { m: 3 }), faixa = std('#E9E4D2', .9);
  for (const z of [0, -63, 63]) { plano(-LX - 14, LX + 14, z - (z === 0 ? .12 : 0), z + 13, .0, calc); plano(-LX - 14, LX + 14, z + 2.5, z + 10.5, .012, asf); for (let x = -LX; x < LX; x += 7) plano(x, x + 3, z + 6.42, z + 6.58, .02, faixa); }
  for (const x of [-LX - 9, LX + 1]) { plano(x, x + 8, -72, 86, .008, asf); }

  // meio-fio e faixa de piso tátil da calçada
  const mf = []; for (const z of [0, -63, 63]) for (const k of [2.5, 10.5]) { if (z === 0 && k === 2.5) for (const [a, b] of [[-LX - 14, larg / 2 - 3.2], [larg / 2 - .3, LX + 14]]) mf.push([(a + b) / 2, .06, z + k, b - a, .14, .13, '#fff']); else mf.push([0, .06, z + k, 2 * LX + 28, .14, .13, '#fff']); }
  espalha(new THREE.BoxGeometry(1, 1, 1), calc, mf.map(([x, y, z, a, b, d, c]) => [x, y, z, a, b, d, 0, c]), g);
  plano(-LX, LX, .45, .7, .006, real({ color: '#C48E80', mapa: 'concreto', relevo: 'tecido_n', forca: .8, roughness: .9 }, { m: .8 }));

  // casas vizinhas instanciadas
  const corpos = [], tel = [], muros = [], portoes = [], lajes = [], arv = [], jan = [];
  const paredes = ['#EFE9DE', '#F4F1EA', '#E2D3BE', '#D9DEE2', '#EAD9C4', '#C9D3D6', '#F2E3CF'], telhas = ['#ffffff', '#f3e2d6', '#d9c3b6', '#ffe9da', '#cdbdb4', '#e9d2c4'];
  const lote = (cx, zf, s) => { // zf = frente do lote; s = -1 fundo para -z, +1 fundo para +z
    const l = 7.5 + rnd() * 2.2, p = 9 + rnd() * 4, h = 2.8 + rnd() * .5, r = 4 + rnd() * 1.6, cz = zf + s * (r + p / 2), ox = (rnd() - .5) * 1.6;
    corpos.push([cx + ox, h / 2, cz, l, h, p, paredes[rnd() * paredes.length | 0]]);
    if (rnd() < .72) tel.push([cx + ox, h, cz, l + 1, 1.3 + rnd() * .6, p + 1.1, telhas[rnd() * telhas.length | 0]]);
    else { lajes.push([cx + ox, h + .3, cz, l + .3, .6, p + .3, '#D5D3CE']); lajes.push([cx + ox + 1, h + 1, cz - s * 2, 1.7, 1.1, 1.7, '#8E949B']); }
    muros.push([cx - 2.2, .95, zf + s * .1, 7.4, 1.9, .2, paredes[rnd() * paredes.length | 0]]); portoes.push([cx + 3.7, 1, zf + s * .12, 4.3, 2, .12, '#2B2D31']);
    muros.push([cx - 5.95, .95, zf + s * 12.5, .15, 1.9, 25, '#D8D3CA']);
    jan.push([cx + ox - l * .22, 1.6, zf + s * (r - .02), 1.5, 1, .08, '#26323A']); jan.push([cx + ox + l * .2, 1.15, zf + s * (r - .02), 1, 2.1, .08, '#5A3825']);
    if (rnd() < .75) arv.push([cx - 4 + rnd() * 8, zf + s * (19 + rnd() * 4), 1.5 + rnd()]);
    if (rnd() < .4) arv.push([cx - 3 + rnd() * 5, zf - s * 1.2, 1 + rnd() * .5]);
  };
  for (let k = -5; k <= 5; k++) {
    if (k !== 0) lote(k * 12 + Math.sign(k) * (larg - 12) / 2, 0, -1);
    lote(k * 12, -50, 1); lote(k * 12, 63, -1);
  }
  for (let i = 0; i < 70; i++) { const a = rnd() * 6.283, r = 100 + rnd() * 110; arv.push([Math.cos(a) * r, Math.sin(a) * r, 2 + rnd() * 2]); }

  const LISTAS = [corpos, tel, muros, portoes, lajes, arv, jan], ini = LISTAS.map(l => l.length);
  for (let k = -5; k <= 5; k++) lote(k * 12, 13, 1);
  const daFrente = LISTAS.map((l, i) => l.splice(ini[i]));
  const o = new THREE.Object3D(), c = new THREE.Color();
  const inst = (geo, mat, lista) => { const m = new THREE.InstancedMesh(geo, mat, lista.length); lista.forEach(([x, y, z, a, b, d, cor], i) => { o.position.set(x, y, z); o.scale.set(a, b, d); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(cor)); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; pai.add(m); return m; };
  let pai = g; const outro = new THREE.Group(); g.add(outro);
  const cubo = new THREE.BoxGeometry(1, 1, 1), duas = telhadoDuasAguas();
  const mVid = std('#fff', .3, { emissive: '#FFB765', emissiveIntensity: 0 }), verdes = ['#d5e3b8', '#c0d49c', '#e6edc8', '#b2c890'], folhas = copa(64), mFolha = folhagem();
  // o lado de lá da rua fica em um grupo separado, para sair da frente quando a casa é aberta
  for (const [grupo, [co, te, mu, po, la, ar, ja]] of [[g, LISTAS], [outro, daFrente]]) {
    pai = grupo;
    inst(cubo, real({ relevo: 'parede_n', forca: .3, roughness: .92 }, { m: 1.2 }), [...co, ...la, ...mu]); inst(duas, real({ mapa: 'barro', relevo: 'barro_n', roughness: .85 }, { m: 1.1 }), te); inst(cubo, std('#fff', .5, { metalness: .3 }), po); inst(cubo, mVid, ja);
    inst(new THREE.CylinderGeometry(.12, .18, 1, 7), std('#fff'), ar.map(([x, z, s]) => [x, s * .8, z, s, s * 1.6, s, '#6A4B34']));
    espalha(folhas, mFolha, ar.map(([x, z, s]) => [x, s * 2, z, s * 1.15, s * (.95 + rnd() * .2), s * 1.15, rnd() * 6, verdes[rnd() * 4 | 0]]), grupo);
  }
  pai = g;

  // postes
  const postes = [], cab = [], cab2 = []; for (const z of [1.1, -48.9]) for (let x = -60; x <= 60; x += 24) { postes.push([x + 6 + (larg - 12) / 2, 3.6, z, .22, 7.2, .22, '#A8A49C']); postes.push([x + 6 + (larg - 12) / 2, 6.7, z + .6, .1, .1, 1.6, '#A8A49C']); cab.push([x + 6 + (larg - 12) / 2, 6.62, z + 1.4, .3, .08, .5, '#FFF1D0']); }
  for (const [y, k] of [[6.9, -.05], [6.55, .1], [5.6, 0]]) cab2.push([0, y, 1.1 + k, 130, .018, .018, '#2b2b2b']); const fios = inst(cubo, std('#fff'), cab2); fios.castShadow = false;
  inst(cubo, std('#fff'), postes); const lampadas = inst(cubo, std('#fff', .5, { emissive: '#FFD08A', emissiveIntensity: 0 }), cab);

  return { grupo: g, longe, fios, frente(v) { outro.visible = v; }, setNoite(n) { mVid.emissiveIntensity = n * .9; lampadas.material.emissiveIntensity = n * 4; } };
}
