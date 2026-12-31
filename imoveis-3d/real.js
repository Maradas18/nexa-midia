// Materiais, plantas, carro e posição do sol usados por todas as casas. Texturas em tex/ (geradas por nós).
import * as THREE from 'three';

const LT = new THREE.TextureLoader(), cache = {}, filas = [];
const tex = (nome, dado) => cache[nome] ||= (() => { let ok; filas.push(new Promise(r => ok = r)); const t = LT.load(`./tex/${nome}.webp`, ok, undefined, ok); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (!dado) t.colorSpace = THREE.SRGBColorSpace; return t; })();
export { tex };
export const prontas = () => Promise.all(filas);

// sombra de contato: mapa visto de cima, com paredes e móveis borrados (1 = casa, 0 = nada)
const vazio = new THREE.DataTexture(new Uint8Array(4), 1, 1); vazio.needsUpdate = true;
export const contato = { uAO: { value: vazio }, uAOc: { value: new THREE.Vector4(0, 0, 1, 1) }, uAOk: { value: 1 }, uTeto: { value: 3 }, uBase: { value: 0 }, uDia: { value: 1 }, uPint: { value: 1 }, uInt: { value: new THREE.Color('#EFEAE0') } };
export function fazContato({ x0, x1, z0, z1, paredes, moveis, dentro = [], janelas = [], teto }) {
  const k = 10, w = Math.ceil((x1 - x0) * k), h = Math.ceil((z1 - z0) * k), A = new Float32Array(w * h), B = new Float32Array(w * h), C = new Float32Array(w * h);
  const pinta = (M, [a, b, c, d, v = 1]) => { for (let j = Math.max(0, Math.round((c - z0) * k)); j < Math.min(h, Math.max(Math.round((c - z0) * k) + 1, Math.round((d - z0) * k))); j++) for (let i = Math.max(0, Math.round((a - x0) * k)); i < Math.min(w, Math.max(Math.round((a - x0) * k) + 1, Math.round((b - x0) * k))); i++) M[j * w + i] = v; };
  paredes.forEach(p => pinta(A, p)); moveis.forEach(p => pinta(B, p)); dentro.forEach(p => pinta(C, p));
  const borra = (M, r) => { for (let v = 0; v < 3; v++) for (const [n, m, pn, pm] of [[w, h, 1, w], [h, w, w, 1]]) { const l = new Float32Array(n); for (let j = 0; j < m; j++) { let s = 0; for (let i = -r; i < n; i++) { if (i + r < n) s += M[j * pm + (i + r) * pn]; if (i - r - 1 >= 0) s -= M[j * pm + (i - r - 1) * pn]; if (i >= 0) l[i] = s / (2 * r + 1); } for (let i = 0; i < n; i++) M[j * pm + i * pn] = l[i]; } } };
  // claridade: cada ponto do chão soma as janelas que enxerga
  const Lz = new Float32Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (!C[j * w + i] || A[j * w + i]) continue; let s = 0; for (const [jx, jz, nx, nz, ar] of janelas) { const a = (jx - x0) * k, b = (jz - z0) * k, dx = a - i, dz = b - j, d = Math.hypot(dx, dz), m = d / k; if (m > 9) continue; const co = Math.max(.12, -(dx * nx + dz * nz) / (d || 1)); let ve = 1; const n = Math.ceil(d); for (let q = 1; q < n - 3; q++) if (A[Math.round(j + dz * q / n) * w + Math.round(i + dx * q / n)]) { ve = 0; break; } if (ve) s += ar * co / (m * m + .7); } Lz[j * w + i] = 1 - Math.exp(-s * 1.15); }
  for (let r = 0; r < 3; r++) for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const q = j * w + i; if (C[q] && A[q]) Lz[q] = Math.max(Lz[q], Lz[q - 1], Lz[q + 1], Lz[q - w], Lz[q + w]); } borra(Lz, 2);
  borra(A, 3); borra(B, 1); const d = new Uint8Array(w * h * 4); for (let i = 0; i < w * h; i++) { d[i * 4] = Math.min(255, A[i] * 255); d[i * 4 + 1] = Math.min(255, B[i] * 255); d[i * 4 + 2] = C[i] * 255; d[i * 4 + 3] = Lz[i] * 255; }
  const t = new THREE.DataTexture(d, w, h); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; contato.uAO.value = t; contato.uAOc.value.set(x0, z0, 1 / (x1 - x0), 1 / (z1 - z0)); contato.uTeto.value = teto;
}

