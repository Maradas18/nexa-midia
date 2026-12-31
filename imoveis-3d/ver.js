import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { criarCasa } from './casa.js';
import { criarCasaPlanta } from './casa-planta.js';
import { criarBairro } from './bairro.js';
import { posSol, LADO, prontas, contato } from './real.js';
import { criarFino } from './fino.js';
import { criarAndar } from './andar.js';
import { criarAltura } from './altura.js';
import { criarFilme } from './filme.js';
import { criarPredio } from './predio.js';
import { carregaMoveis, aoChegar, ESTILOS } from './moveis.js';

const $ = (i) => document.getElementById(i);
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
const f2 = (n) => String(n).padStart(2, '0');

// ---------- dados: chegam da página principal (ou de quem abriu a prévia)
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const pede = (o) => parent !== window && parent.postMessage(o, location.origin === 'null' ? '*' : location.origin);
const X = await new Promise((ok) => { addEventListener('message', (e) => { if (e.source === parent && e.data?.tipo === 'imovel') ok(e.data); }); if (window.IMOVEL) ok(window.IMOVEL); pede({ tipo: 'pronto' }); });
const FOTOS = (X.fotos || []).map(f => ({ leg: f.leg || 'Foto do imóvel', src: f.blob ? URL.createObjectURL(f.blob) : f.src })), apto = X.im?.tipo === 'Apartamento', temObra = !apto, predio = X.predio || null, fixa = X.modelo === 'pioneiro';

// ---------- cena
const R = new THREE.WebGLRenderer({ canvas: $('cena'), antialias: true, powerPreference: 'high-performance' });
R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.toneMapping = THREE.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
const cena = new THREE.Scene(); cena.fog = new THREE.Fog('#cfe0f2', 150, 420);
const cam = new THREE.PerspectiveCamera(45, 1, .1, 900);
const orb = new OrbitControls(cam, R.domElement); orb.enableDamping = true; orb.dampingFactor = .08; orb.maxPolarAngle = 1.5; orb.rotateSpeed = .7;

const ceuU = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, sol: { value: new THREE.Vector3(0, 1, 0) }, sc: { value: new THREE.Color() } };
const ceu = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: ceuU,
  vertexShader: 'varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec3 p; uniform vec3 a,b,sol,sc;
    float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5);} float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){ vec3 d=normalize(p); vec3 c=mix(b,a,smoothstep(0.,.55,d.y)); float s=max(dot(d,sol),0.); c+=sc*(pow(s,350.)*1.2+pow(s,10.)*.22);
      if(d.y>.02){ vec2 q=d.xz/(d.y+.18)*1.6; float k=n(q)*.55+n(q*2.1)*.3+n(q*4.3)*.15; k=smoothstep(.5,.8,k)*smoothstep(.02,.25,d.y); c=mix(c,mix(b,vec3(1.),.35)+sc*.12,k*.6);}
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
ceu.renderOrder = -20; cena.add(ceu);
const hemi = new THREE.HemisphereLight('#fff', '#b8ada0', 1), sol = new THREE.DirectionalLight('#fff', 3);
sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -.0004; sol.shadow.normalBias = .04; cena.add(hemi, sol, sol.target);

await carregaMoveis();
const casa = fixa ? casaPioneiro() : criarCasaPlanta(X.plan, { apto: apto || !!predio }); cena.add(casa.grupo);
const TORRE = predio && criarPredio({ casa, R, ...predio }); if (TORRE) cena.add(TORRE.grupo);
const G = TORRE ? TORRE.medidas : casa.medidas, bairro = criarBairro({ larg: G.L, fundo: G.F }); cena.add(bairro.grupo); bairro.grupo.visible = !apto; bairro.frente(false);
if (apto) { const m = new THREE.Mesh(new THREE.CircleGeometry(400, 48).rotateX(-Math.PI / 2).translate(0, -.5, 0), new THREE.MeshStandardMaterial({ color: '#8C93A3', roughness: 1 })); m.receiveShadow = true; cena.add(m); }
let cidade = null; if (TORRE) { cam.far = 9000; ceu.material.depthTest = false; }
let envH = null; const pm = new THREE.PMREMGenerator(R); let envT = null;
function reflexo() { // céu daquela hora refletido nos vidros
  const p = pm, s = new THREE.Scene(); const m = ceu.clone(); m.scale.setScalar(.05); s.add(m);
  s.add(new THREE.Mesh(new THREE.CircleGeometry(25, 24).rotateX(-Math.PI / 2).translate(0, -3, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color('#8a7a68').multiplyScalar(.25 + .75 * Math.min(1, sol.intensity / 3)) }))); const t = p.fromScene(s, 0, .1, 100); cena.environment = t.texture; envT?.dispose(); envT = t; envH = hora;
}

// ---------- hora do dia
const HORAS = [[5.5, '#1b2f5c', '#c98a72', '#ff9a5a', .5], [6.6, '#5b8fd0', '#ffd2a1', '#ffb070', 1.7], [8.2, '#2f74cf', '#bcd9f2', '#ffe9cc', 3.7], [13, '#2769c4', '#b9d7f1', '#fff8ee', 4], [16.2, '#2f70c4', '#cfdde6', '#ffe0b4', 3.7], [17.6, '#4a6fae', '#ffbe84', '#ff9f56', 2.3], [18.4, '#2c437c', '#dc9a78', '#ff8a5a', .7], [19, '#101f45', '#4a4a72', '#9db8ff', .45], [19.6, '#0a1535', '#24345f', '#9db8ff', .45], [21, '#060d26', '#14234a', '#9db8ff', .45]];
const FRENTE = X.plan?.frente; let hora = FRENTE != null && FRENTE < 150 ? 8.2 : 16.2; const cA = new THREE.Color(), cB = new THREE.Color();
function setHora(h) {
  hora = h; let i = 0; while (i < HORAS.length - 2 && h > HORAS[i + 1][0]) i++;
  const p = HORAS[i], q = HORAS[i + 1], t = THREE.MathUtils.clamp((h - p[0]) / (q[0] - p[0]), 0, 1), mix = (k) => cA.set(p[k]).lerp(cB.set(q[k]), t);
  ceuU.a.value.copy(mix(1)); ceuU.b.value.copy(mix(2)); cena.fog.color.copy(ceuU.b.value); sol.color.copy(mix(3)); sol.intensity = THREE.MathUtils.lerp(p[4], q[4], t);
  const noite = THREE.MathUtils.smoothstep(h, 17.6, 19.2), a = (h - 5.7) / 13 * Math.PI, d = noite >= .95 ? new THREE.Vector3(-.5, .8, .5) : FRENTE != null ? posSol(h, FRENTE) : new THREE.Vector3(Math.cos(a), Math.max(.07, Math.sin(a) * 1.15), .62); if (noite < .95) d.y = Math.max(.05, d.y);
  d.normalize(); ceuU.sol.value.copy(d); ceuU.sc.value.copy(sol.color).multiplyScalar(noite >= .95 ? .06 : 1);
  sol.userData.d = d; hemi.color.copy(ceuU.a.value).lerp(cB.set('#ffffff'), .55); hemi.intensity = THREE.MathUtils.lerp(1.15, .5, noite); cena.environmentIntensity = THREE.MathUtils.lerp(.42, .07, noite);
  expo = THREE.MathUtils.lerp(.92, 1.15, noite); R.toneMappingExposure = expo; casa.setNoite(noite); TORRE?.setNoite(noite); if (TORRE && estado.modo === 'vista') casa.M.vidro.emissiveIntensity = 0; cidade?.noite(noite); cidade?.agua(ceuU.b.value); bairro.setNoite(noite); envHd = null; if (envH == null || Math.abs(envH - h) > .6) reflexo(); luzBase(); mirarSol(); suja();
}
// imagem parada: soma muitas luzes do céu e do sol, como em estúdio (fino.js)
const domo = new THREE.DirectionalLight('#fff', 0); domo.castShadow = true; domo.shadow.mapSize.set(1024, 1024); domo.shadow.bias = -.0006; domo.shadow.normalBias = .05; cena.add(domo, domo.target);
let expo = 1, hemiBase = 1, envBase = .42; function luzBase() { hemiBase = hemi.intensity; envBase = cena.environmentIntensity; }
const MEIO = -(G.recuo + G.P / 2), estado = { modo: apto ? 'dentro' : 'fachada' };
let foco = null; function mirarSol() { const c = sol.shadow.camera, l = foco ? foco[3] : TORRE ? 34 : Math.max(G.F, G.L) * .8 + 6; foco ? sol.target.position.set(foco[0], foco[1], foco[2]) : sol.target.position.set(0, TORRE ? 14 : 0, MEIO); sol.position.copy(sol.target.position).addScaledVector(sol.userData.d, 150);
  if (c.right !== l) { c.left = c.bottom = -l; c.right = c.top = l; c.near = 20; c.far = 320; c.updateProjectionMatrix(); const q = domo.shadow.camera; q.left = q.bottom = -l; q.right = q.top = l; q.near = 5; q.far = 160; q.updateProjectionMatrix(); } domo.target.position.copy(sol.target.position); R.shadowMap.needsUpdate = true; }

