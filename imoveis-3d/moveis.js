// Móveis de verdade: peças modeladas por nós (mob/nexa.glb) e peças escaneadas de domínio público (Poly Haven, CC0).
// Frente da peça = +Z. Tudo em metros.
import * as THREE from 'three';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { MeshoptDecoder } from './vendor/meshopt_decoder.module.js';
import { real, tex, vesteLuz } from './real.js';

const L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), pega = (n) => L.loadAsync(`./mob/${n}.glb`), nos = {}, scans = {};
let avisa = () => {}; export const aoChegar = (f) => { avisa = f; };
export const acervo = { ok: false };
// espera só o pacote principal; se a internet falhar, a casa usa os móveis simples
export const carregaMoveis = () => acervo.p ||= Promise.race([pega('nexa').then(g => { g.scene.updateMatrixWorld(true); for (const o of g.scene.children) nos[o.name] = o; acervo.ok = true; }), new Promise(r => setTimeout(r, 15000))]).catch(() => {});

// ---------- estilos de decoração: só as cores mudam
export const ESTILOS = {
  natural: { nome: 'Natural', tecido: '#CFC5B4', boucle: '#EDE7DB', almofada: '#3B656A', almofada2: '#B07A55', edredom: '#D9D0C1', fronha: '#CBBFA9', manta: '#A56C4E', cabeceira: '#B3A28C', madeira: '#C79A68', movel: '#C99E6E', armario: '#EDE8DF', parede: '#D9CFBF', tapete: 'tapete1', ceramica: '#C8B79E', metal: '#B08D57', pe: '#4A3222', pedra: '#FFFFFF' },
  moderno: { nome: 'Moderno', tecido: '#6E7275', boucle: '#D8D5CF', almofada: '#1F2326', almofada2: '#B99A6B', edredom: '#8E9294', fronha: '#5B6064', manta: '#33383C', cabeceira: '#5A5F63', madeira: '#7A5337', movel: '#7E573B', armario: '#4A4E52', parede: '#8F9294', tapete: 'tapete2', ceramica: '#2C2E30', metal: '#2A2B2D', pe: '#1B1C1E', pedra: '#E9E7E4' },
  praia: { nome: 'Leve', tecido: '#EFEBE2', boucle: '#F3EFE7', almofada: '#6E93A6', almofada2: '#D9B98A', edredom: '#EDEAE3', fronha: '#C9D6DA', manta: '#86A5B0', cabeceira: '#D9C7A6', madeira: '#DDBB8B', movel: '#DDBC8F', armario: '#F4F2ED', parede: '#D5DEDF', tapete: 'tapete2', ceramica: '#EFEAE0', metal: '#C7B083', pe: '#C09A6A', pedra: '#FFFFFF' },
};
const penugem = (k) => (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ float fz=pow(1.-saturate(dot(normalize(normal),normalize(vViewPosition))),2.6); outgoingLight+=(reflectedLight.indirectDiffuse+reflectedLight.directDiffuse*.5)*fz*${k.toFixed(2)}; }\n#include <opaque_fragment>`); };
const pano = (c, t, m, forca = 1, k = .7, ex = {}) => real({ color: c, mapa: t === 'trico' ? undefined : t, relevo: t + '_n', forca, roughness: .96, envMapIntensity: .55, vertexColors: true, ...ex }, { m, ao: 4, uv: 'm', extra: penugem(k) });
const liso = (c, r, me = 0, ex = {}) => real({ color: c, roughness: r, metalness: me, vertexColors: true, ...ex }, { ao: 4 });

