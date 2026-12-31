// Passeio livre: tocar no chão para andar, arrastar para olhar, paredes e móveis seguram, portas abrem sozinhas.
import * as THREE from 'three';
const K = 10, R_PAREDE = .19, R_MOVEL = .13, V = 1.55;
export function criarAndar({ casa, cam, cena, suja, sala, calmo }) {
  let nav = null, rota = [], pos = new THREE.Vector3(), ang = 0, inc = -.06, alvoAng = null, giraV = 0, incV = 0, solto = true, virou = false, joy = [0, 0], tecla = {}, ligado = false, atual = -9;
  const olho = () => casa.off.y + 1.68;

  // ---------- mapa do que dá para pisar
  function mapa() {
    const [x0, x1, z0, z1] = casa.limite, ox = casa.off.x, oz = casa.off.z, w = Math.round((x1 - x0) * K), h = Math.round((z1 - z0) * K), duro = new Uint8Array(w * h), mov = new Uint8Array(w * h), cx = new THREE.Box3(), y0 = casa.off.y, q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3();
    const pinta = (M, a, b, c, d, r) => { const i0 = Math.max(0, Math.ceil((a - r - x0 - ox) * K - .5)), i1 = Math.min(w - 1, Math.floor((b + r - x0 - ox) * K - .5)), j0 = Math.max(0, Math.ceil((c - r - z0 - oz) * K - .5)), j1 = Math.min(h - 1, Math.floor((d + r - z0 - oz) * K - .5)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) M[j * w + i] = 1; };
    casa.grupo.updateMatrixWorld(true);
    const ve = (o, ehMovel) => { if (!o.visible || o === casa.telhado || o.userData.porta) return; if (o === casa.moveis || o === casa.carro) ehMovel = true;
      if (o.userData.r) { o.getWorldPosition(p); const r = o.userData.r * o.getWorldScale(new THREE.Vector3()).x; pinta(mov, p.x - r, p.x + r, p.z - r, p.z + r, R_MOVEL); }
      if (o.isMesh && !o.isInstancedMesh && !o.userData.passa) { cx.setFromObject(o); const a = cx.min.y - y0, b = cx.max.y - y0; if (a < 1.4 && b > .36 && o.material !== casa.M?.cortina) { o.getWorldQuaternion(q); e.setFromQuaternion(q, 'YXZ'); const torto = Math.abs(Math.sin(2 * e.y)) > .05; if (torto && !ehMovel) { o.geometry.computeBoundingBox(); const g = o.geometry.boundingBox, n = 24; for (let i = 0; i <= n; i++) { p.set(g.min.x + (g.max.x - g.min.x) * i / n, 0, 0).applyMatrix4(o.matrixWorld); pinta(duro, p.x - .05, p.x + .05, p.z - .05, p.z + .05, R_PAREDE - .03); } } else pinta(ehMovel ? mov : duro, cx.min.x, cx.max.x, cx.min.z, cx.max.z, ehMovel ? R_MOVEL : R_PAREDE); } }
      for (const f of o.children) ve(f, ehMovel); };
    ve(casa.grupo, false); const bl = new Uint8Array(w * h); for (let i = 0; i < bl.length; i++) bl[i] = duro[i] | mov[i];
    nav = { x0: x0 + ox, z0: z0 + oz, w, h, bl, duro };
  }
  const cel = (x, z) => { const i = Math.floor((x - nav.x0) * K), j = Math.floor((z - nav.z0) * K); return i < 0 || j < 0 || i >= nav.w || j >= nav.h ? -1 : j * nav.w + i; };
  const livre = (x, z) => { const c = cel(x, z); return c >= 0 && !nav.bl[c]; };
  const ponto = (c) => [nav.x0 + (c % nav.w + .5) / K, nav.z0 + ((c / nav.w | 0) + .5) / K];
  const reta = (a, b, M = nav.bl) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d * K * 1.6); for (let i = 1; i <= n; i++) { const c = cel(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n); if (c < 0 || M[c]) return i / n * d; } return 0; };
  function perto(x, z, M = nav.bl) { let m = -1, md = 1e9; const c0 = Math.round((x - nav.x0) * K), l0 = Math.round((z - nav.z0) * K); for (let j = Math.max(0, l0 - 25); j < Math.min(nav.h, l0 + 25); j++) for (let i = Math.max(0, c0 - 25); i < Math.min(nav.w, c0 + 25); i++) { const c = j * nav.w + i; if (M[c]) continue; const d = (i - c0) ** 2 + (j - l0) ** 2; if (d < md) { md = d; m = c; } } return m; }
  // alaga a partir de onde a pessoa está e devolve de onde veio cada ponto
  function alaga() { let ini = cel(pos.x, pos.z); if (ini < 0 || nav.bl[ini]) ini = perto(pos.x, pos.z); const de = new Int32Array(nav.w * nav.h).fill(-1), D = new Float32Array(nav.w * nav.h).fill(1e9); if (ini < 0) return { de, D, ini }; let f = [ini]; de[ini] = ini; D[ini] = 0; const W = nav.w, viz = [[1, 1], [-1, 1], [W, 1], [-W, 1], [W + 1, 1.41], [W - 1, 1.41], [-W + 1, 1.41], [-W - 1, 1.41]];
    while (f.length) { const n = new Set(); for (const c of f) { const i = c % W; for (const [o, k] of viz) { const v = c + o, iv = v % W; if (v < 0 || v >= de.length || Math.abs(iv - i) > 1 || nav.bl[v]) continue; if (k > 1 && (nav.bl[c + (iv - i)] || nav.bl[v - (iv - i)])) continue; const d = D[c] + k; if (d < D[v] - 1e-4) { D[v] = d; de[v] = c; n.add(v); } } } f = [...n]; }
    return { de, D, ini }; }
  function traca(A, fim) { const cs = []; let c = fim; while (c !== A.ini && c >= 0 && cs.length < 9000) { cs.push(c); c = A.de[c]; } cs.push(A.ini); cs.reverse(); const P = cs.map(ponto), s = [P[0]]; let i = 0; while (i < P.length - 1) { let j = Math.min(P.length - 1, i + 90); while (j > i + 1 && reta(P[i], P[j])) j--; s.push(P[j]); i = j; } s[0] = [pos.x, pos.z]; return s.slice(1); }
  function vai(x, z, olhar) { const A = alaga(); let m = -1, md = 1e9; const c0 = (x - nav.x0) * K, l0 = (z - nav.z0) * K; for (let c = 0; c < A.D.length; c++) if (A.D[c] < 1e9) { const d = (c % nav.w + .5 - c0) ** 2 + ((c / nav.w | 0) + .5 - l0) ** 2 + A.D[c] * .02; if (d < md) { md = d; m = c; } } if (m < 0) return; rota = traca(A, m); rota.olhar = olhar; marca.position.set(...ponto(m), 0).set(ponto(m)[0], casa.off.y + (casa.onde(...ponto(m)) >= 0 ? .145 : .075), ponto(m)[1]); marca.visible = !olhar; suja(); }
  // vai até o cômodo, para logo depois da porta e olha para dentro dele
  function comodo(i) { const s = casa.salas[i], A = alaga(), x = s.x + casa.off.x, z = s.z + casa.off.z; let m = -1, md = 1e9;
    for (let c = 0; c < A.D.length; c++) if (A.D[c] < 1e9) { const [a, b] = ponto(c); if (casa.onde(a, b) !== i) continue; const d = Math.hypot(a - x, b - z); if (d < md) { md = d; m = c; } }
    if (m < 0) return vai(x, z, [x, z]); let r = traca(A, m), ac = 0; const o = [r]; const fim = []; let u = [pos.x, pos.z]; // anda só até um pouco depois da entrada
    if (casa.onde(pos.x, pos.z) !== i) { for (const p of r) { const d = Math.hypot(p[0] - u[0], p[1] - u[1]), n = Math.max(1, Math.ceil(d * 10)); let para = false; for (let k = 1; k <= n; k++) { const q = [u[0] + (p[0] - u[0]) * k / n, u[1] + (p[1] - u[1]) * k / n]; if (casa.onde(...q) === i) { ac += d / n; if (ac > Math.min(1.1, Math.sqrt(s.area || 9) * .3)) { fim.push(q); para = true; break; } } } if (para) break; fim.push(p); u = p; } r = fim; }
    const f = r[r.length - 1] || [pos.x, pos.z]; let lx = x, lz = z; if (Math.hypot(x - f[0], z - f[1]) < .8) { let b = -9; const vem = r.length > 1 ? r[r.length - 2] : [pos.x, pos.z], hv = Math.hypot(f[0] - vem[0], f[1] - vem[1]) || 1; for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283, d = Math.min(4, reta(f, [f[0] + Math.sin(a) * 9, f[1] + Math.cos(a) * 9], nav.duro) || 9) + 1.6 * (Math.sin(a) * (f[0] - vem[0]) + Math.cos(a) * (f[1] - vem[1])) / hv; if (d > b) { b = d; lx = f[0] + Math.sin(a); lz = f[1] + Math.cos(a); } } } if (s.t === 'varanda' && s.area) { lx = f[0]; lz = f[1] + 9; } rota = r; rota.olhar = [lx, lz]; marca.visible = false; suja(); }

  // ---------- marcas no chão
  const mAnel = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .75, depthWrite: false }), marca = new THREE.Mesh(new THREE.RingGeometry(.13, .19, 36).rotateX(-Math.PI / 2), mAnel); marca.visible = false; cena.add(marca);

  // ---------- portas
  const portas = casa.folhas || []; const abreFecha = (dt) => { let m = false; for (const p of portas) { const d = Math.hypot(p.x + casa.off.x - pos.x, p.z + casa.off.z - pos.z), quer = p.travada != null ? p.travada : !p.ent || d < 2.3 || (rota.length && d < 3.2); const some = d < (p.l || .8) + .35 && !p.ent && quer; if (p.piv.visible === some) { p.piv.visible = !some; m = true; } const al = quer ? (p.ent ? p.ab : Math.sign(p.ab) * 1.5) : 0, k = p.piv.rotation.y; if (Math.abs(al - k) > .002) { p.piv.rotation.y = k + THREE.MathUtils.clamp(al - k, -dt * 2.4, dt * 2.4); m = true; } } return m; };

  const raio = new THREE.Raycaster(), pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), v = new THREE.Vector3();
  function toca(nx, ny) { // toque na tela: porta abre ou fecha, chão leva até lá
    raio.setFromCamera({ x: nx, y: ny }, cam); const d = raio.ray.direction, o = raio.ray.origin, yc = casa.off.y + .13;
    let ate = 14; if (d.y < -.02) ate = Math.min(ate, (o.y - yc) / -d.y * Math.hypot(d.x, d.z)); const h = Math.hypot(d.x, d.z) || 1, dir = [d.x / h, d.z / h], bate = reta([o.x, o.z], [o.x + dir[0] * ate, o.z + dir[1] * ate], nav.duro);
    let r = bate ? Math.max(.1, bate - .3) : ate; { // tocou em cima de um móvel ou muito perto: segue na mesma direção até o próximo espaço livre
      const b2 = reta([o.x, o.z], [o.x + dir[0] * 9, o.z + dir[1] * 9], nav.duro) || 9, bom = (q) => q > .55 && livre(o.x + dir[0] * q, o.z + dir[1] * q); if (!bom(r)) for (let q = Math.max(.6, r); q < b2 - .15; q += .1) if (bom(q)) { r = q; break; } }
    const q0 = [pos.x, pos.z]; vai(o.x + dir[0] * r, o.z + dir[1] * r); const u = rota[rota.length - 1]; if (!u || Math.hypot(u[0] - q0[0], u[1] - q0[1]) < .2) { rota = []; marca.visible = false; alvoAng = Math.atan2(dir[0], dir[1]); } return 'chão'; }
  const giro = (de, para) => { let d = (para - de) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
  const mira = () => { cam.position.set(pos.x, olho() + (casa.onde(pos.x, pos.z) < 0 && !casa.off.y ? -.08 : 0), pos.z); v.set(pos.x + Math.sin(ang) * Math.cos(inc), cam.position.y + Math.sin(inc), pos.z + Math.cos(ang) * Math.cos(inc)); cam.lookAt(v); };

  return {
    get ligado() { return ligado; }, get pos() { return pos; }, get andando() { return rota.length > 0 || !!(joy[0] || joy[1]); }, get nav() { return nav; }, toca, comodo, vai, mapa, alcanca(x, z) { const A = alaga(), c = perto(x, z); return c >= 0 && A.D[c] < 1e9; },
    liga(x, z, olharX, olharZ) { ligado = true; mapa(); const c = livre(x, z) ? cel(x, z) : perto(x, z), p = c >= 0 ? ponto(c) : [x, z]; pos.set(p[0], 0, p[1]); ang = Math.atan2(olharX - p[0], olharZ - p[1]); inc = -.05; alvoAng = null; rota = []; atual = -9; for (const q of portas) { delete q.travada; if (!q.ent) q.piv.rotation.y = Math.sign(q.ab) * 1.5; } mira(); suja(); },
    desliga() { ligado = false; rota = []; joy = [0, 0]; tecla = {}; marca.visible = false; for (const p of portas) p.piv.visible = true, p.piv.rotation.y = p.ent ? 0 : p.ab; },
    olha(dx, dy) { ang += dx; inc = THREE.MathUtils.clamp(inc + dy, -1.15, 1.05); alvoAng = null; virou = true; if (rota.length) rota.solto = true; suja(); },
    embala(a, b) { giraV = giraV * .5 + THREE.MathUtils.clamp(a, -7, 7) * .5; incV = incV * .5 + THREE.MathUtils.clamp(b, -3, 3) * .5; }, solta() { giraV = incV = 0; solto = false; }, larga() { solto = true; suja(); },
    joy(x, y) { joy = [x, y]; if (x || y) { rota = []; marca.visible = false; suja(); } }, tecla(k, on) { tecla[k] = on; if (on) { rota = []; marca.visible = false; } suja(); },
    passo(dt) { if (!ligado) return false; let m = abreFecha(dt) || virou; virou = false; if (solto && Math.abs(giraV) + Math.abs(incV) > .03) { ang += giraV * dt; inc = THREE.MathUtils.clamp(inc + incV * dt, -1.15, 1.05); const f = Math.exp(-dt * 5.5); giraV *= f; incV *= f; m = true; } let fx = joy[0] + (tecla.d ? 1 : 0) - (tecla.a ? 1 : 0), fy = joy[1] + (tecla.w ? 1 : 0) - (tecla.s ? 1 : 0); if (tecla.q || tecla.e) { ang += (tecla.q ? 1 : -1) * dt * 1.7; m = true; }
      if (fx || fy) { const n = Math.max(1, Math.hypot(fx, fy)), s = V * 1.15 * dt / n, dx = (Math.sin(ang) * fy - Math.cos(ang) * fx) * s, dz = (Math.cos(ang) * fy + Math.sin(ang) * fx) * s; if (livre(pos.x + dx, pos.z + dz)) { pos.x += dx; pos.z += dz; } else if (livre(pos.x + dx, pos.z)) pos.x += dx; else if (livre(pos.x, pos.z + dz)) pos.z += dz; m = true; }
      else if (rota.length) { let r = V * (calmo ? 3 : 1) * dt * Math.min(1.7, .9 + rota.length * .12); while (r > 0 && rota.length) { const [x, z] = rota[0], d = Math.hypot(x - pos.x, z - pos.z); if (d <= r) { pos.x = x; pos.z = z; r -= d; rota.shift(); } else { pos.x += (x - pos.x) / d * r; pos.z += (z - pos.z) / d * r; r = 0; } }
        if (!rota.solto && rota.length) { let i = 0, ac = 0, u = pos; while (i < rota.length - 1 && ac < 1.1) { ac += Math.hypot(rota[i][0] - u.x, rota[i][1] - u.z); u = { x: rota[i][0], z: rota[i][1] }; i++; } const [x, z] = rota[Math.min(i, rota.length - 1)]; if (Math.hypot(x - pos.x, z - pos.z) > .25) { ang += giro(ang, Math.atan2(x - pos.x, z - pos.z)) * Math.min(1, dt * 3.2); inc += (-.07 - inc) * Math.min(1, dt * 2); } }
        if (!rota.length) { marca.visible = false; if (rota.olhar && !rota.solto) alvoAng = Math.atan2(rota.olhar[0] - pos.x, rota.olhar[1] - pos.z); rota = []; } m = true; }
      if (alvoAng != null) { const d = giro(ang, alvoAng); ang += d * Math.min(1, dt * 3.5); inc += (-.1 - inc) * Math.min(1, dt * 3); if (Math.abs(d) < .01) alvoAng = null; m = true; }
      if (m) { mira(); const i = casa.onde(pos.x, pos.z); if (i !== atual) { atual = i; sala(i); } suja(); } return m; },
  };
}