// ---------- câmera: cada vista diz o centro, a direção e a largura que precisa caber
const VISTAS = { fachada: [[0, 3, -4], [.3, .13, 1], G.L * 1.2], dentro: [[G.cx || 0, 0, MEIO], [.12, 1.5, 1], Math.max(G.W * 1.4, 7)], sol: [[0, 1, MEIO * .75], [.62, .5, 1], G.L * 1.75], obra: [[0, 1, MEIO * .8], [.62, .55, 1], G.L * 1.8] };
if (apto) VISTAS.sol = [[0, 0, MEIO], [.5, 1.1, 1], G.W * 1.5];
if (TORRE) Object.assign(VISTAS, TORRE.vistas);
// luz do teto com sombra: na imagem parada ela percorre o teto do cômodo e deixa a sombra macia de verdade
const lamp = new THREE.SpotLight('#FFE2C2', 0, 12, 1.32, .9, 1); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -.0012; lamp.shadow.normalBias = .02; lamp.shadow.camera.near = .08; cena.add(lamp, lamp.target);
let lampE = -1, conta = 0;
// andando: a luz do cômodo atual fica fixa no teto, já com sombra
function poeLamp() { const l = casa.luzes?.[0], s = l && casa.dentro && casa.salas[l.userData.i]; if (!s || s.ar) { lamp.intensity = 0; return; } const o = casa.off, f = casa.forca(l); lamp.position.set(s.x + o.x + .12, o.y + casa.pe - .1, s.z + o.z + .1); lamp.target.position.set(s.x + o.x, o.y, s.z + o.z); lamp.intensity = f * .72; l.intensity = f * .3; }
function lampada(i, n) {
  const at = casa.dentro && casa.poeLuz && estado.modo !== 'dentro' ? casa.onde(cam.position.x, cam.position.z) : -1, s = casa.salas?.[at]; if (!s || s.ar) return false;
  if (lampE < 0) lampE = cena.environmentIntensity; const viz = i % 4 === 3, k = viz ? 1 + (i >> 2) % 3 : 0, lz = casa.luzes[k], q = casa.salas[lz.userData.i] || s, o = casa.off, u = ((i * .7548777 + .21) % 1 - .5) * ((q.l || Math.sqrt(q.area || 6) * .8) - .5), v = ((i * .5698403 + .37) % 1 - .5) * ((q.p || Math.sqrt(q.area || 6) * .8) - .5), y = o.y + casa.pe - .1;
  casa.luzes.forEach(l => l.intensity = casa.forca(l) * .06); cena.environmentIntensity = lampE * .62; lamp.position.set(q.x + o.x + u, y, q.z + o.z + v); lamp.target.position.set(q.x + o.x + u * .7, o.y, q.z + o.z + v * .7); lamp.intensity = lz.visible ? casa.forca(lz) * (viz ? 12 : 4 / 3) * .95 : 0; return true;
}
const fino = criarFino(R, cena, cam, {
  luz(i, n) { // i-ésima direção do céu, distribuída por igual. Por dentro, a lâmpada refaz a sombra a cada passo; céu e sol, de vez em quando
    const dn = casa.dentro ? 1 : 0; hemi.intensity = hemiBase * (dn && ['tour', 'andar'].includes(estado.modo) ? .5 : .3); contato.uAOk.value = .55; const so = lampada(i, n); conta++; domo.shadow.autoUpdate = !so || conta % 3 === 1; sol.shadow.autoUpdate = !so || conta % 5 === 1;
    if (domo.shadow.autoUpdate) { const a = i * 2.39996 + .5, r = Math.sqrt((i + .5) / n), y = Math.sqrt(1 - r * r); domo.position.set(Math.cos(a) * r, y, Math.sin(a) * r).multiplyScalar(70).add(domo.target.position); domo.color.copy(hemi.color); domo.intensity = hemiBase * 1.5 * .8; }
    if (sol.shadow.autoUpdate) { const j = Math.sqrt((i * .618034) % 1) * .013, b = i * 4.1; sol.position.copy(sol.target.position).addScaledVector(sol.userData.d, 150); sol.position.x += Math.cos(b) * j * 150; sol.position.y += Math.sin(b) * j * 90; sol.position.z += Math.sin(b) * j * 150; } R.shadowMap.needsUpdate = true; },
  volta() { conta = 0; domo.shadow.autoUpdate = sol.shadow.autoUpdate = true; if (lampE >= 0) { cena.environmentIntensity = lampE; lampE = -1; casa.luzes.forEach(l => l.intensity = casa.forca(l)); poeLamp(); } domo.intensity = 0; hemi.intensity = hemiBase; contato.uAOk.value = 1; sol.position.copy(sol.target.position).addScaledVector(sol.userData.d, 150); R.shadowMap.needsUpdate = true; } });
