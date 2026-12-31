// Tour guiado: uma cena por cômodo, câmera deslizando devagar, corte suave entre elas. Começa à tarde e termina à noite.
import * as THREE from 'three';
const S = THREE.MathUtils.smoothstep, ORDEM = ['sala', 'jantar', 'cozinha', 'churrasco', 'gourmet', 'varanda', 'suite', 'quarto', 'banheiro', 'escritorio', 'servico', 'lavanderia'];
export function criarFilme({ cenas, salas, pe, off, apto, medidas: { L, F, P, recuo } }) {
  const lista = cenas.filter(c => ORDEM.includes(c.t)).sort((a, b) => ORDEM.indexOf(a.t) - ORDEM.indexOf(b.t)); if (!lista.length) return null;
  const SEG = 5.2, FORA = apto ? 0 : 4.5, FIM = 6, VEU = .32, dur = FORA + lista.length * SEG + FIM, v = new THREE.Vector3(), meio = new THREE.Vector3(0, 0, -(recuo + P / 2));
  const hora = (k) => 15.8 + 3.6 * k; // k: 0 no começo, 1 no fim
  function quadro(t, cam) {
    const s = Math.min(t * dur, dur - .001), veu = (a, b) => 1 - Math.min(1, (s - a) / VEU, (b - s) / VEU), retrato = cam.aspect < 1;
    if (s < FORA) { const k = S(s / FORA, 0, 1); cam.position.set((-L * .34 + L * .3 * k) * (retrato ? .6 : 1), 2.3 - .5 * k, (retrato ? 9.5 : 6.5) - 2.2 * k); cam.lookAt(0, 1.75, -recuo); return { nome: 'Chegando na casa', cena: -1, dentro: 0, hora: hora(0), veu: s > FORA - VEU ? veu(0, FORA) : 0 }; }
    const i = Math.floor((s - FORA) / SEG); if (i < lista.length) { const c = lista[i], a = FORA + i * SEG, k = (s - a) / SEG; cam.position.set(c.de[0] + (c.ate[0] - c.de[0]) * k + off.x, off.y + .13 + 1.42, c.de[1] + (c.ate[1] - c.de[1]) * k + off.z); cam.lookAt(c.alvo[0] + off.x, off.y + .13 + (retrato ? 1.12 : 1.02), c.alvo[1] + off.z); return { nome: salas[c.i].n, cena: i, sala: c.i, dentro: salas[c.i].ar ? .56 : 1, hora: hora((i + 1) / (lista.length + 1)), veu: veu(a, a + SEG) }; }
    const a = dur - FIM, k = (s - a) / FIM, d = Math.max(P * (retrato ? 1.05 : 1), L * (retrato ? 1.25 : .85)), g = -.35 + .5 * k; cam.position.set(Math.sin(g) * d * .5, d * 1.12 - k * .8, meio.z + Math.cos(g) * d * .5); cam.lookAt(meio); return { nome: apto ? 'O apartamento por cima' : 'A casa por cima', cena: lista.length, dentro: 0, cima: 1, hora: 16.6, veu: s < a + VEU ? veu(a, 1e9) : 0 };
  }
  return { dur, quadro, n: lista.length };
}

// escolhe de onde filmar cada cômodo: longe do assunto, fora dos móveis e com espaço para deslizar
export function enquadra({ x0, x1, z0, z1, usado, foco }) {
  const livre = (x, z, r = .24) => x > x0 + .34 && x < x1 - .34 && z > z0 + .34 && z < z1 - .34 && !usado.some(([a, b, c, d]) => x > a - r && x < b + r && z > c - r && z < d + r); let m = null;
  for (let x = x0 + .36; x < x1 - .34; x += .12) for (let z = z0 + .36; z < z1 - .34; z += .12) { if (!livre(x, z)) continue; const dx = foco[0] - x, dz = foco[1] - z, d = Math.hypot(dx, dz); if (d < .6) continue; const obliquo = Math.min(Math.abs(dx), Math.abs(dz)) / d, n = Math.min(d, 4.6) + obliquo * .9; if (!m || n > m.n) m = { n, x, z, dx: dx / d, dz: dz / d }; }
  if (!m) { const x = (x0 + x1) / 2, z = (z0 + z1) / 2; return { de: [x, z], ate: [x, z + .01], alvo: foco }; }
  let melhor = [m.x + m.dx * .25, m.z + m.dz * .25], q = 0; for (const s of [1, -1]) for (let k = .1; k <= .7; k += .1) { const a = m.x - m.dz * s * k, b = m.z + m.dx * s * k; if (!livre(a, b, .14)) break; if (k > q) { q = k; melhor = [a + m.dx * .12, b + m.dz * .12]; } }
  return { de: [m.x, m.z], ate: melhor, alvo: foco };
}