export function materiais() {
  const e = ESTILOS.natural, M = {
    tecido: pano(e.tecido, 'linho', .3, .9), boucle: pano(e.boucle, 'boucle', .24, 1.5, .9), almofada: pano(e.almofada, 'linho', .22, 1), almofada2: pano(e.almofada2, 'boucle', .2, 1.2), lencol: pano('#F6F4EF', 'linho', .16, .35, .5), edredom: pano(e.edredom, 'linho', .34, .6), fronha: pano(e.fronha, 'linho', .2, .7), manta: pano(e.manta, 'trico', .16, 1.3, .9), cabeceira: pano(e.cabeceira, 'boucle', .3, 1, .8),
    madeira: real({ color: e.madeira, mapa: 'veio', roughness: .5, vertexColors: true }, { m: 1.3, gira: true, ao: 4 }), marmore: real({ mapa: 'marmore', roughness: .16, vertexColors: true, envMapIntensity: 1.1 }, { m: 1.5, ao: 4 }), ceramica: liso(e.ceramica, .62), metal: liso(e.metal, .3, .85), pe: liso(e.pe, .5), inox: liso('#B9BCBF', .3, .75), inoxe: liso('#6A6D70', .45, .6), pretof: liso('#141517', .42, .2), vidrop: liso('#060708', .06, .2), ferro: liso('#1B1C1E', .7, .3), louca: liso('#FAFAF8', .12), loucac: liso('#D8DADC', .3, .2),
    galho: liso('#7A583A', .9), flor: liso('#E0BE93', .95), papel: liso('#EFE9DC', .95), capa1: liso('#2F5F69', .7), capa2: liso('#C8A47A', .7), capa3: liso('#8C4A33', .7),
    palhas: liso('#B98C58', .75), palha: new THREE.MeshStandardMaterial({ map: tex('palha'), alphaTest: .45, side: THREE.DoubleSide, roughness: .85, emissive: '#FFB468', emissiveMap: tex('palha'), emissiveIntensity: .35 }),
    cupula: new THREE.MeshStandardMaterial({ color: '#F3E6CF', roughness: .9, side: THREE.DoubleSide, emissive: '#FFC27A', emissiveIntensity: .35 }), luz: new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#FFD9A0', emissiveIntensity: 2.4 }) };
  M.palha.customProgramCacheKey = () => 'palha'; M.x = M.pe; const nada = new THREE.MeshBasicMaterial({ visible: false });

  // peça pronta como grupo. PE = medida de quem é escaneado: serve de volume enquanto carrega e para o passeio desviar
  const PE = { rack: [2.44, .68, .52], lounge: [.9, 1, .95], poltrona_m: [.82, .9, .9], estante: [2.3, 2.3, .6], planta: [.36, .5, .36], arvore: [.34, .5, .34], suculenta: 0, latao: 0, retrato: 0, tigela: 0, limao: 0, tabua: 0 };
  const LEVE = new Set(['toalha', 'chuveiro', 'torneira', 'cuba', 'pendente', 'vaso', 'livros', 'livros_pe', 'sol', 'abajur', 'coifa', 'pia', 'cooktop', 'forno', 'manta', 'almofada', 'almofada_l']); // não atrapalham quem anda
  const RED = { poltrona: .4, mesinha: .22, centro: .4, cadeira: .22 }; // redondos: desvio pelo raio, não pela caixa girada
  const troca = (g, no, cores) => no.traverse(o => { if (!o.isMesh) return; const nome = o.material.name, m = new THREE.Mesh(o.geometry, cores?.[nome] || M[nome] || o.material); m.applyMatrix4(o.matrixWorld); m.castShadow = !['luz', 'palha', 'cupula', 'vidrop'].includes(nome); m.receiveShadow = true; m.userData.passa = no.userData.passa || LEVE.has(no.name); g.add(m); });
  function peca(nome, cores) {
    const g = new THREE.Group(); g.name = nome; if (nos[nome]) { troca(g, nos[nome], cores); if (RED[nome]) { g.userData.r = RED[nome]; g.children.forEach(m => m.userData.passa = true); } return g; } if (!(nome in PE)) return g;
    if (PE[nome]) { const [l, a, p] = PE[nome], b = new THREE.Mesh(new THREE.BoxGeometry(l, a, p).translate(0, a / 2, 0), nada); g.add(b); }
    (scans[nome] ||= pega(nome).then(({ scene }) => { scene.updateMatrixWorld(true); scene.traverse(o => { if (o.isMesh) { const m = o.material; vesteLuz(m); if (m.map) m.map.anisotropy = 4; if (/leaves|folha/i.test(m.name) || m.alphaTest || m.transparent) { m.transparent = false; m.alphaTest = .5; m.side = THREE.DoubleSide; } } }); scene.userData.passa = true; return scene; })).then(s => { troca(g, s, cores); avisa(); }).catch(() => {});
    return g;
  }
  function estilo(nome) { const s = ESTILOS[nome] || e; for (const k of ['tecido', 'boucle', 'almofada', 'almofada2', 'edredom', 'fronha', 'manta', 'cabeceira', 'madeira', 'ceramica', 'metal', 'pe']) M[k].color.set(s[k]); M.marmore.color.set(s.pedra); return s; }
  const noite = (n, dentro) => { M.palha.emissiveIntensity = .3 + 1.5 * n; M.cupula.emissiveIntensity = .3 + 1.25 * n; M.luz.emissiveIntensity = 1.6 + 5 * n; };
  return { M, peca, estilo, noite };
}