let anim = null; aoChegar(() => { envHd = null; if (casa.dentro) luzDentro(1); R.shadowMap.needsUpdate = true; suja(); });
function vista(nome, seg = 1.5) {
  const [c, d, l] = VISTAS[nome], alvo = new THREE.Vector3(...c), v = THREE.MathUtils.degToRad(cam.fov) / 2, util = area();
  const hf = Math.tan(v) * util.w / innerHeight, dist = Math.max(l / 2 / hf, (nome === 'dentro' ? G.P * 1.12 : TORRE && nome !== 'andares' ? 64 : l * .62) / 2 / (Math.tan(v) * util.h / innerHeight));
  const pos = new THREE.Vector3(...d).normalize().multiplyScalar(dist).add(alvo);
  orb.minDistance = 5; orb.maxDistance = Math.max(75, dist * 1.3); orb.maxPolarAngle = apto ? 1.2 : TORRE ? 1.62 : 1.52;
  if (calmo || !seg) { cam.position.copy(pos); orb.target.copy(alvo); orb.update(); anim = null; suja(); return; }
  anim = { t: 0, seg, p0: cam.position.clone(), a0: orb.target.clone(), p1: pos, a1: alvo };
}
function area() { const r = $('painel').getBoundingClientRect(), lado = r.width < innerWidth * .7; return lado ? { w: innerWidth - r.width - 20, h: innerHeight, dx: (r.left < 60 ? -1 : 1) * r.width / 2, dy: 0 } : { w: innerWidth, h: innerHeight - r.height, dx: 0, dy: r.height / 2 }; }
function medir() { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); cam.aspect = w / h; const a = area(); document.body.style.setProperty('--pn', (a.dy ? innerHeight - a.h : 0) + 'px'); cam.setViewOffset(w, h, a.dx, a.dy, w, h); suja(); }

// ---------- animações de valor (telhado, obra)
let corte = 0, corteAlvo = 0, obra = { p: 1, on: false }, tour = { t: 0, on: false };
let quente = 0; function suja(n = 2) { quente = Math.max(quente, n); }

// ---------- tour: caminho pelos vãos das portas
let tourAt = -9, horaAntes = null; const filme = casa.cenas && !predio ? criarFilme({ ...casa, apto }) : null; if (filme) casa.tour.dur = filme.dur;
function quadroFilme(t) {
  const q = filme.quadro(t, cam), novo = q.cena !== tourAt; if (novo) { tourAt = q.cena; setHora(q.hora); const k = q.cima ? 1 : 0; casa.folhas.forEach(f => { if (!f.ent) f.piv.visible = !q.dentro; }); corte = corteAlvo = k; casa.setCorte(k); bairro.fios.visible = !k; casa.setTour(q.dentro > 0, 1); casa.dentro = q.dentro > .3; casa.poeLuz(q.sala); casa.setNoite(casa.noite); R.shadowMap.needsUpdate = true; }
  casa.dentro = q.dentro > .6; if (novo || t === 0) luzDentro(q.dentro); $('veu').style.opacity = calmo ? 0 : q.veu; return q; }
function quadroTour(t) {
  tour.t = t; let q; if (filme) { q = quadroFilme(t); plantinha(q); } else {
  q = casa.tour.quadro(t, cam); casa.setTour(true, t); const at = casa.onde(cam.position.x, cam.position.z), novo = at !== tourAt; if (t < .06 || t > .9 || novo) R.shadowMap.needsUpdate = true;
  if (novo && casa.poeLuz) { tourAt = at; casa.poeLuz(at); setHora(15.4 + 4 * Math.min(1, t / .8)); } // o passeio começa de tarde e termina de noite, com as luzes acesas
  casa.dentro = q.dentro > .3; casa.setNoite(casa.noite); luzDentro(q.dentro); plantinha(); }
  const b = $('tb'); if (b) { b.style.width = t * 100 + '%'; if ($('tl').textContent !== q.nome) $('tl').textContent = q.nome; } suja();
}

// luz de quem está dentro: menos céu, mais rebatida nas paredes (foto da sala usada como reflexo)
let envHd = null, envD = null; const rtC = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType }), cubo = new THREE.CubeCamera(.15, 120, rtC); cena.add(cubo);
const sondas = new Map(); // foto 360 de cada cômodo, usada como luz rebatida e reflexo; refeita quando muda a hora, o estilo ou chega um móvel
const comodoAt = () => { let i = estado.modo === 'tour' && filme ? casa.onde(cam.position.x, cam.position.z) : estado.modo === 'andar' || estado.modo === 'tour' ? casa.onde(cam.position.x, cam.position.z) : -1; if (!casa.salas[i] || casa.salas[i].ar) i = Math.max(0, casa.salas.findIndex(q => q.t === 'sala')); return i; };
function sonda() {
  if (envHd == null) { sondas.forEach(t => t.dispose()); sondas.clear(); envHd = hora; } const i = comodoAt(); envD = sondas.get(i); if (envD) return;
  const s = casa.salas[i], e = R.toneMappingExposure; cubo.position.set(s.x + casa.off.x, casa.off.y + 1.45, s.z + casa.off.z); cena.environment = envT.texture; cena.environmentIntensity = .3; hemi.intensity = THREE.MathUtils.lerp(.95, .3, casa.noite); hemi.color.set('#FFF8EE'); cubo.update(R, cena); envD = pm.fromCubemap(rtC.texture); sondas.set(i, envD); R.toneMappingExposure = e; }
function luzDentro(d) {
  const n = casa.noite; if (d > .5) { if (envHd !== hora) envHd = null; sonda(); } const den = d > .5 && envD; cena.environment = den ? envD.texture : envT.texture;
  hemi.intensity = THREE.MathUtils.lerp(1.15, .5, n) * (1 - .5 * d); hemi.color.copy(ceuU.a.value).lerp(cB.set('#ffffff'), .55).lerp(cB.set('#FFF6EA'), .85 * d);
  cena.environmentIntensity = den ? THREE.MathUtils.lerp(.85, .38, n) : THREE.MathUtils.lerp(.42, .07, n) * (1 - .3 * d); R.toneMappingExposure = expo * (1 + THREE.MathUtils.lerp(.38, -.12, n) * d); luzBase(); poeLamp();
}

