// Prédio interativo: régua de andares, vista de cada altura com a cidade real, apartamento que sai do prédio e apresentação automática.
import * as THREE from 'three';
const $ = (i) => document.getElementById(i), LIMA = '#C6FF3D', km = (d) => d < 950 ? `${Math.round(d / 10) * 10} m` : `${(d / 1000).toFixed(1).replace('.', ',')} km`;

export function criarAltura({ TORRE, casa, cam, cena, R, suja, calmo, estado, modo, setHora, pegaHora, quadroObra, obra, area, frente, lado }) {
  const N = TORRE.andares, V = { yaw: 0, inc: -.06, y: 0, vy: 0, vi: 0, seg: false, recuo: 0 }, reg = $('regua'), lug = $('lugares'); let cidade = null, mapaPronto = false;

  // ---------- régua
  reg.innerHTML = `<div class="tr">${Array.from({ length: N }, () => '<i></i>').join('')}</div><button id="rc" role="slider" aria-label="Andar" aria-orientation="vertical" aria-valuemin="1" aria-valuemax="${N}"><small>Andar</small><b></b></button>`;
  const chip = $('rc'), num = chip.querySelector('b'), marcas = [...reg.querySelectorAll('i')].reverse(), poeChip = () => { const i = TORRE.sel; chip.style.bottom = `${(i + .5) / N * 100}%`; num.textContent = i + 1; chip.setAttribute('aria-valuenow', i + 1); chip.setAttribute('aria-valuetext', `${i + 1}º andar, ${Math.round(TORRE.altura())} metros`); marcas.forEach((m, k) => m.classList.toggle('on', k <= i)); const p = $('pa'); if (p) { p.textContent = `${i + 1}º andar`; $('ph').textContent = `olhos a ${Math.round(TORRE.altura())} m do chão`; } };
  function vai(i) { i = THREE.MathUtils.clamp(Math.round(i), 0, N - 1); if (i === TORRE.sel) return; TORRE.escolhe(i); R.shadowMap.needsUpdate = true; TORRE.aoEscolher?.(); poeChip(); if (navigator.vibrate && V.dedo) navigator.vibrate(6); suja(3); }
  const daTela = (e) => { const r = reg.firstElementChild.getBoundingClientRect(); vai((r.bottom - e.clientY) / r.height * N - .5); };
  reg.addEventListener('pointerdown', (e) => { para(); V.dedo = true; reg.setPointerCapture(e.pointerId); reg.classList.add('ativa'); daTela(e); }); reg.addEventListener('pointermove', (e) => V.dedo && daTela(e)); for (const t of ['pointerup', 'pointercancel']) reg.addEventListener(t, () => { V.dedo = false; reg.classList.remove('ativa'); });
  chip.addEventListener('keydown', (e) => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 3, PageDown: -3 }[e.key]; if (d) { e.preventDefault(); vai(TORRE.sel + d); } if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); vai(e.key === 'Home' ? 0 : N - 1); } });

  // ---------- vista: a pessoa na varanda; mudar de andar sobe e desce como elevador panorâmico
  const varanda = casa.salas.find(s => s.t === 'varanda') || casa.salas[0], olho = () => TORRE.altura() + .12, no = () => estado.modo === 'vista';
  function camera() { const o = casa.off, a = V.yaw, i = V.inc; cam.position.set(varanda.x + o.x, V.y, varanda.z + o.z + varanda.p / 2 - 1.62 + V.recuo); cam.lookAt(cam.position.x + Math.sin(a) * Math.cos(i), V.y + Math.sin(i), cam.position.z + Math.cos(a) * Math.cos(i)); }
  function entraVista() { V.yaw = 0; V.inc = -.09 - .012 * TORRE.sel; V.y = olho(); V.recuo = 0; cam.fov = cam.aspect < 1 ? 74 : 58; cam.updateProjectionMatrix(); casa.setTour(false); camera(); }
  { const c = R.domElement, P = { id: null }; c.addEventListener('pointerdown', (e) => { para(); if (!no() || P.id != null) return; P.id = e.pointerId; P.x = e.clientX; P.y = e.clientY; P.t = e.timeStamp; V.vy = V.vi = 0; c.setPointerCapture?.(e.pointerId); });
    c.addEventListener('pointermove', (e) => { if (e.pointerId !== P.id || !no()) return; const k = Math.max(.003, 2.4 / innerWidth), dx = (e.clientX - P.x) * k, dy = (e.clientY - P.y) * 1.5 / innerHeight, dt = Math.max(5, e.timeStamp - P.t) / 1000; P.x = e.clientX; P.y = e.clientY; P.t = e.timeStamp; V.yaw += dx; V.inc += dy; V.vy = dx / dt; V.vi = dy / dt; suja(); });
    for (const t of ['pointerup', 'pointercancel']) c.addEventListener(t, (e) => { if (e.pointerId === P.id) { P.id = null; if (e.timeStamp - P.t > 80) V.vy = V.vi = 0; } }); }

  // ---------- nomes dos lugares na paisagem
  const pv = new THREE.Vector3(), fv = new THREE.Vector3(); let nomes = [];
  function comCidade(c) { cidade = c; mapaPronto = true; lug.innerHTML = ''; nomes = c.lugares.filter(l => l.d < 4600).sort((a, b) => a.d - b.d).map(l => { const e = document.createElement('div'); e.innerHTML = `<span>${l.n}<small>${km(l.d)}</small></span>`; e.style.visibility = 'hidden'; lug.append(e); return { ...l, e }; }); suja(); }
  function rotula() { const on = no() && mapaPronto; lug.hidden = !on; if (!on) return; const a = area(), oc = [], esq = a.dx < 0 ? innerWidth - a.w : 0; cam.getWorldDirection(fv);
    for (const l of nomes) { pv.set(l.x, 6, l.z).project(cam); const x = (pv.x + 1) / 2 * innerWidth, y = (1 - pv.y) / 2 * innerHeight, larg = l.larg ||= l.e.firstElementChild.offsetWidth || 90; let v = pv.z < 1 && x > esq + larg / 2 + 8 && x < esq + a.w - larg / 2 - 78 && y > 100 && y < a.h - 90 && oc.length < 7, h = 26; if (v) { while (h < 130 && oc.some(o => Math.abs(o[0] - x) < (o[2] + larg) / 2 + 6 && Math.abs(o[1] - (y - h)) < 40)) h += 42; if (h >= 130 || y - h < 90) v = false; }
      l.e.style.visibility = v ? 'visible' : 'hidden'; if (v) { oc.push([x, y - h, larg]); l.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; l.e.style.setProperty('--h', h + 'px'); l.e.style.zIndex = Math.max(1, 900 - Math.round(h)); } } }

  // ---------- painel de baixo
  const linha = (b) => `<div class="linha" style="align-items:center"><div class="alt" style="flex-wrap:wrap"><span id="pa"></span><small id="ph"></small></div>${b}</div>`;
  function controles(m, e) {
    if (m === 'fachada') { e.innerHTML = linha('<button class="bt" id="pv">Ver a vista</button>') + '<div class="ops"><button class="bt vaz peq" id="pt">Assistir apresentação</button><button class="bt vaz peq" id="pc">Cortar o prédio</button></div>'; $('pv').onclick = () => modo('vista'); $('pt').onclick = apresenta; $('pc').onclick = () => modo('corte'); }
    if (m === 'andares') { e.innerHTML = linha('<button class="bt" id="pe">Entrar</button>'); $('pe').onclick = () => modo('andar'); }
    if (m === 'vista') { const f = (h) => `${Math.floor(h)}h${String(Math.floor((h % 1) * 4) * 15).padStart(2, '0')}`; e.innerHTML = linha('<button class="bt" id="pe">Entrar</button>') + `<div class="rot" style="margin-top:8px"><label for="hv">Hora do dia</label><span id="hvt"></span></div><input type="range" class="ceuR" id="hv" min="6" max="21" step="0.05" value="${pegaHora()}"><p class="fonte">Frente para o ${lado(frente)}. Ponto de exemplo: a cidade ao longe é a do mapa; a quadra do prédio é ilustrativa. Mapa © OpenStreetMap, Microsoft e satélite CBERS-4A/INPE.</p>`; const t = () => $('hvt').textContent = f(pegaHora()); t(); $('hv').oninput = (ev) => { para(); setHora(+ev.target.value); t(); }; $('pe').onclick = () => modo('andar'); }
    poeChip();
  }

  // ---------- apresentação: obra, andares, apartamento, vista e fim de tarde
  let ap = null; const legenda = (t) => { $('legenda2').textContent = t || ''; $('legenda2').hidden = !t; };
  const S = THREE.MathUtils.smoothstep, CENAS = [
    [7, 'Hoje é só o terreno', (k, ini) => { if (ini) { modo('obra'); obra.on = false; } quadroObra(S(k, .16, .95)); legenda(k < .2 ? 'Hoje é só o terreno' : 'Amanhã, o prédio pronto'); }],
    [4.5, 'Escolha o andar', (k, ini) => { if (ini) modo('fachada'); vai(S(k, .05, .85) * (N - 1)); }],
    [5.5, 'O apartamento sai do prédio', (k, ini) => { if (ini) { vai(Math.round(N * .6)); modo('andares'); } }],
    [9, 'A vista muda a cada andar', (k, ini) => { if (ini) { vai(1); modo('vista'); setHora(9.5); } if (!ini) vai(1 + S(k, .12, .8) * (N - 2)); V.inc = -.09 - .1 * S(k, .2, 1); }],
    [7, 'Do fim da tarde até a noite', (k) => { const h = 15.8 + 3.9 * k; if (Math.abs(h - pegaHora()) > .045) setHora(h); V.yaw = .35 * S(k, 0, 1); V.inc = -.19 + .1 * k; suja(); }],
    [6, 'E a chegada em casa', (k, ini) => { if (ini) modo('andar'); }]];
  function apresenta() { para(); ap = { i: 0, t: 0, ini: true, hora: pegaHora() }; document.body.classList.add('apresenta'); dispatchEvent(new Event('resize')); suja(); }
  function para(fim) { if (!ap) return; const h = ap.hora; ap = null; obra.on = false; quadroObra(1); legenda(''); document.body.classList.remove('apresenta'); setHora(h); if (fim || estado.modo === 'obra') modo('fachada'); dispatchEvent(new Event('resize')); }
  function passaAp(dt) { const c = CENAS[ap.i], era = ap; ap.t += dt; const k = Math.min(1, ap.t / c[0]); if (ap.ini) legenda(c[1]); const ini = ap.ini; ap.ini = false; c[2](k, ini); if (ap !== era) return; if (k >= 1) { ap.i++; ap.t = 0; ap.ini = true; if (ap.i >= CENAS.length) para(true); } }

  return {
    controles, entraVista, comCidade, rotula, para, apresenta, get rodando() { return !!ap; }, vai, V, CENAS, cena: (i, k, ini) => CENAS[i][2](k, ini),
    aoModo(m) { reg.hidden = !['fachada', 'andares', 'vista', 'corte'].includes(m); document.body.classList.toggle('vista', m === 'vista'); TORRE.holo(m === 'fachada' ? 1 : 0); poeChip(); rotula(); },
    passo(dt) {
      if (ap) passaAp(dt); if (TORRE.anima(dt, calmo)) { if (estado.modo === 'andares') R.shadowMap.needsUpdate = true; suja(); }
      if (!no()) return; const alvo = olho(), d = alvo - V.y; if (Math.abs(d) > .002) { V.y = calmo ? alvo : V.y + d * (1 - Math.exp(-dt * 4.2)); suja(); } else V.y = alvo;
      const r = calmo ? 0 : Math.min(2.6, Math.abs(d) * 1.5); if (Math.abs(r - V.recuo) > .001) { V.recuo += (r - V.recuo) * (1 - Math.exp(-dt * 7)); suja(); }
      if (Math.abs(V.vy) + Math.abs(V.vi) > .01) { V.yaw += V.vy * dt; V.inc += V.vi * dt; const q = Math.exp(-dt * 4.5); V.vy *= q; V.vi *= q; suja(); }
      V.yaw = THREE.MathUtils.clamp(V.yaw, -1.25, 1.25); V.inc = THREE.MathUtils.clamp(V.inc, -.95, .5); camera();
    },
  };
}
