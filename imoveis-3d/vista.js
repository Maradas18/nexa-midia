// A cidade de verdade em volta do prédio: satélite, ruas, casas e árvores do mapa, giradas para a frente do prédio.
// O miolo (leitura, ruas, casas, árvores) é o mesmo de cidade.js.
import * as THREE from 'three';
import { C, B } from './cidade-dados.js';
import { copa, folhagem } from './real.js';
const { X0, Z0, W, H } = C, U = { noite: { value: 0 } }, dedo = matchMedia('(pointer:coarse)').matches;

export async function criarVista({ R, geo: [gx, gz], frente, centro, livre: [lx0, lx1, lz0, lz1], pronto }) {
const bruto = await new Response(new Blob([Uint8Array.from(atob(B), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
const D = new DataView(bruto); let o = 0; const u8 = () => D.getUint8(o++), u16 = () => { const v = D.getUint16(o, true); o += 2; return v; }, i16 = () => { const v = D.getInt16(o, true); o += 2; return v; }, px = () => u16() * .2 + X0, pz = () => u16() * .2 + Z0;
const [nR, nP, nT, nS, nA, nE] = [0, 4, 8, 12, 16, 20].map(i => D.getUint32(i, true)); o = 24;
const LADO = 600, NX = Math.ceil(W / LADO), NZ = Math.ceil(H / LADO), qd = Array.from({ length: NX * NZ }, (_, i) => ({ i, cx: X0 + (i % NX + .5) * LADO, cz: Z0 + ((i / NX | 0) + .5) * LADO, casas: [], arv: [] }));
const qDe = (x, z) => qd[Math.min(NX - 1, Math.max(0, (x - X0) / LADO | 0)) + NX * Math.min(NZ - 1, Math.max(0, (z - Z0) / LADO | 0))];
for (let i = 0; i < nR; i++) { const x = px(), z = pz(), w = u16() * .05, d = u16() * .05, an = u16() / 65535 * Math.PI, h = u8() / 10, k = u8(), c = [u8(), u8(), u8()]; qDe(x, z).casas.push({ x, z, w, d, an, h, t: k % 4, est: k > 3, c, area: w * d }); }
for (let i = 0; i < nP; i++) { const x = px(), z = pz(), h = u8() / 10, t = u8(), n = u8(), c = [u8(), u8(), u8()], p = []; for (let k = 0; k < n; k++) p.push([i16() / 50, i16() / 50]); let a = 0; p.forEach((q, k) => { const r = p[(k + 1) % n]; a += q[0] * r[1] - r[0] * q[1]; }); if (a < 0) p.reverse(); qDe(x, z).casas.push({ x, z, h, t, c, p, area: Math.abs(a / 2) }); }
for (let i = 0; i < nT; i++) { const x = px(), z = pz(), s = u8() / 30; qDe(x, z).arv.push([x, z, s]); }
const vias = []; for (let i = 0; i < nS; i++) { const l = u8() / 10, terra = u8(), cl = u8(), mao = u8(), nome = u16(), n = u16(), p = []; for (let k = 0; k < n; k++) p.push([px(), pz()]); vias.push({ l, terra, cl, mao, nome, p }); }
const aguas = []; for (let i = 0; i < nA; i++) { const n = u16(), p = []; for (let k = 0; k < n; k++) p.push([px(), pz()]); aguas.push(p); }
const f = frente * Math.PI / 180, cena = new THREE.Group(), co = Math.cos(f), si = Math.sin(f);
// ponto do mapa -> cena (z = para onde o prédio olha)
const paraCena = (x, z) => { const e = x - gx, n = gz - z; return [-e * co + n * si, e * si + n * co + centro]; };
cena.rotation.y = f + Math.PI; { const [x, z] = paraCena(0, 0); cena.position.set(x, -.3, z); }
const dentro = (x, z) => { const [a, b] = paraCena(x, z); return a > lx0 && a < lx1 && b > lz0 && b < lz1; };
for (const q of qd) { q.casas = q.casas.filter(c => !dentro(c.x, c.z)); q.arv = q.arv.filter(a => !dentro(a[0], a[1])); }
const carrega = new THREE.TextureLoader(), foto = (u) => new Promise((ok) => carrega.load(u, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); ok(t); }, undefined, () => ok(null)));
const BASE = new THREE.Color('#7F644A');
const borda = (m) => { m.onBeforeCompile = (s) => { s.uniforms.uB = { value: BASE }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position.xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;uniform vec3 uB;float hq(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float rq(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hq(i),hq(i+vec2(1,0)),f.x),mix(hq(i+vec2(0,1)),hq(i+vec2(1,1)),f.x),f.y);}').replace('#include <map_fragment>', `#include <map_fragment>\nvec2 eb=vec2(${(W / 2).toFixed(1)},${(H / 2).toFixed(1)})-abs(vW-vec2(${(X0 + W / 2).toFixed(1)},${(Z0 + H / 2).toFixed(1)}));float fg=length(fwidth(vW)),pg=smoothstep(1.6,.25,fg);if(pg>0.)diffuseColor.rgb*=1.+pg*((rq(vW*.45)-.5)*.3+(rq(vW*1.7)-.5)*.26+(rq(vW*5.)-.5)*.22*smoothstep(.5,.12,fg));diffuseColor.rgb=mix(uB,diffuseColor.rgb,smoothstep(0.,420.,min(eb.x,eb.y)));`); }; return m; };
const fora = new THREE.Mesh(new THREE.PlaneGeometry(60000, 60000).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: BASE, depthWrite: false })); fora.renderOrder = -6; cena.add(fora);
await Promise.all([0, 1, 2, 3].map(async (k) => { const i = k % 2, j = k >> 1, t = await foto(`mapa/s${j}${i}.webp`), m = new THREE.Mesh(new THREE.PlaneGeometry(W / 2, H / 2).rotateX(-Math.PI / 2).translate(X0 + W * (i + .5) / 2, 0, Z0 + H * (j + .5) / 2), borda(new THREE.MeshLambertMaterial({ map: t, depthWrite: false }))); m.renderOrder = -5; m.receiveShadow = false; cena.add(m); }));

// ---------- ruas
{
  const faz = (sel, larg, y, cor) => {
    const P = [], N = [], V = [], K = [], I = [];
    for (const r of vias) { if (!sel(r)) continue; const p = r.p, l = larg(r) / 2, ini = P.length / 3; let s = 0; const c = cor(r);
      for (let i = 0; i < p.length; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]; let dx = b[0] - a[0], dz = b[1] - a[1]; const n = Math.hypot(dx, dz) || 1; dx /= n; dz /= n; if (i) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); const e = r.cl ? (i === 0 ? -l * .8 : i === p.length - 1 ? l * .8 : 0) : 0;
        for (const k of [-1, 1]) { P.push(p[i][0] + dx * e - dz * l * k, y, p[i][1] + dz * e + dx * l * k); N.push(0, 1, 0); V.push(k * l, s); K.push(...c, r.terra ? 0 : r.cl >= 2 ? (r.mao ? 2 : 3) : r.cl ? 1 : 0); }
        if (i) { const q = ini + i * 2; I.push(q - 2, q - 1, q, q - 1, q + 1, q); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); g.setAttribute('tinta', new THREE.Float32BufferAttribute(K, 4)); g.setIndex(I); return g;
  };
  const mat = () => { const m = new THREE.MeshLambertMaterial({ depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 }); m.onBeforeCompile = (s) => { s.uniforms.noite = U.noite; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tinta;varying vec4 vT;varying vec2 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=tinta;vR=uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vT;varying vec2 vR;uniform float noite;').replace('#include <color_fragment>', `diffuseColor.rgb=vT.rgb;float fw=fwidth(vR.x),pt=smoothstep(.5,.12,fw);
      diffuseColor.rgb*=1.+.06*sin(vR.y*.11)*sin(vR.y*.037+vR.x*.4);
      if(vT.a>2.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.55,.12),pt*step(abs(vR.x),.09)*step(fract(vR.y/6.),.5)); else if(vT.a>1.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75),pt*step(abs(vR.x),.08)*step(fract(vR.y/6.),.45));`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(vT.a>.5){float lz=abs(fract(vR.y/34.)-.5)*34.;totalEmissiveRadiance+=noite*vec3(1.,.70,.36)*(.05+.62*exp(-lz*lz/38.)*exp(-vR.x*vR.x/14.)*smoothstep(3.,.4,fw)+.13*smoothstep(.4,3.,fw));}'); }; return m; };
  const L = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, AS = L('#565659'), AV = L('#4C4D51'), TE = L('#A8653C'), CA = L('#A9A297');
  [[faz(r => !r.terra && (r.cl === 1 || r.cl === 2), r => r.l + 3.4, .02, () => CA), -4], [faz(r => r.terra, r => r.l * .8, .03, () => TE), -3.5], [faz(r => !r.terra && !r.cl, r => r.l, .035, () => L('#77746F')), -3.2], [faz(r => !r.terra && r.cl, r => r.l, .04, r => r.cl > 1 ? AV : AS), -3]].forEach(([g, n]) => { const m = new THREE.Mesh(g, mat()); if (n === -4) { m.geometry.attributes.tinta.array.forEach((v, i, a) => { if (i % 4 === 3) a[i] = .6; }); } m.renderOrder = n; m.receiveShadow = true; m.frustumCulled = false; cena.add(m); });
  const ma = new THREE.MeshPhongMaterial({ color: '#3F6E70', specular: '#A9C4D6', shininess: 60, depthWrite: false }); cena.userData.agua = ma; for (const p of aguas) { const s = new THREE.Shape(p.map(q => new THREE.Vector2(q[0], -q[1]))); const m = new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), ma); m.position.y = .03; m.renderOrder = -4.5; cena.add(m); }
}


const matCasa = new THREE.MeshLambertMaterial({ vertexColors: true });
matCasa.onBeforeCompile = (s) => { s.uniforms.noite = U.noite;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tp;varying vec4 vP;varying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=tp;vQ=uv;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vP;varying vec2 vQ;uniform float noite;float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}').replace('#include <color_fragment>', `#include <color_fragment>
    float tk=floor(vP.x+.5),fq=max(fwidth(vQ.x),fwidth(vQ.y)),pt=smoothstep(.55,.12,fq),acesa=0.;
    if(tk<.5){float n=floor(vP.z/34.),ce=max(1.,floor(vP.w*.5/3.3)),lg=vP.w*.5/ce,ix=floor(vQ.x/lg);float an=floor(vQ.y/2.95),hv=vQ.y-an*2.95,r=hs(vec2(ix+an*7.,vP.y));vec2 d=abs(vec2(vQ.x-(ix+.5)*lg,hv-1.6));
      float porta=step(.8,r)*step(an,.5);vec2 mei=mix(vec2(.72,.55),vec2(.5,1.05),porta);if(porta>.5)d.y=abs(hv-1.05);float j=step(d.x,mei.x)*step(d.y,mei.y)*step(.22,r)*step(vQ.y,vP.z*.1-.35);
      vec3 vd=mix(vec3(.10,.13,.16),vec3(.20,.12,.07),porta*step(.9,r));diffuseColor.rgb=mix(diffuseColor.rgb,vd,j*pt+(1.-pt)*.13);acesa=(j*pt+(1.-pt)*.26)*step(.42,hs(vec2(ix*3.+an,vP.y+1.7)))*(1.-porta*.6);
      diffuseColor.rgb*=mix(.72,1.,smoothstep(0.,.9,vQ.y));}
    else if(tk<1.5){diffuseColor.rgb*=1.-.10*pt*step(.5,fract(vQ.x/.9));diffuseColor.rgb*=mix(.75,1.,smoothstep(0.,1.4,vQ.y));}
    else if(tk<2.5){diffuseColor.rgb*=1.-pt*(.16*step(.55,fract(vQ.x/.42))+.07*step(.8,fract(vQ.y/.5)));diffuseColor.rgb*=.94+.12*hs(floor(vQ*1.4)+vP.y);}
    else {diffuseColor.rgb*=1.-pt*.09*step(.5,fract(vQ.x/(tk<3.5?.6:1.1)));}`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=noite*acesa*vec3(1.9,1.22,.6);'); };
const PAR = ['#EFE7D8', '#E8DCC4', '#F3F1EC', '#DDD6C8', '#E9CFA6', '#D8E0DC', '#E6C9B2', '#F0E3B8', '#CFD6DE', '#D9B59A'].map(h => new THREE.Color(h)), corS = new THREE.Color();
function montaCasas(q) {
  const P = [], N = [], K = [], V = [], T = [], I = []; let n = 0; const v = (x, y, z, nx, ny, nz, c, u, w, tp) => { P.push(x - q.cx, y, z - q.cz); N.push(nx * 127, ny * 127, nz * 127, 0); K.push(c[0], c[1], c[2], 255); V.push(u, w); T.push(...tp); return n++; };
  const b8 = (c) => { const k = c.clone(); return [k.r * 255, k.g * 255, k.b * 255]; };
  for (const c of q.casas) { const sm = (c.x * 7.13 + c.z * 3.77) % 251, se = Math.abs(sm | 0), galpao = c.t === 2; corS.setRGB(c.c[0] / 255, c.c[1] / 255, c.c[2] / 255, THREE.SRGBColorSpace); const tel = corS.clone(), hs = {}; tel.getHSL(hs); if (c.t === 0) tel.lerp(new THREE.Color('#A5522F'), .5); else tel.setHSL(hs.h, hs.s * .55, Math.min(.86, hs.l * 1.12)); const kT = b8(tel), kP = b8(galpao ? tel.clone().lerp(new THREE.Color('#D5D8D8'), .55) : PAR[se % PAR.length]);
    const can = c.p ? c.p : [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const co = Math.cos(c.an), si = Math.sin(c.an), x = a * c.w / 2, z = b * c.d / 2; return [x * co - z * si, x * si + z * co]; });
    const m = can.length, tp = [galpao ? 1 : 0, se, Math.round(c.h * 10), 0];
    for (let i = 0; i < m; i++) { const a = can[i], b = can[(i + 1) % m], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < .05) continue; const nx = dz / l, nz = -dx / l, t = [tp[0], tp[1], tp[2], Math.min(255, Math.round(l * 2))], y = c.h, A = v(c.x + a[0], 0, c.z + a[1], nx, 0, nz, kP, 0, 0, t); v(c.x + b[0], 0, c.z + b[1], nx, 0, nz, kP, l, 0, t); v(c.x + b[0], y, c.z + b[1], nx, 0, nz, kP, l, y, t); v(c.x + a[0], y, c.z + a[1], nx, 0, nz, kP, 0, y, t); I.push(A, A + 2, A + 1, A, A + 3, A + 2); }
    const tr = [c.t === 0 ? 2 : galpao ? 4 : 3, se, 0, 0];
    if (c.p) { const f = THREE.ShapeUtils.triangulateShape(can.map(a => new THREE.Vector2(a[0], a[1])), []), A = n, y = c.h + .02; can.forEach(a => v(c.x + a[0], y, c.z + a[1], 0, 1, 0, kT, a[0], a[1], tr)); for (const t of f) I.push(A + t[0], A + t[2], A + t[1]); continue; }
    const be = galpao ? .3 : .55, co = Math.cos(c.an), si = Math.sin(c.an), hw = c.w / 2 + be, hd = c.d / 2 + be, y0 = c.h - .05, sub = hd * (c.t === 0 ? .42 : galpao ? .16 : .2), y1 = y0 + sub, cum = c.t === 0 && se % 3 ? Math.max(.2, hw - hd) : hw, w = (x, z) => [c.x + x * co - z * si, c.z + x * si + z * co], inc = Math.hypot(hd, sub);
    for (const s of [-1, 1]) { const ny = hd / inc, nh = sub / inc * s, nx = -si * nh, nz = co * nh, p = [w(-hw, s * hd), w(hw, s * hd), w(cum, 0), w(-cum, 0)], A = v(p[0][0], y0, p[0][1], nx, ny, nz, kT, -hw, 0, tr); v(p[1][0], y0, p[1][1], nx, ny, nz, kT, hw, 0, tr); v(p[2][0], y1, p[2][1], nx, ny, nz, kT, cum, inc, tr); v(p[3][0], y1, p[3][1], nx, ny, nz, kT, -cum, inc, tr); s > 0 ? I.push(A, A + 1, A + 2, A, A + 2, A + 3) : I.push(A, A + 2, A + 1, A, A + 3, A + 2); }
    for (const s of [-1, 1]) { const f = hw - cum, em = f < .05, k = em ? kP : kT, t = em ? [1, se, 0, 0] : tr, L2 = Math.hypot(f, sub), nh = em ? s : sub / L2 * s, ny = em ? 0 : f / L2, x = em ? s * c.w / 2 : s * hw, a = w(x, -hd), b = w(x, hd), e = w(em ? x : s * cum, 0), A = v(a[0], y0, a[1], co * nh, ny, si * nh, k, -hd, 0, t); v(b[0], y0, b[1], co * nh, ny, si * nh, k, hd, 0, t); v(e[0], y1, e[1], co * nh, ny, si * nh, k, 0, L2, t); s > 0 ? I.push(A, A + 2, A + 1) : I.push(A, A + 1, A + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(N), 4, true)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(K), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(V), 2)); g.setAttribute('tp', new THREE.BufferAttribute(new Uint8Array(T), 4)); g.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(I), 1) : new THREE.BufferAttribute(new Uint16Array(I), 1)); g.computeBoundingSphere();
  const me = new THREE.Mesh(g, matCasa); me.position.set(q.cx, 0, q.cz); me.castShadow = me.receiveShadow = true; me.matrixAutoUpdate = false; me.updateMatrix(); cena.add(me); q.malha = me;
}
// ---------- árvores
const gA = new THREE.IcosahedronGeometry(1, 1); { const p = gA.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .22 * Math.sin(x * 9 + z * 7 + y * 5); p.setXYZ(i, x * k, (y * .82 + .95), z * k); } for (let i = 0; i < p.count; i++) { const n = new THREE.Vector3(p.getX(i), (p.getY(i) - .8) * 1.2, p.getZ(i)).normalize(); gA.attributes.normal.setXYZ(i, n.x, n.y, n.z); } const c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.fill(.55 + .42 * Math.min(1, p.getY(i) / 1.5), i * 3, i * 3 + 3); gA.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
const matA = new THREE.MeshLambertMaterial({ vertexColors: true });
// de longe a copa ganha folhagem no brilho; de perto vira folha de verdade
matA.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=(instanceMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vF;float hf(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.55);}float nf(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hf(i),hf(i+vec3(1,0,0)),f.x),mix(hf(i+vec3(0,1,0)),hf(i+vec3(1,1,0)),f.x),f.y),mix(mix(hf(i+vec3(0,0,1)),hf(i+vec3(1,0,1)),f.x),mix(hf(i+vec3(0,1,1)),hf(i+vec3(1,1,1)),f.x),f.y),f.z);}').replace('#include <color_fragment>', '#include <color_fragment>\n{float fw=length(fwidth(vF)),a=nf(vF*.75),b=nf(vF*2.3);diffuseColor.rgb*=mix(1.,.42+1.15*a,smoothstep(2.2,.5,fw))*mix(1.,.6+.8*b,smoothstep(.8,.2,fw));}'); };
const gF = copa(dedo ? 26 : 34, .82, 1.02), matF = folhagem('#cfe0ae');
function montaArv(q, perto, lista) {
  if (!(lista || q.arv).length) return; const a = lista || q.arv; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; }
  const m = new THREE.InstancedMesh(perto ? gF : gA, perto ? matF : matA, a.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  a.forEach(([x, z, t], i) => { const r = Math.abs(Math.sin(x * 1.7 + z * 2.3)); m.setMatrixAt(i, M.compose(p.set(x, perto ? t * .8 : 0, z), Q.setFromAxisAngle(Y, r * 9), s.set(t, t * (.62 + r * .38), t))); m.setColorAt(i, perto ? c.setHSL(.2 + r * .07, .3 + r * .12, .5 + (r * 7 % 1) * .22) : c.setHSL(.225 + r * .06, .3 + r * .12, .15 + (r * 7 % 1) * .09)); }); m.castShadow = true; m.receiveShadow = false; m.computeBoundingSphere(); m.visible = false; cena.add(m); q.mata = m;
}
const alcance = dedo ? 1700 : 2900, ordem = qd.map(q => [Math.hypot(q.cx - gx, q.cz - gz), q]).filter(([d]) => d < alcance).sort((a, b) => a[0] - b[0]);
let k = 0; for (const [d, q] of ordem) { if (q.casas.length) { montaCasas(q); q.malha.castShadow = q.malha.receiveShadow = false; } if (d < (dedo ? 1000 : 1700)) { const R1 = dedo ? 240 : 420, pt = [], lg = []; for (const a of q.arv) (Math.hypot(a[0] - gx, a[1] - gz) < R1 ? pt : lg).push(a); for (const [l, p] of [[pt, true], [lg, false]]) if (l.length) { q.mata = null; montaArv(q, p, l); q.mata.visible = true; q.mata.castShadow = false; } } if (++k % 6 === 0) { pronto?.(); await new Promise(r => setTimeout(r)); } }
const lugares = C.lug.filter(l => !/Cemitério|Batalhão/.test(l[1])).map(([t, n, x, z]) => { const [a, b] = paraCena(x, z); return { n, t, x: a, z: b, d: Math.hypot(x - gx, z - gz) }; });
return { grupo: cena, lugares, noite: (n) => { U.noite.value = n * 3.2; }, agua: (c) => { const m = cena.userData.agua; m.emissive.copy(c).multiplyScalar(.24); m.color.set('#2F5A5C'); } };
}