// ---------- telas
const IC = { fachada: 'M3 11 12 4l9 7M5.5 9.5V20h13V9.5M10 20v-6h4v6', dentro: 'M4 5h16v14H4zM12 5v6M12 15v4M4 13h5M16 13h4', sol: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4', obra: 'M3 20h18M5 20V9h14v11M5 14.5h14M12 9v5.5M8.5 14.5V20M15.5 14.5V20M8 5h8', tour: 'M5 4.5v15l14-7.5z', fotos: 'M3.5 7h4l1.5-2.5h6L16.500 7h4v12.500h-17zM12 9.500a3.500 3.500 0 100 7 3.500 3.500 0 000-7z' };
IC.andar = 'M12 3.500a2 2 0 100 4 2 2 0 000-4zM9 21l2-6-2.500-2.500L10 8.500h3.500L16 12l2.500 1M13.500 14l2 7M8.500 12.500 6 13.500'; IC.vista = 'M2.5 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 9a3 3 0 100 6 3 3 0 000-6z'; IC.corte = 'M5 21V3h7v18M12 3l7 3v15H5M8 7h1.500M8 11h1.500M8 15h1.500'; IC.andares = 'M12 3 3 7.500l9 4.500 9-4.500zM3 12l9 4.500L21 12M3 16.500 12 21l9-4.500';
const MODOS = TORRE ? [['fachada', 'Prédio'], ['vista', 'Vista'], ['andares', 'Abrir'], ['andar', 'Entrar'], ['obra', 'Obra'], ['sol', 'Sol']] : [!apto && ['fachada', 'Fachada'], ['andar', 'Entrar'], ['dentro', 'Planta'], ['sol', 'Sol'], temObra && ['obra', 'Obra'], FOTOS.length && ['fotos', 'Fotos']].filter(Boolean);
const FASES = [[0, 'Terreno limpo'], [.1, 'Fundação'], [.2, 'Paredes subindo'], [.49, 'Laje e telhado'], [.6, 'Reboco'], [.74, 'Pintura e muro da frente'], [.84, 'Portas, vidros e acabamento'], [.96, 'Casa pronta']];
const fmt = (h) => `${Math.floor(h)}h${f2(Math.floor((h % 1) * 4) * 15)}`;
const periodo = (h) => h < 11.5 ? 'Manhã' : h < 13.5 ? 'Meio-dia' : h < 17 ? 'Tarde' : h < 18.8 ? 'Pôr do sol' : 'Noite';

function painel() {
  $('marca').innerHTML = `${esc(X.anunciante || 'Nexa Imóveis 3D')}<small>${esc(X.local || '')}</small>`;
  $('painel').innerHTML = `<div class="linha"><h1>${esc(X.titulo)}</h1><div class="preco">${esc(X.preco || '')}</div></div><ul class="ficha">${(X.ficha || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    <div id="modos">${MODOS.map(([k, n]) => `<button data-m="${k}" aria-pressed="${k === estado.modo}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[k]}"/></svg>${n}</button>`).join('')}</div><div id="ctrl"></div>
    ${X.zap ? `<div class="acoes"><a class="zap" id="zap" href="${esc(X.zap)}" target="_blank" rel="noopener">${esc(X.zapNome || 'Chamar no WhatsApp')}</a></div>` : ''}`;
  if ($('zap')) $('zap').onclick = () => pede({ tipo: 'zap' }); controles(); medir();
}
function controles() {
  const e = $('ctrl'), m = estado.modo;
  if (m === 'sol') { e.innerHTML = `<div class="rot"><label for="hora" id="hl"></label><small>${FRENTE != null ? 'Sol real de hoje, frente para o ' + LADO(FRENTE) : 'Posição do sol ilustrativa'}</small></div><input type="range" id="hora" min="6" max="21" step="0.05" value="${hora}">`; const l = () => $('hl').textContent = `${fmt(hora)} · ${periodo(hora)}`; l(); $('hora').oninput = (ev) => { setHora(+ev.target.value); l(); }; }
  else if (m === 'obra') { e.innerHTML = `<div class="tocador"><button class="bt" id="oplay"></button><div><div class="rot"><label for="ob" id="ol"></label></div><input type="range" id="ob" min="0" max="1" step="0.002"></div></div>`; $('ob').oninput = (ev) => { obra.on = false; quadroObra(+ev.target.value); }; $('oplay').onclick = () => { if (obra.p >= .999) obra.p = 0; obra.on = !obra.on; quadroObra(obra.p); }; quadroObra(obra.p); }
  else if (m === 'tour') { e.innerHTML = '<div class="tocador"><button class="bt" id="tp"></button><div><div class="rot"><span id="tl"></span></div><div class="barra"><i id="tb"></i></div></div></div>'; $('tp').onclick = () => { if (tour.t >= 1) tour.t = 0; tour.on = !tour.on; $('tp').textContent = tour.on ? 'Pausar' : 'Continuar'; suja(); }; $('tp').textContent = 'Pausar'; }
  else if (m === 'andar') ctrlAndar(e);
  else if (TORRE && ['fachada', 'andares', 'vista'].includes(m)) ALT.controles(m, e);
  else if (TORRE && m === 'corte') TORRE.controles(m, e, { suja: () => { R.shadowMap.needsUpdate = true; suja(); }, entrar: () => modo('andar') });
  else if (m === 'dentro') { e.innerHTML = `<div class="linha" style="align-items:center"><p style="margin:0">${casa.comodos.some(c => c.foto) ? 'Toque no cômodo para ver a foto real. ' : ''}${X.projeto ? 'Divisão conforme o projeto' : 'Medidas aproximadas'}, móveis só para noção de espaço.</p><button class="bt vaz" id="mov"></button></div>`; const t = () => $('mov').textContent = casa.moveis.visible ? 'Sem móveis' : 'Com móveis'; t(); $('mov').onclick = () => { casa.moveis.visible = !casa.moveis.visible; if (!apto) casa.carro.visible = casa.moveis.visible; R.shadowMap.needsUpdate = true; t(); suja(); }; }
  else e.innerHTML = `<p style="margin:0">Arraste para girar e use dois dedos para chegar perto. ${X.projeto ? 'Paredes, portas e fachada seguem as medidas do projeto; cores ilustrativas.' : 'Maquete ilustrativa, feita a partir da planta e das fotos.'}</p>`;
}
// ---------- plantinha no canto: mostra o cômodo em que a pessoa está
const PLT = $('planta2'); let pltAt = -9;
function montaPlantinha() { if (!casa.desenho || predio) { PLT.remove(); return; } const P = casa.desenho.flat(), x0 = Math.min(...P.map(p => p[0])), x1 = Math.max(...P.map(p => p[0])), z0 = Math.min(...P.map(p => p[1])), z1 = Math.max(...P.map(p => p[1])), f = .35; PLT.innerHTML = `<svg viewBox="${x0 - f} ${z0 - f} ${x1 - x0 + 2 * f} ${z1 - z0 + 2 * f}" role="img" aria-label="Planta com o cômodo atual">${casa.desenho.map((d, i) => `<polygon data-i="${i}" points="${d.map(p => p.map(v => v.toFixed(2)).join()).join(' ')}"/>`).join('')}<g id="eu"><path d="M0 0L-.95 -1.9A2.1 2.1 0 0 1 .95 -1.9Z"/><circle r=".3"/></g></svg><b id="pn"></b>`; PLT.classList.toggle('deitada', x1 - x0 > z1 - z0); PLT.onclick = (ev) => { const i = ev.target.dataset?.i; if (i && estado.modo === 'andar') { dica(); andar.comodo(+i); } }; }
const eixo = new THREE.Vector3();
function plantinha(q) { const on = estado.modo === 'andar' || estado.modo === 'tour' && !(q && q.sala == null); if (!PLT.isConnected) return; if (PLT.hidden === on) PLT.hidden = !on; if (!on) return; const x = cam.position.x - casa.off.x, z = cam.position.z - casa.off.z, i = casa.onde(cam.position.x, cam.position.z), f = cam.getWorldDirection(eixo); $('eu').setAttribute('transform', `translate(${x.toFixed(2)} ${z.toFixed(2)}) rotate(${(Math.atan2(f.x, -f.z) * 180 / Math.PI).toFixed(1)})`); if (i === pltAt) return; pltAt = i; PLT.querySelectorAll('polygon').forEach((p, k) => p.classList.toggle('aqui', k === i)); $('pn').textContent = i < 0 ? 'Lado de fora' : q ? `${q.cena + 1}/${filme.n} ${casa.salas[i].n}` : casa.salas[i].n; }
// ---------- estilo da decoração
let estiloAt = 'natural'; const estilos = () => casa.estilo ? `<div class="rot tit"><span>Decoração</span></div><div class="ops" data-g="est">${Object.entries(ESTILOS).map(([k, v]) => `<button class="bt vaz peq" data-e="${k}" aria-pressed="${k === estiloAt}">${v.nome}</button>`).join('')}</div>` : '';
document.addEventListener('click', (ev) => { const b = ev.target.closest('[data-e]'); if (!b) return; estiloAt = b.dataset.e; casa.estilo(estiloAt); envHd = null; luzDentro(casa.dentro ? 1 : 0); document.querySelectorAll('[data-e]').forEach(q => q.setAttribute('aria-pressed', q === b)); suja(); });
// ---------- passeio livre
const andar = criarAndar({ casa, cam, cena, suja, calmo, sala: (i) => { const s = casa.salas[i]; casa.dentro = !!s && !s.ar; casa.poeLuz?.(i); casa.setNoite(casa.noite); luzDentro(casa.dentro ? 1 : s?.ar ? .56 : 0); const l = $('al'); if (!l) return; l.innerHTML = s ? `${esc(s.n)}${s.area ? ` <small>${f1(s.area)} m²${s.l ? ` · ${f1(s.l, 2)} × ${f1(s.p, 2)} m` : ''}</small>` : ''}` : 'Do lado de fora'; if (TORRE) l.innerHTML += `<small>${TORRE.sel + 1}º andar, vista a ${Math.round(TORRE.altura())} m de altura</small>`; document.querySelectorAll('[data-c]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.c === i)); const at = document.querySelector(`[data-c="${i}"]`), tr = $('chips'); if (at) tr.scrollTo({ left: at.offsetLeft - tr.clientWidth / 2 + at.offsetWidth / 2, behavior: calmo ? 'instant' : 'smooth' }); } });
const f1 = (n, d = 1) => n.toFixed(d).replace('.', ','); let pisoAt = 'piso', medida = null;
function entraAndar() {
  anim = null; corte = corteAlvo = 0; casa.setCorte(0); cam.fov = innerWidth < innerHeight ? 78 : 62; cam.updateProjectionMatrix(); casa.setTour(true, 1); const e = casa.entra, o = casa.off; if (TORRE) foco = [o.x, o.y, o.z + MEIOC, 13];
  bairro.fios.visible = !!TORRE; const dentroJa = apto || TORRE, ini = dentroJa ? [e[0] + o.x, e[1] + o.z] : [e[0] + (e[0] > 0 ? -.2 : .2), Math.min(1.6, casa.limite[3] - .3)], s = casa.salas[Math.max(0, casa.onde(e[0] + o.x, e[1] + o.z))];
  if (!apto && !TORRE && casa.carro) { casa.carro.visible = true; }
  andar.liga(ini[0], ini[1], dentroJa ? s.x + o.x : e[0], dentroJa ? s.z + o.z : e[1]); if (!apto && !TORRE && !andar.alcanca(e[0], e[1])) { casa.carro.visible = false; andar.liga(ini[0], ini[1], e[0], e[1]); }
  if (dentroJa) for (const f of casa.folhas) if (f.ent) f.travada = false;
  setHora(hora); andar.passo(.001); andar.comodo(s.i); if (!dicaVista) avisa(matchMedia('(pointer:coarse)').matches ? 'Toque no chão para andar. Arraste para olhar.' : 'Clique no chão para andar e arraste para olhar. Setas também funcionam.');
}
function saiAndar() { andar.desliga(); avisa(''); limpaMedida(); casa.setTour(false); cam.fov = 45; cam.updateProjectionMatrix(); orb.target.set(0, 1.5, MEIO); bairro.fios.visible = true; }
const MEIOC = -(casa.medidas.recuo + casa.medidas.P / 2);
function ctrlAndar(e) {
  e.innerHTML = `<div class="linha" style="align-items:center"><button class="bt vaz peq" id="aSai">Sair</button><div class="onde" id="al" style="flex:1">Do lado de fora</div><button class="bt vaz peq" id="aMais" aria-expanded="false">Opções</button></div><div id="chips">${casa.salas.map(s => `<button data-c="${s.i}">${esc(s.n)}</button>`).join('')}</div>
    <div id="mais" hidden>${estilos()}<div class="rot tit"><label for="hora" id="hl"></label></div><input type="range" id="hora" min="6" max="21" step="0.05" value="${hora}"><div class="ops"><button class="bt vaz peq" id="aMov"></button><button class="bt vaz peq" id="aTour">Tour automático</button><button class="bt vaz peq" id="aMed">Medir</button></div>${casa.pisoSocial ? `<div class="ops" id="pisos">${[['piso', 'Porcelanato'], ['taco', 'Madeira'], ['cimento', 'Cimento queimado']].map(([k, n]) => `<button class="bt vaz peq" data-p="${k}" aria-pressed="${k === pisoAt}">${n}</button>`).join('')}</div>` : ''}</div>`;
  $('aSai').onclick = () => modo(TORRE ? 'andares' : apto ? 'dentro' : 'fachada');
  $('chips').onclick = (ev) => { const b = ev.target.closest('[data-c]'); if (b) { dica(); andar.comodo(+b.dataset.c); } };
  $('aMais').onclick = () => { const h = $('mais').hidden = !$('mais').hidden; $('aMais').setAttribute('aria-expanded', !h); $('aMais').textContent = h ? 'Opções' : 'Fechar'; medir(); };
  const l = () => $('hl').textContent = `${fmt(hora)} · ${periodo(hora)}`; l(); $('hora').oninput = (ev) => { setHora(+ev.target.value); luzDentro(casa.dentro ? 1 : 0); l(); };
  const mv = () => $('aMov').textContent = casa.moveis.visible ? 'Sem móveis' : 'Com móveis'; mv(); $('aMov').onclick = () => { casa.moveis.visible = !casa.moveis.visible; andar.mapa(); envHd = null; luzDentro(casa.dentro ? 1 : 0); R.shadowMap.needsUpdate = true; mv(); suja(); };
  $('aTour').onclick = () => modo('tour'); if (TORRE) $('aTour').remove(); $('aMed').onclick = () => { medida ? limpaMedida() : iniMedida(); };
  if ($('pisos')) $('pisos').onclick = (ev) => { const b = ev.target.closest('[data-p]'); if (!b) return; pisoAt = b.dataset.p; casa.pisoSocial(pisoAt); envHd = null; luzDentro(casa.dentro ? 1 : 0); $('pisos').querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', q === b)); suja(); };
}
// trena: dois toques mostram a distância
const trena = new THREE.Group(); trena.visible = false; cena.add(trena); { const m = new THREE.MeshBasicMaterial({ color: '#C6FF3D', depthTest: false }); for (let i = 0; i < 2; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.035, 16, 12), m); b.renderOrder = 9; trena.add(b); } const f = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, 1, 8), m); f.renderOrder = 9; trena.add(f); }
const avisa = (t) => { $('dica').innerHTML = t; $('dica').hidden = !t; };
function iniMedida() { medida = { p: [] }; $('aMed').setAttribute('aria-pressed', true); $('aMais').click(); avisa('Toque em dois pontos para medir'); }
function limpaMedida() { medida = null; trena.visible = false; $('aMed')?.setAttribute('aria-pressed', false); avisa(''); suja(); }
function pontoMedida(x, y) { const r = new THREE.Raycaster(); r.setFromCamera({ x, y }, cam); const a = r.intersectObject(casa.grupo, true).find(q => { let o = q.object; while (o) { if (!o.visible) return false; o = o.parent; } return true; }); if (!a) return; if (medida.p.length === 2) medida.p = []; medida.p.push(a.point.clone()); const [p, q] = medida.p, [b, c, f] = trena.children; trena.visible = true; b.position.copy(p); c.visible = f.visible = !!q; if (q) { c.position.copy(q); f.position.copy(p).add(q).multiplyScalar(.5); f.scale.y = p.distanceTo(q); f.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize()); avisa(`<b>${f1(p.distanceTo(q), 2)} m</b> <button id="mFim">Fechar trena</button>`); $('mFim').onclick = limpaMedida; } else avisa('Agora toque no segundo ponto'); suja(); }
let dicaVista = false; const dica = () => { if (!dicaVista) { dicaVista = true; if (!medida) avisa(''); } };
{ // dedo ou mouse: arrastar olha, toque anda
  const c = R.domElement, P = new Map(); let ini = null; const FOLGA = matchMedia('(pointer:coarse)').matches ? 16 : 6, no = () => estado.modo === 'andar';
  c.addEventListener('pointerdown', (e) => { if (!no()) return; P.set(e.pointerId, [e.clientX, e.clientY]); c.setPointerCapture?.(e.pointerId); andar.solta(); fino.segura(60); ini = { x: e.clientX, y: e.clientY, t: e.timeStamp, m: 0, id: e.pointerId, u: e.timeStamp }; });
  c.addEventListener('pointermove', (e) => { const u = P.get(e.pointerId); if (!no() || !u) return; const dx = e.clientX - u[0], dy = e.clientY - u[1]; P.set(e.pointerId, [e.clientX, e.clientY]); if (e.pointerId === ini.id) ini.m = Math.max(ini.m, Math.hypot(e.clientX - ini.x, e.clientY - ini.y)); if (ini.m > FOLGA) { const k = Math.max(.0032, Math.PI * .95 / innerWidth), kv = 1.9 / innerHeight, dtm = Math.max(4, e.timeStamp - ini.u) / 1000; ini.u = e.timeStamp; andar.olha(dx * k, dy * kv); andar.embala(dx * k / dtm, dy * kv / dtm); fino.segura(60); dica(); } });
  const fim = (e) => { if (!P.delete(e.pointerId) || !no() || !ini) return; if (e.type === 'pointerup' && ini.m > FOLGA && e.timeStamp - ini.u < 70) andar.larga(); if (e.type === 'pointerup' && ini.m <= FOLGA) { const a = area(), x = (e.clientX + a.dx) / innerWidth * 2 - 1, y = 1 - (e.clientY + a.dy) / innerHeight * 2; medida ? pontoMedida(x, y) : (andar.toca(x, y), dica()); } };
  c.addEventListener('pointerup', fim); c.addEventListener('pointercancel', fim);
  const TC = { w: 'w', arrowup: 'w', s: 's', arrowdown: 's', a: 'a', d: 'd', arrowleft: 'q', arrowright: 'e', q: 'q', e: 'e' }, tc = (on) => (e) => { const k = TC[e.key.toLowerCase()]; if (!k || !no() || /INPUT/.test(document.activeElement?.tagName)) return; e.preventDefault(); andar.tecla(k, on); dica(); };
  addEventListener('keydown', tc(true)); addEventListener('keyup', tc(false));
  const j = $('joy'), b = j.firstElementChild; let id = null; const mexe = (e) => { const r = j.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; const n = Math.max(1, Math.hypot(x, y)); x /= n; y /= n; b.style.transform = `translate(${x * 30}px,${y * 30}px)`; andar.joy(Math.abs(x) < .15 ? 0 : x, Math.abs(y) < .15 ? 0 : -y); };
  j.addEventListener('pointerdown', (e) => { id = e.pointerId; j.setPointerCapture(id); mexe(e); dica(); }); j.addEventListener('pointermove', (e) => e.pointerId === id && mexe(e)); for (const t of ['pointerup', 'pointercancel']) j.addEventListener(t, (e) => { if (e.pointerId === id) { id = null; b.style.transform = ''; andar.joy(0, 0); } });
}

function quadroObra(p) { obra.p = Math.min(1, Math.max(0, p)); (TORRE || casa).setObra(obra.p); R.shadowMap.needsUpdate = true; if ($('ob')) { $('ob').value = obra.p; $('ol').textContent = (TORRE ? TORRE.fases : FASES).filter(x => x[0] <= obra.p).pop()[1]; const b = obra.on ? 'Pausar' : obra.p >= .999 ? 'Construir' : 'Continuar'; if ($('oplay').textContent !== b) $('oplay').textContent = b; } suja(); }

function modo(m, seg) {
  if (m === 'fotos') return fotos(1);
  if (estado.modo === 'obra' && m !== 'obra') { obra.on = false; quadroObra(1); }
  if (estado.modo === 'tour' && m !== 'tour') { tour.on = false; $('veu').style.opacity = 0; casa.folhas.forEach(f => { f.piv.visible = true; }); corte = 0; casa.setCorte(0); if (horaAntes != null) { hora = horaAntes; horaAntes = null; setHora(hora); } casa.setTour(false); cam.fov = 45; cam.updateProjectionMatrix(); orb.target.set(0, 1.5, MEIO); }
  if (estado.modo === 'andar' && m !== 'andar') saiAndar(); if (estado.modo === 'vista' && m !== 'vista') { cam.fov = 45; cam.updateProjectionMatrix(); orb.target.set(0, 1.5, MEIO); }
  if (TORRE) { TORRE.modo(m); ALT.aoModo(m); if (m === 'andares') { VISTAS.andares = TORRE.foco(); TORRE.aoEscolher = () => { const [c] = TORRE.foco(), dy = c[1] - orb.target.y; anim = null; orb.target.y += dy; cam.position.y += dy; }; } corte = corteAlvo = m === 'andares' ? 1 : 0; }
  estado.modo = m; pltAt = -9; plantinha(); orb.enabled = !['tour', 'andar', 'vista'].includes(m); casa.dentro = m === 'dentro'; cena.environment = envT?.texture || null; document.body.classList.toggle('andando', m === 'andar'); foco = null; bairro.fios.visible = m !== 'dentro'; if (!TORRE) corteAlvo = m === 'dentro' ? 1 : 0;
  document.querySelectorAll('#modos button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === (m === 'tour' ? 'andar' : m))); controles(); medir(); if (m !== 'andar') setHora(m === 'fachada' || m === 'dentro' || m === 'obra' ? (m === 'fachada' ? hora : Math.min(hora, 16.6)) : hora);
  if (m === 'tour') { anim = null; corte = 0; casa.setCorte(0); cam.fov = innerWidth < innerHeight ? 82 : 60; cam.updateProjectionMatrix(); tour.on = true; horaAntes ??= hora; tourAt = -9; quadroTour(0); }
  else if (m === 'andar') entraAndar();
  else if (m === 'vista') { anim = null; ALT.entraVista(); const o = casa.off; foco = [o.x, o.y, o.z + MEIOC, 16]; mirarSol(); }
  else vista(m, seg);
  if (m === 'obra') { obra.p = 0; obra.on = true; quadroObra(0); }
}
$('painel').addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (b) modo(b.dataset.m); });
$('voltar').onclick = () => pede({ tipo: 'fechar' });