// Material com textura em tamanho real: a posição no mundo decide a repetição (m = metros por repetição).
// extra(s) permite somar outro efeito ao mesmo shader. ao: 1 = chão, 2 = parede.
export function real(o, { m = 1, gira = false, ao = 0, uv = false, extra } = {}) {
  const { mapa, relevo, forca = 1, ...p } = o; if (mapa) p.map = tex(mapa); if (relevo) { p.normalMap = tex(relevo, 1); p.normalScale = new THREE.Vector2(forca, forca); }
  const M = new THREE.MeshStandardMaterial({ roughness: .85, ...p });
  if (ao === 2 || ao === 3) M.shadowSide = THREE.FrontSide; // parede faz sombra pela face de fora: não vaza sol nos cantos
  M.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, contato);
    s.vertexShader = 'varying vec3 vMP; varying vec3 vMN;\n' + s.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>
      { vec4 q=vec4(transformed,1.); vec3 nn=objectNormal;
      #ifdef USE_INSTANCING
        q=instanceMatrix*q; nn=mat3(instanceMatrix)*nn;
      #endif
      vMP=(modelMatrix*q).xyz; vMN=normalize(mat3(modelMatrix)*nn); vec3 a=abs(vMN); vec2 u=a.y>.55?vec2(vMP.x,-vMP.z):(a.x>a.z?vec2(vMP.z,vMP.y):vMP.xy); u${gira ? '=u.yx' : ''}; ${uv === 'm' ? `u=${gira ? 'uv.yx' : 'uv'};` : ''} u/=${m.toFixed(3)};
      #if defined(USE_MAP) && !defined(UV_PROPRIO)
        vMapUv=u;
      #endif
      #ifdef USE_NORMALMAP
        vNormalMapUv=u;
      #endif
      }`);
    s.fragmentShader = 'varying vec3 vMP; varying vec3 vMN; uniform sampler2D uAO; uniform vec4 uAOc; uniform float uAOk,uTeto,uBase,uDia,uPint; uniform vec3 uInt;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      ${ao ? `{ vec3 nM=normalize(vMN)*(gl_FrontFacing?1.:-1.); vec2 pq=(vMP.xz+nM.xz*.16-uAOc.xy)*uAOc.zw; vec4 s2=texture2D(uAO,pq); float yy=vMP.y-uBase; if(pq.x<0.||pq.y<0.||pq.x>1.||pq.y>1.) s2=vec4(0.); float k=1.; ${ao === 2 ? 'if(s2.b>.85&&abs(nM.y)<.5) diffuseColor.rgb=mix(diffuseColor.rgb,uInt,uPint);' : ''}
        ${ao === 1 ? 'k-=.5*smoothstep(0.,.55,s2.r)+.38*s2.g;' : ao === 3 ? 'k-=.3*smoothstep(0.,.55,s2.r);' : ao === 4 ? '' : 'if(abs(nM.y)<.5){ k-=.34*smoothstep(.5,.95,s2.r); k*=1.-.26*exp(-max(yy-.12,0.)/.16); k*=1.-.2*exp(-abs(uTeto-yy)/.14)*step(yy,uTeto)*s2.b; }'}
        if(s2.b>.5) k*=mix(1.,.6+.62*s2.a,uDia);
        diffuseColor.rgb*=mix(1.,k,uAOk); }` : ''}`);
    extra?.(s);
  };
  if (uv === true) M.defines = { ...M.defines, UV_PROPRIO: 1 };
  M.customProgramCacheKey = () => [m, gira, ao, uv, extra ? extra.toString().length : 0].join(); return M;
}

