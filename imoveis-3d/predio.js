// Prédio de exemplo: repete a planta do apartamento em todos os andares e mostra obra, corte, andares e a vista de cada altura.
import * as THREE from 'three';
import { real, espalha, copa, folhagem, fazCarro, rnd } from './real.js';
const PE = 3.15, TERREO = 4.6, HALL = 3.4, S = THREE.MathUtils.smoothstep;

export function criarPredio({ casa, R, andares: N = 12 }) {
  const grupo = new THREE.Group(), { W, P } = casa.medidas, RECUO = 9, xU = -(HALL / 2 + W / 2), larg = 2 * W + HALL, base = (i) => TERREO + i * PE; let sel = Math.round(N * .6), n = 0;
  casa.mover(xU, base(sel), -RECUO); casa.grupo.userData.laje.visible = false; const zF = -RECUO, zT = -RECUO - P;
  const plano = new THREE.Plane(new THREE.Vector3(0, 0, -1), 100), cl = [plano];
  const std = (color, roughness = .8, metalness = 0, ex = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, clippingPlanes: cl, side: THREE.DoubleSide, clipShadows: true, ...ex });

  // ---------- andar tipo: junta as peças do apartamento por material (os dois lados do prédio)
  const fase = new Map([[casa.M.par, 'alven'], [casa.M.det, 'alven']]), lotes = new Map(), v = new THREE.Vector3(), nm = new THREE.Matrix3(), nv = new THREE.Vector3(), cubo = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
  casa.setObra(1); casa.setCorte(0); casa.setTour(false); casa.grupo.updateMatrixWorld(true);
  const pega = (o) => { if (!o.visible && o !== casa.telhado) return; if (o === casa.telhado || o === casa.carro || o === casa.fund) return; if (o.isMesh && !o.isInstancedMesh) { const mt = o.material, f = fase.get(mt) || 'acab'; let g = o.geometry, M = o.matrixWorld.clone(); g.computeBoundingBox(); const b = g.boundingBox, t = b.getSize(v).clone(); if (f === 'acab' && Math.max(t.x * o.scale.x, t.y * o.scale.y, t.z * o.scale.z) < .12) return; if (g.attributes.position.count > 60 && mt !== casa.M.cortina) { const c = b.getCenter(new THREE.Vector3()); g = cubo; M.multiply(new THREE.Matrix4().compose(c, new THREE.Quaternion(), t)); } if (g.index) g = g.toNonIndexed();
      let L = lotes.get(mt); if (!L) lotes.set(mt, L = { f, p: [], n: [] }); nm.getNormalMatrix(M); const A = g.attributes, m = A.position.count; for (const lado of [1, -1]) for (let i = 0; i < m; i++) { const k = lado > 0 ? i : i - i % 3 + (2 - i % 3); v.fromBufferAttribute(A.position, k).applyMatrix4(M); nv.fromBufferAttribute(A.normal, k).applyMatrix3(nm).normalize(); L.p.push(v.x * lado, v.y - base(sel), v.z); L.n.push(nv.x * lado, nv.y, nv.z); } }
    o.children.forEach(pega); };
  pega(casa.grupo);
  const INST = []; const inst = (g, mt, f, sombra = true) => { const m = new THREE.InstancedMesh(g, mt, N); m.castShadow = sombra; m.receiveShadow = true; m.frustumCulled = false; grupo.add(m); INST.push({ m, f }); return m; };
  const quentes = [], vidros = []; let mPar;
  for (const [mt, L] of lotes) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(L.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(L.n, 3)); const vd = mt === casa.M.vidro, m = std(L.f === 'alven' ? '#EDEAE3' : mt.color.clone(), vd ? .04 : Math.max(.35, mt.roughness), vd ? .9 : 0, vd ? { color: '#7F97A6', transparent: true, opacity: .55, depthWrite: false, emissive: '#FFB765', emissiveIntensity: 0 } : {}); if (mt === casa.M.piso) m.color.set('#D8D3CA'); if (mt === casa.M.taco) m.color.set('#B08A62'); if (vd) vidros.push(m); else { m.emissive.copy(m.color).multiply(new THREE.Color('#FFC98A')); m.emissiveIntensity = 0; quentes.push(m); } if (L.f === 'alven') mPar = m; inst(g, m, L.f, !vd); }

  // ---------- estrutura e fachada de cada andar
  const caixas = (l) => { const p = [], nn = []; for (const [x0, x1, y0, y1, z0, z1] of l) { const a = cubo.attributes; for (let i = 0; i < a.position.count; i++) { p.push(x0 + (a.position.getX(i) + .5) * (x1 - x0), y0 + (a.position.getY(i) + .5) * (y1 - y0), z0 + (a.position.getZ(i) + .5) * (z1 - z0)); nn.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); return g; };
  const X1 = larg / 2, conc = std('#A8A49D', .9), escuro = std('#33353A', .7), madeira = std('#9A6B42', .6), claro = std('#F1EEE8', .75), pil = [];
  for (const x of [-X1 + .2, -X1 + 3.1, -HALL / 2 - .1, HALL / 2 + .1, X1 - 3.1, X1 - .2]) for (const z of [zF - 1.9, zF - 5.8, zT + .2]) pil.push([x - .17, x + .17, .12, PE - .1, z - .17, z + .17]);
  inst(caixas([[-X1 - .08, X1 + .08, -.12, .115, zT - .08, zF + .08], ...pil]), conc, 'estr');
  inst(caixas([[-HALL / 2 + .09, -HALL / 2 + .2, .12, PE - .1, zT, zT + 5], [HALL / 2 - .2, HALL / 2 - .09, .12, PE - .1, zT, zT + 5], [-HALL / 2, HALL / 2, .12, PE - .1, zT + 2.5, zT + 2.62], [-.06, .06, .12, PE - .1, zT + 2.6, zT + 4.6]]), conc, 'estr'); // caixa de escada e elevador
  inst(caixas([[-X1 - .14, X1 + .14, -.3, .06, zF - .02, zF + .16], [-X1 - .14, X1 + .14, -.3, .06, zT - .16, zT + .02], [-X1 - .16, -X1 + .02, -.3, .06, zT, zF], [X1 - .02, X1 + .16, -.3, .06, zT, zF]]), escuro, 'acab');
  inst(caixas([[-HALL / 2 - .1, -HALL / 2 + .22, -.3, PE, zF - .7, zF + .3], [HALL / 2 - .22, HALL / 2 + .1, -.3, PE, zF - .7, zF + .3]]), madeira, 'acab');
  const mv = std('#7F97A6', .04, .9, { transparent: true, opacity: .6, depthWrite: false, emissive: '#FFB765', emissiveIntensity: 0 }); vidros.push(mv); inst(caixas([[-HALL / 2 + .22, HALL / 2 - .22, .1, PE - .3, zF - .55, zF - .5]]), mv, 'acab', false); inst(caixas([-.75, 0, .75].map(x => [x - .03, x + .03, .1, PE - .3, zF - .56, zF - .46])), escuro, 'acab');

  // ---------- térreo, cobertura e entorno
  const terreo = new THREE.Group(), topo = new THREE.Group(), jardim = new THREE.Group(), obraG = new THREE.Group(); grupo.add(terreo, topo, jardim, obraG);
  const peca = (l, mt, pai) => { const m = new THREE.Mesh(caixas(l), mt); m.castShadow = m.receiveShadow = true; pai.add(m); return m; };
  peca([[-X1, X1, 0, .14, zT, zF]], conc, terreo); peca(pil.map(([a, b, , , e, f]) => [a - .06, b + .06, .1, TERREO - .1, e - .06, f + .06]), claro, terreo); peca([[-HALL / 2, HALL / 2, .1, TERREO - .1, zT, zT + 5], [-X1 + .3, -HALL / 2 - 1.5, .1, TERREO - .1, zT + .2, zT + .35], [HALL / 2 + 1.5, X1 - .3, .1, TERREO - .1, zT + .2, zT + .35]], claro, terreo);
  const lob = std('#9DB2BE', .04, .9, { transparent: true, opacity: .42, depthWrite: false, emissive: '#FFB765', emissiveIntensity: 0 }); vidros.push(lob); peca([[-X1 + 3.2, X1 - 3.2, .14, TERREO - .5, zF - 1.7, zF - 1.64]], lob, terreo).castShadow = false; peca(Array.from({ length: 9 }, (_, i) => { const x = -X1 + 3.2 + i * (larg - 6.4) / 8; return [x - .03, x + .03, .14, TERREO - .5, zF - 1.72, zF - 1.62]; }), escuro, terreo); peca([[-2.6, 2.6, TERREO - 1, TERREO - .7, zF - 1.7, zF + 2.4]], madeira, terreo); peca([[-2.5, -2.3, 0, TERREO - 1, zF + 2, zF + 2.2], [2.3, 2.5, 0, TERREO - 1, zF + 2, zF + 2.2]], escuro, terreo);
  const hT = base(N); peca([[-X1 - .1, X1 + .1, 0, .2, zT - .1, zF + .1], [-X1 - .1, X1 + .1, .2, 1.3, zF - .06, zF + .1], [-X1 - .1, X1 + .1, .2, 1.3, zT - .1, zT + .06], [-X1 - .1, -X1 + .06, .2, 1.3, zT, zF], [X1 - .06, X1 + .1, .2, 1.3, zT, zF]], claro, topo); peca([[-3.4, 3.4, .2, 3.4, zT + .6, zT + 5.6]], escuro, topo); peca([[-3.7, 3.7, 3.4, 3.6, zT + .3, zT + 5.9]], claro, topo); topo.position.y = hT;
  const LX = larg / 2 + 6, FU = P + RECUO + 6, chao = (x0, x1, z0, z1, y, mt) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), mt); m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; jardim.add(m); };
  const mt0 = new THREE.Mesh(new THREE.PlaneGeometry(2 * LX, FU).rotateX(-Math.PI / 2), real({ mapa: 'terra', roughness: 1 }, { m: 3 })); mt0.position.set(0, .02, -FU / 2); mt0.receiveShadow = true; grupo.add(mt0);
  chao(-LX, LX, -FU, 0, .03, real({ mapa: 'grama', roughness: 1 }, { m: 1.9 })); const pv = real({ color: '#D3CEC4', mapa: 'concreto', relevo: 'concreto_n', forca: .5, roughness: .9 }, { m: 1.7 }); chao(-2.4, 2.4, zF, 0, .05, pv); chao(LX - 5.6, LX - .4, -FU + 1, 0, .045, pv);
  espalha(copa(60), folhagem('#e6f0d0'), [-10.5, -7, -4.2, 4.2, 7].map((x, i) => [x, 2.6, -3 - (i % 2) * 1.6, 1.5, 1.6, 1.5, i, '#cfe0ae']), jardim); espalha(new THREE.CylinderGeometry(.08, .12, 1, 8), std('#6A4B34'), [-10.5, -7, -4.2, 4.2, 7].map((x, i) => [x, .9, -3 - (i % 2) * 1.6, 1, 1.9, 1, 0]), jardim);
  const bx = []; for (let x = -X1; x < X1; x += .62) if (Math.abs(x) > 3) bx.push([x, .32, zF + 1.1, .36, .34, .36, rnd() * 6, ['#cfe0ae', '#b9cf96'][rnd() * 2 | 0]]); espalha(copa(40, .85, .8), folhagem('#e6f0d0'), bx, jardim);
  ['#C9CDD2', '#7D1F1F', '#1E2B3C'].forEach((c, i) => { const k = fazCarro(c); k.position.set(LX - 3, .05, -4 - i * 6); jardim.add(k); });
  // grua
  { const am = std('#E8B21E', .6), g = new THREE.Group(), xg = X1 + 2.2, H = hT + 9; peca([[xg - .5, xg + .5, 0, H, zT + 3, zT + 4]].flatMap(() => { const r = []; for (const [a, b] of [[-.5, -.5], [.4, -.5], [-.5, .4], [.4, .4]]) r.push([xg + a, xg + a + .1, 0, H, zT + 3.5 + b, zT + 3.6 + b]); for (let y = 0; y < H; y += 1.2) r.push([xg - .5, xg + .5, y, y + .07, zT + 3, zT + 3.07], [xg - .5, xg + .5, y, y + .07, zT + 3.93, zT + 4], [xg - .5, xg - .43, y, y + .07, zT + 3, zT + 4], [xg + .43, xg + .5, y, y + .07, zT + 3, zT + 4]); return r; }), am, obraG); peca([[-.45, .45, 0, .1, -20, 6], [-.45, -.35, 0, .9, -20, 6], [.35, .45, 0, .9, -20, 6], [-.6, .6, -1, .9, 4, 6]], am, g); peca([[-.02, .02, -9, 0, -13, -12.96]], escuro, g); g.position.set(xg, H, zT + 3.5); obraG.add(g); obraG.userData.lanca = g; }

  // ---------- controles
  const o = new THREE.Matrix4(), st = { p: 1, abre: 0, alvo: 0, corte: 0, modo: 'fachada', casa: false };
  const prog = { estr: (p) => S(p, .06, .55) * N, alven: (p) => S(p, .2, .72) * N, acab: (p) => S(p, .4, .92) * N };
  function arruma() { for (const { m, f } of INST) { const q = st.p >= 1 ? N : prog[f](st.p); for (let i = 0; i < N; i++) { const mostra = i < Math.floor(q + .001) || (i < q && f === 'estr'), y = base(i) + 0, k = i === sel && st.casa ? .0001 : 1; o.makeScale(mostra ? k : .0001, mostra ? k : .0001, mostra ? k : .0001).setPosition(0, y, 0); m.setMatrixAt(i, o); } m.instanceMatrix.needsUpdate = true; }  topo.visible = st.p > .93; }
  // no andar aberto, o lado direito continua do prédio e o esquerdo é o apartamento de verdade
  const vizinho = new THREE.Group(); grupo.add(vizinho); for (const { m, f } of INST) { const k = new THREE.Mesh(m.geometry, m.material.clone()); k.material.clippingPlanes = [new THREE.Plane(new THREE.Vector3(1, 0, 0), HALL / 2 - .085)]; k.castShadow = m.castShadow; k.receiveShadow = true; vizinho.add(k); } { const l = new THREE.Mesh(caixas([[-X1 - .08, -HALL / 2 + .1, -.12, .1, zT - .08, zF + .08]]), conc); l.receiveShadow = true; vizinho.add(l); }
  const altura = (i = sel) => base(i) + 1.6;
  const SAI = P + 3.2; let sai = 0, bandaY = base(sel);
  const poeCasa = () => casa.mover(xU, base(sel), -RECUO + SAI * sai);
  // ---------- luz de holograma: faixa do andar escolhido, trilhos do apartamento e contorno do que ainda vai ser construído
  const lima = new THREE.Color('#C6FF3D'), fio = (pts, op) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: lima, transparent: true, opacity: op, toneMapped: false, fog: false })); l.frustumCulled = false; l.visible = false; grupo.add(l); return l; };
  const quad = (x0, x1, y, z0, z1) => [[x0, y, z0], [x1, y, z0], [x1, y, z0], [x1, y, z1], [x1, y, z1], [x0, y, z1], [x0, y, z1], [x0, y, z0]], pes = (x0, x1, y0, y1, z0, z1) => [[x0, y0, z0], [x0, y1, z0], [x1, y0, z0], [x1, y1, z0], [x0, y0, z1], [x0, y1, z1], [x1, y0, z1], [x1, y1, z1]], BX = X1 + .35, Z0 = zT - .35, Z1 = zF + .45;
  const banda = new THREE.Group(), bm = new THREE.Mesh(new THREE.BoxGeometry(2 * BX, PE, Z1 - Z0).translate(0, PE / 2, (Z0 + Z1) / 2), new THREE.MeshBasicMaterial({ color: lima, transparent: true, opacity: .2, depthWrite: false, toneMapped: false, fog: false })), bl = fio([...quad(-BX, BX, 0, Z0, Z1), ...quad(-BX, BX, PE, Z0, Z1), ...pes(-BX, BX, 0, PE, Z0, Z1)], .95); banda.add(bm, bl); bl.visible = true; banda.visible = false; grupo.add(banda);
  const aL = xU - W / 2 - .2, aR = xU + W / 2 + .2, trilho = fio([[aL, 0, zF], [aL, 0, zF + 1], [aR, 0, zF], [aR, 0, zF + 1]], .8), moldura = fio([...quad(aL, aR, 0, zT, zF + .2)], 1);
  const holoN = fio([...quad(-X1, X1, .1, zT, zF), ...Array.from({ length: N + 1 }, (_, i) => quad(-X1, X1, base(i), zT, zF)).flat(), ...pes(-X1, X1, 0, base(N), zT, zF)], .8);
  function escolhe(i) { sel = THREE.MathUtils.clamp(i, 0, N - 1); poeCasa(); vizinho.position.y = base(sel); arruma(); }
  R.localClippingEnabled = true; const cen = zF - P / 2;
  const api = {
    grupo, andares: N, medidas: { L: 2 * LX, F: FU, W: larg, P, recuo: RECUO, cx: 0 }, get sel() { return sel; }, escolhe, st,
    vistas: { fachada: [[0, hT * .47, cen], [.55, .06, 1], larg * 1.45], sol: [[0, hT * .47, cen], [.7, .22, 1], larg * 1.7], obra: [[0, hT * .47, cen], [.8, .3, 1], larg * 1.9], corte: [[0, hT * .47, cen], [.28, .05, 1], larg * 1.35] },
    fases: [[0, 'Terreno limpo'], [.06, 'Fundação e estrutura'], [.2, 'Estrutura e paredes subindo'], [.45, 'Paredes, vidros e acabamento'], [.72, 'Pintura da fachada'], [.93, 'Cobertura e jardim'], [.999, 'Prédio pronto']],
    setObra(p) { st.p = p; arruma(); const ok = p >= .999; jardim.visible = p > .93; terreo.visible = p > .06; obraG.visible = !ok && p > .02 && p < .93; obraG.userData.lanca.rotation.y = p * 14; holoN.visible = p < .94; holoN.material.opacity = .85 * (1 - S(p, .55, .94)) + .02; mPar.color.set('#B4633F').lerp(new THREE.Color('#EDEAE3'), S(p, .62, .78)); },
    setNoite(k) { n = k; vidros.forEach(m => m.emissiveIntensity = .55 * k); quentes.forEach(m => m.emissiveIntensity = (st.modo === 'corte' ? .5 : .1) * k); },
    modo(m) { st.modo = m; const ap = m === 'andares' || m === 'andar' || m === 'vista'; st.casa = ap; st.sai = m === 'andares' ? 1 : 0; if (!st.sai) { sai = 0; trilho.visible = moldura.visible = false; poeCasa(); } casa.grupo.visible = ap; vizinho.visible = ap; if (ap) escolhe(sel); if (m === 'andares') { casa.setCorte(1); } else if (ap) casa.setCorte(0); plano.constant = m === "corte" ? zF - P * (st.corteK ?? .45) : 1e3; arruma(); api.setNoite(n); },
    foco: () => [[xU * .8, base(sel) + .2, zF + SAI * .62], [.3, .92, 1], larg * .84], altura,
    holo(k) { banda.visible = !!k; }, poeSai(k) { sai = k; poeCasa(); },
    // faixa que corre até o andar e apartamento que desliza para fora
    anima(dt, calmo) { let mudou = false; const y = base(sel); if (banda.visible && Math.abs(bandaY - y) > .004) { bandaY = calmo ? y : bandaY + (y - bandaY) * (1 - Math.exp(-dt * 11)); mudou = true; } banda.position.y = bandaY;
      if (st.sai && sai < 1) { st.k = calmo ? 1 : Math.min(1, (sai === 0 ? 0 : st.k) + dt / 1.7); sai = Math.max(.0001, 1 - Math.pow(1 - st.k, 3)); poeCasa(); mudou = true; }
      if (st.sai) { trilho.visible = moldura.visible = true; trilho.position.set(0, y + .02, 0); trilho.position.z = zF * (1 - SAI * sai); trilho.scale.z = SAI * sai; moldura.position.set(0, y - .1, SAI * sai); } return mudou; },
    controles(m, e, { suja, entrar }) {
      { e.innerHTML = '<div class="rot"><label for="pc">Arraste para cortar o prédio</label></div><input type="range" id="pc" min="0" max="1" step="0.01">'; const c = e.querySelector('#pc'); c.value = st.corteK ?? .45; c.oninput = () => { st.corteK = +c.value; plano.constant = zF - P * st.corteK; suja(); }; }
    },
  };
  // o plano guarda o que fica atrás dele: z < constante
  arruma(); return api;
}