// ---------- fotos reais
let antes = null;
function fotos(n) {
  const t = $('trilho'); antes = document.activeElement; tour.on = false; if ($('tp')) $('tp').textContent = 'Continuar';
  t.innerHTML = FOTOS.map(f => `<figure><img loading="lazy" src="${esc(f.src)}" alt="${esc(f.leg)}"></figure>`).join('');
  $('foto').hidden = false; t.scrollTo({ left: (n - 1) * t.clientWidth, behavior: 'instant' }); legenda(); $('fechar').focus();
}
const atual = () => Math.round($('trilho').scrollLeft / $('trilho').clientWidth) + 1;
function legenda() { const n = Math.min(FOTOS.length, atual()); $('legenda').textContent = FOTOS[n - 1]?.leg || ''; $('conta').textContent = `${n} de ${FOTOS.length}`; }
const pular = (d) => $('trilho').scrollTo({ left: (atual() - 1 + d) * $('trilho').clientWidth, behavior: calmo ? 'instant' : 'smooth' });
const fechar = () => { $('foto').hidden = true; antes?.focus?.(); suja(); };
$('trilho').onscroll = legenda; $('ant').onclick = () => pular(-1); $('prox').onclick = () => pular(1); $('fechar').onclick = fechar;
addEventListener('keydown', (e) => { if ($('foto').hidden) return; if (e.key === 'Escape') fechar(); if (e.key === 'ArrowLeft') { e.preventDefault(); pular(-1); } if (e.key === 'ArrowRight') { e.preventDefault(); pular(1); } });