// luz do cômodo (mapa de janelas) para materiais que vêm prontos nos móveis escaneados
export function vesteLuz(M) { M.onBeforeCompile = (s) => { Object.assign(s.uniforms, contato); s.vertexShader = 'varying vec3 vMP;\n' + s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n { vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n q=instanceMatrix*q;\n#endif\n vMP=(modelMatrix*q).xyz; }'); s.fragmentShader = 'varying vec3 vMP; uniform sampler2D uAO; uniform vec4 uAOc; uniform float uAOk,uDia;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n { vec4 s2=texture2D(uAO,(vMP.xz-uAOc.xy)*uAOc.zw); if(s2.b>.5) diffuseColor.rgb*=mix(1.,mix(1.,.6+.62*s2.a,uDia),uAOk); }'); }; M.customProgramCacheKey = () => 'luz'; return M; }

// tijolo > reboco > pintura e topo azul no corte
export const parede = (c, u) => real({ color: c, roughness: .9, relevo: 'parede_n', forca: .28 }, { m: .7, ao: 2, extra: (s) => {
  Object.assign(s.uniforms, { uTij: u.tij, uReb: u.reb, uCorte: u.corte });
  s.fragmentShader = 'uniform float uTij,uReb,uCorte;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    { vec3 a=abs(vMN); vec2 q=a.x>.5?vMP.zy:(a.z>.5?vMP.xy:vMP.xz); vec2 b=q/vec2(.39,.2); b.x+=.5*mod(floor(b.y),2.); vec2 f=fract(b); float j=step(.05,f.x)*step(.1,f.y);
      vec3 t=mix(vec3(.42,.40,.37),vec3(.58,.21,.09)*(.8+.4*fract(sin(dot(floor(b),vec2(12.9,78.2)))*43758.5)),j);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.39,.37),uReb); diffuseColor.rgb=mix(diffuseColor.rgb,t,uTij);
      if(vMN.y>.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.04,.055),uCorte); }`); } });

// quadros abstratos, desenhados aqui
export function arte(n) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), P = [['#E9E1D3', '#B5714B', '#2F3E46', '#D8B48A'], ['#EDEAE4', '#6D7F6A', '#C9A66B', '#3B3A36'], ['#E4E2DD', '#46618F', '#C7B299', '#20262E'], ['#F0EBE1', '#A65A4A', '#8FA3A0', '#3A332D']][Math.abs(n) % 4]; let s = Math.abs(n) * 97 + 13; const r = () => (s = (s * 16807 + 7) % 2147483647) / 2147483647;
  g.fillStyle = P[0]; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 4; i++) { g.globalAlpha = .9; g.fillStyle = P[1 + i % 3]; g.beginPath(); if (i === 1) g.arc(70 + r() * 110, 70 + r() * 70, 28 + r() * 24, 0, 7); else { const y = 110 + i * 30 + r() * 20; g.moveTo(0, y); g.bezierCurveTo(80, y - 60 * r(), 160, y + 60 * r(), 256, y - 30 * r()); g.lineTo(256, 256); g.lineTo(0, 256); } g.fill(); } g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let sem = 11; export const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
const junta = (gs) => { const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) { const n = k === 'uv' ? 2 : 3, a = new Float32Array(gs.reduce((s, q) => s + q.attributes[k].count * n, 0)); let i = 0; for (const q of gs) { a.set(q.attributes[k].array, i); i += q.attributes[k].array.length; } g.setAttribute(k, new THREE.BufferAttribute(a, n)); } return g; };

// copa de árvore: ramos de folhas em cartões, com a luz de uma esfera
export function copa(n = 70, chato = .85, tam = .95) {
  const gs = [], v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), o = new THREE.Vector3(1, 1, 1), M4 = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996, s = .55 + .45 * Math.cbrt(rnd()); v.set(Math.cos(a) * r * s, y * s * chato, Math.sin(a) * r * s); const t = tam * (.75 + rnd() * .5), g = new THREE.PlaneGeometry(t, t).toNonIndexed(); q.setFromEuler(e.set(rnd() * 6.3, rnd() * 6.3, rnd() * 6.3)); g.applyMatrix4(M4.compose(v, q, o)); const P = g.attributes.position, N = g.attributes.normal; for (let k = 0; k < P.count; k++) { const x = P.getX(k), yy = P.getY(k) + .25, z = P.getZ(k), l = Math.hypot(x, yy, z) || 1; N.setXYZ(k, x / l, yy / l, z / l); } gs.push(g); }
  return junta(gs);
}
export const folhagem = (c = '#fff') => { const m = new THREE.MeshStandardMaterial({ color: c, map: tex('folhas'), alphaTest: .45, roughness: .75, side: THREE.DoubleSide }); // a luz vem da copa, dos dois lados do cartão
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal=normalize(vNormal);').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb*=1.35;'); }; return m; };
const obj = new THREE.Object3D(), cT = new THREE.Color();
export function espalha(geo, mat, lista, pai) { // [x,y,z, escala x,y,z, giro, cor]
  const m = new THREE.InstancedMesh(geo, mat, lista.length); lista.forEach(([x, y, z, a, b, c, g, cor], i) => { obj.position.set(x, y, z); obj.scale.set(a, b, c); obj.rotation.set(0, g || 0, 0); obj.updateMatrix(); m.setMatrixAt(i, obj.matrix); m.setColorAt(i, cT.set(cor || '#fff')); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; pai.add(m); return m; }

// tufos de grama de verdade perto da casa. fora(x, z) diz onde não nasce
export function gramado(x0, x1, z0, z1, fora, pai, dens = 95) {
  const gs = []; for (let i = 0; i < 6; i++) { const a = rnd() * 6.3, h = .035 + rnd() * .04, l = .006 + rnd() * .004, ox = (rnd() - .5) * .1, oz = (rnd() - .5) * .1, t = .035 * (rnd() - .3), c = Math.cos(a), s = Math.sin(a), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([ox - c * l, 0, oz - s * l, ox + c * l, 0, oz + s * l, ox - s * t, h, oz + c * t], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 2)); gs.push(g); }
  const n = Math.min(14000, (x1 - x0) * (z1 - z0) * dens | 0), L = []; for (let i = 0; i < n; i++) { const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0); if (fora(x, z)) continue; const s = .7 + rnd() * .8; L.push([x, .04, z, s, s, s, rnd() * 6.3, ['#6d8f35', '#7f9f40', '#58792b', '#93a84e'][rnd() * 4 | 0]]); }
  const m = espalha(junta(gs), new THREE.MeshStandardMaterial({ roughness: .9, side: THREE.DoubleSide }), L, pai); m.castShadow = false;
  m.material.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal=normalize(vNormal);'); }; return m;
}

// carro: carroceria lisa, feita por seções
export function fazCarro(tinta = '#C9CDD2') {
  const g = new THREE.Group(), pneu = new THREE.MeshStandardMaterial({ color: '#151515', roughness: .85 }), aro = new THREE.MeshStandardMaterial({ color: '#B9BDC2', roughness: .3, metalness: .85 }), corpo = new THREE.MeshStandardMaterial({ color: tinta, roughness: .24, metalness: .55, side: THREE.DoubleSide }), vid = new THREE.MeshStandardMaterial({ color: '#0D1216', roughness: .05, metalness: .5, side: THREE.DoubleSide }), preto = new THREE.MeshStandardMaterial({ color: '#141517', roughness: .55 });
  const casco = (S, mat, exp, seg = 28) => { // S: [z, meia largura, y baixo, y alto]
    const N = 44, P = [], I = [], cat = (k, t) => { const n = S.length - 1, f = t * n, i = Math.min(n - 1, f | 0), u = f - i, p = (j) => S[Math.max(0, Math.min(n, j))][k], a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2); return .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u); };
    for (let i = 0; i <= N; i++) { const t = i / N, z = cat(0, t), w = cat(1, t), y0 = cat(2, t), y1 = cat(3, t), my = (y0 + y1) / 2, hy = (y1 - y0) / 2; for (let j = 0; j <= seg; j++) { const a = j / seg * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), q = 2 / exp; P.push(Math.sign(c) * Math.abs(c) ** q * w * (1 - .07 * Math.max(0, s)), my + Math.sign(s) * Math.abs(s) ** q * hy, z); if (i < N && j < seg) { const k = i * (seg + 1) + j; I.push(k, k + 1, k + seg + 1, k + 1, k + seg + 2, k + seg + 1); } } }
    for (const [ini, inv] of [[0, 1], [N * (seg + 1), 0]]) { const k = P.length / 3; P.push(0, (S[inv ? 0 : S.length - 1][2] + S[inv ? 0 : S.length - 1][3]) / 2, S[inv ? 0 : S.length - 1][0]); for (let j = 0; j < seg; j++) inv ? I.push(k, ini + j + 1, ini + j) : I.push(k, ini + j, ini + j + 1); }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setIndex(I); b.computeVertexNormals(); const m = new THREE.Mesh(b, mat); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  casco([[-2.0, .74, .36, .9], [-1.94, .82, .28, .95], [-1.5, .86, .24, 1.0], [-.6, .87, .22, .97], [.4, .87, .22, .95], [1.1, .86, .24, .91], [1.7, .84, .27, .84], [1.94, .79, .3, .76], [2.0, .72, .36, .66]], corpo, 7, 40);
  casco([[-1.8, .6, .88, .95], [-1.5, .67, .88, 1.28], [-.95, .69, .88, 1.45], [-.1, .69, .88, 1.47], [.3, .68, .88, 1.36], [.72, .66, .88, 1.12], [1.08, .62, .84, .92]], vid, 4.5);
  casco([[-1.5, .58, 1.2, 1.3], [-1.2, .625, 1.32, 1.42], [-.6, .64, 1.4, 1.495], [-.1, .64, 1.4, 1.5], [.26, .6, 1.33, 1.41]], corpo, 3.5);
  const bx = (l, a, p, x, y, z, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(l, a, p), mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  const farol = new THREE.MeshStandardMaterial({ color: '#EEF3F7', roughness: .08, metalness: .4 }), lant = new THREE.MeshStandardMaterial({ color: '#8E1414', roughness: .2 });
  for (const s of [-1, 1]) { for (const z of [-1.24, 1.22]) { const ar = new THREE.Mesh(new THREE.CylinderGeometry(.37, .37, .06, 32).rotateZ(Math.PI / 2), preto), r = new THREE.Mesh(new THREE.CylinderGeometry(.315, .315, .19, 32).rotateZ(Math.PI / 2), pneu), a = new THREE.Mesh(new THREE.CylinderGeometry(.215, .2, .02, 28).rotateZ(Math.PI / 2), aro); ar.position.set(s * .845, .345, z); r.position.set(s * .785, .315, z); a.position.set(s * .882, .315, z); r.castShadow = true; g.add(ar, r, a); for (let k = 0; k < 5; k++) { const e = bx(.012, .055, .1, s * .892, .315 + Math.sin(k * 1.257) * .13, z + Math.cos(k * 1.257) * .13, preto); e.rotation.x = -k * 1.257; } }
    bx(.34, .1, .12, s * .56, .68, 1.93, farol).rotation.y = s * .22; bx(.26, .15, .1, s * .6, .8, -1.95, lant).rotation.y = -s * .15; bx(.17, .11, .09, s * .8, .98, .6, corpo); for (const z of [-.42, .46]) { bx(.01, .022, .14, s * .872, .8, z, aro); } for (const z of [-.86, .02, .82]) bx(.004, .5, .008, s * .872, .62, z, preto); for (const z of [-.78, .1]) bx(.02, .42, .05, s * .675, 1.15, z, preto); }
  bx(1.0, .1, .06, 0, .58, 1.985, preto); bx(1.3, .12, .06, 0, .4, 1.955, preto); bx(.4, .12, .02, 0, .42, 1.995, new THREE.MeshStandardMaterial({ color: '#DEDEDC', roughness: .5 })); bx(.4, .13, .02, 0, .6, -2.02, new THREE.MeshStandardMaterial({ color: '#DEDEDC', roughness: .5 }));
  return g;
}

// posição real do sol em Primavera do Leste (UTC-4). Devolve a direção na cena, com a frente da casa em +z.
const LAT = -15.56 * Math.PI / 180, LON = -54.30;
export function posSol(h, frente, data = new Date()) {
  const dia = (Date.UTC(data.getFullYear(), data.getMonth(), data.getDate()) - Date.UTC(data.getFullYear(), 0, 1)) / 864e5 + 1, B = 2 * Math.PI * (dia - 81) / 364, dec = 23.45 * Math.PI / 180 * Math.sin(2 * Math.PI * (284 + dia) / 365), eq = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B), hs = (h + (4 * (LON + 60) + eq) / 60 - 12) * Math.PI / 12;
  const alt = Math.asin(Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(hs)), leste = -Math.cos(dec) * Math.sin(hs), norte = Math.cos(LAT) * Math.sin(dec) - Math.sin(LAT) * Math.cos(dec) * Math.cos(hs), f = frente * Math.PI / 180;
  return new THREE.Vector3(-leste * Math.cos(f) + norte * Math.sin(f), Math.sin(alt), leste * Math.sin(f) + norte * Math.cos(f));
}
export const LADO = (g) => ['norte', 'nordeste', 'leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste'][Math.round(g / 45) % 8];