// ---------- rótulos sobre a cena
const rot = [];
const novo = (cl, html, pos, quando, toque) => { const b = document.createElement('button'); b.className = cl; b.innerHTML = html; if (!toque) b.style.pointerEvents = 'none'; b.onclick = toque; $('rotulos').append(b); rot.push({ b, pos, quando, base: cl === 'pino' }); };
for (const c of casa.comodos) novo('comodo', `<span>${esc(c.n)}</span>`, new THREE.Vector3(c.x, .9, -c.d), () => estado.modo === 'dentro' && corte > .9, c.foto && FOTOS[c.foto - 1] ? () => fotos(c.foto) : null);
const pv = new THREE.Vector3();
function rotulos() { const ocup = []; for (const r of rot) { let v = r.quando(), x, y; if (v) { pv.copy(r.pos).project(cam); x = (pv.x + 1) / 2 * innerWidth; y = (1 - pv.y) / 2 * innerHeight; v = pv.z < 1;
    if (v && !r.base) { r.l ||= r.b.offsetWidth; v = !ocup.some(o => Math.abs(o[0] - x) < (o[2] + r.l) / 2 - 6 && Math.abs(o[1] - y) < 25); if (v) ocup.push([x, y, r.l]); } } // some o que encostaria em outro
  r.b.style.visibility = v ? 'visible' : 'hidden'; if (v) r.b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,${r.base ? '-115%' : '-50%'})`; } }

R.domElement.addEventListener('pointerdown', () => { anim = null; });
orb.addEventListener('change', () => suja());
addEventListener('resize', () => { medir(); if (!['tour', 'andar', 'vista'].includes(estado.modo)) vista(estado.modo, 0); });

// ---------- laço: só desenha quando algo muda
const suave = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
function passo(dt) {
  if (anim) { anim.t = Math.min(1, anim.t + dt / anim.seg); const k = suave(anim.t); cam.position.lerpVectors(anim.p0, anim.p1, k); orb.target.lerpVectors(anim.a0, anim.a1, k); if (anim.t >= 1) anim = null; suja(); }
  if (corte !== corteAlvo) { corte = calmo ? corteAlvo : THREE.MathUtils.clamp(corte + Math.sign(corteAlvo - corte) * dt / 1.5, 0, 1); casa.setCorte(corte); R.shadowMap.needsUpdate = true; suja(); }
  if (obra.on) { quadroObra(obra.p + dt / 13); if (obra.p >= 1) { obra.on = false; quadroObra(1); } }
  if (tour.on && $('foto').hidden) { quadroTour(Math.min(1, tour.t + dt / casa.tour.dur)); if (tour.t >= 1) { tour.on = false; $('tp').textContent = 'Ver de novo'; } }
  ALT?.passo(dt);
  if (estado.modo === 'andar') { if (andar.passo(dt)) ritmo(dt); plantinha(); } else if (orb.enabled) orb.update(dt);
  if (quente > 0) { quente--; fino.zera(); R.render(cena, cam); rotulos(); ALT?.rotula(); }
  else if (!obra.on && !(cidade && !['andar', 'andares'].includes(estado.modo)) && !ALT?.rodando && !(tour.on && $('foto').hidden) && !document.hidden) fino.passo();
}
// aparelho apertado: baixa um pouco a nitidez enquanto anda, para não engasgar
let lentos = 0, quadros = 0; function ritmo(dt) { quadros++; if (dt > .03) lentos++; if (quadros < 24) return; const r = R.getPixelRatio(); if (lentos > 11 && r > 1) { R.setPixelRatio(Math.max(1, r - .3)); medir(); } quadros = lentos = 0; }
let ult = 0; const teste = new URLSearchParams(location.search).has('teste');
const laco = (t) => { if (window.maquete?.para) return void requestAnimationFrame(laco); passo(Math.min(.05, (t - ult) / 1000)); ult = t; requestAnimationFrame(laco); };

const ALT = TORRE && criarAltura({ TORRE, casa, cam, cena, R, suja, calmo, estado, modo, setHora, pegaHora: () => hora, quadroObra, obra, area, frente: FRENTE ?? 0, lado: LADO });
async function trazCidade() { // a cidade do mapa entra depois que o prédio já está na tela
  const { criarVista } = await import('./vista.js'), { C } = await import('./cidade-dados.js'), [lo, la] = predio.geo, L = 80; let viu = false;
  const c = await criarVista({ R, geo: [(lo - C.LO0) * C.KX, -(la - C.LA0) * C.KZ], frente: FRENTE ?? 0, centro: MEIO, livre: [-L, L, -72, 86], pronto: () => suja() }); cidade = c; cena.add(c.grupo); bairro.longe.forEach(m => m.visible = false); cena.fog.near = 700; cena.fog.far = 5200; c.noite(casa.noite); c.agua(ceuU.b.value); ALT.comCidade(c); envHd = null; suja(3);
}
sol.userData.d = new THREE.Vector3(0, 1, 0); casa.setCorte(0); casa.setObra(1); casa.setTour(false); TORRE?.setObra(1); TORRE?.modo('fachada');
await prontas(); montaPlantinha(); painel(); setHora(hora); if (apto) { corte = corteAlvo = 1; casa.setCorte(1); casa.dentro = true; casa.setNoite(0); } vista(estado.modo, 0);
passo(.016); $('carrega').classList.add('fim'); setTimeout(() => $('carrega').remove(), 700); ALT?.aoModo('fachada'); if (TORRE && predio.geo) window.maqCidade = trazCidade().catch(e => console.error(e)); pede({ tipo: 'aberto' });
// capa: foto da maquete para usar no cartão da vitrine
addEventListener('message', (e) => { if (e.source !== parent || e.data?.tipo !== 'capa') return; const c = capa(); c.toBlob(b => pede({ tipo: 'capa', blob: b }), 'image/jpeg', .85); });
function capa(m = 'dentro', w = 1200, h = 900, hr = 16.6, larg) { document.body.classList.add('capa'); const antes = [corte, hora]; setHora(hr); const k = m === 'dentro' ? 1 : 0; casa.setCorte(k); R.shadowMap.needsUpdate = true; R.setPixelRatio(1); R.setSize(w, h, false); cam.fov = 40; cam.aspect = w / h; cam.clearViewOffset(); const [c, d, l] = VISTAS[m], t = Math.tan(THREE.MathUtils.degToRad(20)); let dir = m === 'dentro' ? [.75, 1.15, 1] : d; const dist = Math.max((larg || l * (m === 'dentro' ? 1.15 : 1)) / 2 / t / cam.aspect, (m === 'dentro' ? G.P * 1.05 : 0) / 2 / t); cam.position.set(...dir).normalize().multiplyScalar(dist).add(new THREE.Vector3(...c)); cam.lookAt(...c); cam.updateProjectionMatrix(); const some = [bairro.fios, m === 'fachada' && casa.carro].filter(Boolean), era = some.map(x => x.visible); some.forEach(x => x.visible = false); fino.agora(32); some.forEach((x, i) => x.visible = era[i]); const o = document.createElement('canvas'); o.width = w; o.height = h; o.getContext('2d').drawImage(R.domElement, 0, 0); casa.setCorte(antes[0]); setHora(antes[1]); R.setPixelRatio(Math.min(devicePixelRatio, 2)); cam.fov = 45; document.body.classList.remove('capa'); medir(); return o; }
if (teste) window.maquete = { ALT, orb, lamp, lampada, andar, TORRE, sala: (i) => { andar.comodo(i); for (let k = 0; k < 900; k++) andar.passo(.03); }, luzDentro, fino, cam, sol, hemi, cena, passo, modo, setHora, quadroObra, quadroTour, obra, tour, vista, capa, R, corte: (k) => { corte = corteAlvo = k; casa.setCorte(k); R.shadowMap.needsUpdate = true; }, suja, casa, olha: (x, y, z, a, b, c) => { anim = null; cam.position.set(x, y, z); orb.target.set(a, b, c); orb.update(); } };
else requestAnimationFrame(laco);

// ---------- casa do Pioneiro, modelada à mão, com o tour dela
function casaPioneiro() {
  const c = criarCasa(), w = (x, y, d) => new THREE.Vector3(x - 6, y, -d); c.grupo.position.x = -6; c.medidas = { L: 12, F: 25, W: 9.9, P: 12.5, recuo: 5 };
  c.comodos = [['Garagem', 1.7, 6.6, 16], ['Sala', 4.9, 9.6, 4], ['Cozinha', 1.9, 12.4, 7], ['Lavanderia', 1.5, 14.9, 15], ['Quarto', 8.3, 6.6, 11], ['Banheiro', 8, 9.1, 13], ['Quarto', 8.3, 11.6, 12], ['Suíte', 7.7, 15.2, 9], ['Banheiro', 4.1, 16.9, 10], ['Quintal', 6, 21.5, 18]].map(([n, x, d, foto]) => ({ n, x: x - 6, d, foto }));
  const CAM = [w(8.5, 5, -12), w(3, 2, -4.5), w(2.2, 1.65, 2), w(1.7, 1.6, 5.7), w(3.3, 1.6, 6.65), w(4.6, 1.6, 7.0), w(5, 1.6, 9.3), w(4.5, 1.6, 11.3), w(3.2, 1.6, 12), w(2, 1.6, 12.5), w(1.6, 1.6, 14.1), w(1.65, 1.6, 17.3), w(3.4, 1.8, 20.3), w(6.2, 3.4, 22.6), w(9.5, 9.5, 26), w(15, 17, 24)];
  const OLH = [w(5, 1.5, 4), w(2.4, 1.5, 8), w(2.4, 1.45, 9), w(4.6, 1.4, 6.9), w(6, 1.35, 8.2), w(4.9, 1.3, 13), w(4.4, 1.35, 13), w(1.4, 1.35, 12), w(.4, 1.35, 11.8), w(1.2, 1.4, 16), w(1.7, 1.35, 20), w(3, 1.3, 23), w(6.5, 1.4, 21), w(5.2, 1.6, 16), w(5, 0, 12), w(5.5, 0, 11)];
  const cCam = new THREE.CatmullRomCurve3(CAM, false, 'centripetal'), cOlh = new THREE.CatmullRomCurve3(OLH, false, 'centripetal');
  const PARADAS = [[0, 'Chegando na casa'], [.13, 'Garagem coberta'], [.22, 'Sala com forro de gesso e LED'], [.41, 'Cozinha com churrasqueira'], [.56, 'Lavanderia coberta'], [.69, 'Quintal nos fundos'], [.86, 'A casa vista de cima']];
  const o = new THREE.Vector3(), s = THREE.MathUtils.smoothstep;
  // passeio livre
  c.off = new THREE.Vector3(); c.limite = [-6, 6, -25, 2.2]; c.entra = [-2.7, -6.8]; const N = [...c.comodos.slice(0, 9).map(q => q.n), 'Sala de jantar'];
  c.salas = c.cs.map((q, i) => ({ i, n: N[i], t: { churrasco: 'cozinha', servico: 'lavanderia' }[q.t] || q.t, x: q.x + q.l / 2 - 6, z: q.y + q.p / 2 - 17.5, l: q.l, p: q.p, area: 0, ar: i === 0 })); c.salas.push({ i: 10, n: 'Quintal', t: 'varanda', x: 0, z: -21.5, area: 0, ar: true }); c.grupo.traverse(o => { if (o.name === 'telhado') c.telhado = o; });
  c.onde = (x, z) => { const d = -z; if (Math.abs(x) > 6 || d < 5) return -1; if (d > 17.5) return 10; return c.cs.findIndex(q => x >= q.x - 6 && x <= q.x + q.l - 6 && z >= q.y - 17.5 && z <= q.y + q.p - 17.5); };
  c.tour = { dur: 40, quadro(t, cam) { cCam.getPoint(t, cam.position); cOlh.getPoint(t, o); cam.lookAt(o); return { nome: PARADAS.filter(x => x[0] <= t).pop()[1], dentro: s(t, .13, .2) * (1 - s(t, .62, .7)) }; } };
  return c;
}
