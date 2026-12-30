// Conversa com o servidor. Sem servidor (página de teste), guarda tudo neste aparelho.
import { SEMENTE } from './semente.js';
export const NEXA_ZAP = '66992135933';
export const PADRAO = { casa: 497, ate: 150, mes: 49 };
export const TIPOS_IMOVEL = ['Casa', 'Sobrado', 'Apartamento', 'Prédio ou condomínio', 'Terreno ou loteamento'];
export function orcar(im, p = PADRAO) {
  if (TIPOS_IMOVEL.indexOf(im.tipo) > 2) return { sob: true, criacao: 0, mes: 0 };
  const a = +im.area || 0; return { sob: false, criacao: Math.round(p.casa * Math.max(1, a / p.ate)), mes: p.mes };
}
export const STATUS = { novo: 'Recebido', criando: 'Montando o 3D', aprovacao: 'Esperando sua aprovação', ajuste: 'Ajuste pedido', aprovado: 'Aprovado, entrando no ar', disponivel: 'No ar: disponível', reservado: 'No ar: reservado', vendido: 'No ar: vendido', pausado: 'Pausado', recusado: 'Recusado' };
export const NO_AR = ['disponivel', 'reservado', 'vendido'];
const publico = (r) => ({ id: r.id, status: r.status, im: r.im, an: { empresa: r.an.empresa || r.an.nome, perfil: r.an.perfil, creci: r.an.creci, zap: r.an.zap }, plan: r.plan, capa: r.capa, fotos: (r.arquivos || []).filter(a => a.t === 'foto').map(a => ({ k: a.k, leg: a.leg || '' })) });
const codigo = (n) => { const l = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', b = crypto.getRandomValues(new Uint8Array(n)); return [...b].map(x => l[x % l.length]).join(''); };

function local() {
  let banco; const mem = {};
  const abre = () => banco ||= new Promise((ok) => { try { const q = indexedDB.open('nexa-imoveis-3d', 1); q.onupgradeneeded = () => ['imoveis', 'arquivos', 'cfg'].forEach(n => q.result.createObjectStore(n)); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); } catch (e) { ok(null); } });
  const op = async (loja, modo, f) => { const b = await abre(); if (!b) return f(null, mem[loja] ||= new Map()); return new Promise((ok, no) => { const t = b.transaction(loja, modo), q = f(t.objectStore(loja)); t.oncomplete = () => ok(q?.result); t.onerror = () => no(t.error); }); };
  const ler = (l, k) => op(l, 'readonly', (s, m) => s ? s.get(k) : m.get(k)), por = (l, k, v) => op(l, 'readwrite', (s, m) => s ? s.put(v, k) : m.set(k, v)), tirar = (l, k) => op(l, 'readwrite', (s, m) => s ? s.delete(k) : m.delete(k)), todos = (l) => op(l, 'readonly', (s, m) => s ? s.getAll() : [...m.values()]);
  const acha = async (id, chave) => { const r = await ler('imoveis', id); if (!r || (chave && r.chave !== chave)) throw new Error('Não achei esse código. Confira e tente de novo.'); return r; };
  const api = {
    teste: true, precos: async () => ({ ...PADRAO, ...(await ler('cfg', 'precos') || {}) }),
    vitrine: async () => [...(await todos('imoveis')).filter(r => NO_AR.includes(r.status)).sort((a, b) => b.criado - a.criado).map(publico), ...SEMENTE],
    imovel: async (id) => SEMENTE.find(s => s.id === id) || publico(await acha(id)),
    async enviar(p, arqs, prog) { const r = { ...p, id: codigo(6), chave: codigo(6), criado: Date.now(), status: 'novo', pago: false, arquivos: [], hist: [{ q: Date.now(), s: 'novo' }], visto: 0, zaps: 0 }; for (const [i, a] of arqs.entries()) { const k = codigo(16); await por('arquivos', k, a.blob); r.arquivos.push({ k, t: a.t, nome: a.nome, tipo: a.blob.type }); prog?.((i + 1) / arqs.length); } await por('imoveis', r.id, r); return { id: r.id, chave: r.chave }; },
    acompanhar: (id, ch) => acha(id, ch || '-'),
    async acao(id, ch, a, texto) { const r = await acha(id, ch || '-'); mudar(r, a, texto); await por('imoveis', id, r); return r; },
    arquivo: async (k) => ler('arquivos', k), fotoUrl: () => null, evento: async (id, t) => { const r = await ler('imoveis', id); if (r) { r[t] = (r[t] || 0) + 1; await por('imoveis', id, r); } },
    adm: { precisaSenha: false, entrar: async () => true, lista: async () => (await todos('imoveis')).sort((a, b) => b.criado - a.criado), salvar: async (r) => { await por('imoveis', r.id, r); return r; }, precos: (p) => por('cfg', 'precos', p), apagar: async (r) => { for (const a of r.arquivos) await tirar('arquivos', a.k); await tirar('imoveis', r.id); }, async guardar(r, blob, t, nome) { const k = codigo(16); await por('arquivos', k, blob); r.arquivos = r.arquivos.filter(a => t !== 'capa' || a.t !== 'capa'); r.arquivos.push({ k, t, nome, tipo: blob.type }); if (t === 'capa') r.capa = k; return r; } },
  };
  return api;
}
export function mudar(r, a, texto) {
  const pode = { aprovar: ['aprovacao', 'ajuste'], ajuste: ['aprovacao', 'aprovado'], disponivel: NO_AR, reservado: NO_AR, vendido: NO_AR };
  if (!pode[a]?.includes(r.status)) throw new Error('Essa mudança não está liberada agora.');
  r.status = a === 'aprovar' ? 'aprovado' : a; r.hist.push({ q: Date.now(), s: r.status, o: String(texto || '').slice(0, 1000) });
}

function servidor() {
  let tk = ''; try { tk = sessionStorage.getItem('nexa3d') || ''; } catch (e) {}
  const f = async (u, o = {}) => { const r = await fetch(u, { ...o, headers: { ...(o.body && !(o.body instanceof Blob) ? { 'content-type': 'application/json' } : {}), ...(tk ? { authorization: 'Bearer ' + tk } : {}), ...o.headers } }); if (!r.ok) { const e = new Error((await r.json().catch(() => ({}))).erro || 'Não deu certo. Tente de novo.'); e.status = r.status; throw e; } return r; };
  const j = (u, m, b, h) => f(u, { method: m, body: b && JSON.stringify(b), headers: h }).then(r => r.json()), ch = (c) => ({ 'x-chave': c || '' });
  const sobe = (id, a, h) => f(`/api/arquivo/${id}?t=${a.t}&nome=${encodeURIComponent(a.nome.slice(0, 80))}`, { method: 'POST', body: a.blob, headers: { 'content-type': a.blob.type, ...h } }).then(r => r.json());
  return {
    teste: false, precos: () => j('/api/precos'), vitrine: async () => [...await j('/api/vitrine'), ...SEMENTE], imovel: async (id) => SEMENTE.find(s => s.id === id) || j('/api/imovel/' + id),
    async enviar(p, arqs, prog) { const r = await j('/api/imovel', 'POST', p); for (const [i, a] of arqs.entries()) { await sobe(r.id, a, ch(r.chave)); prog?.((i + 1) / arqs.length); } return r; },
    acompanhar: (id, c) => j('/api/acompanhar/' + id, 'GET', null, ch(c)), acao: (id, c, a, texto) => j('/api/acompanhar/' + id, 'POST', { a, texto }, ch(c)),
    arquivo: (k, c) => f('/f/' + k, { headers: ch(c) }).then(r => r.blob()), fotoUrl: (k) => '/f/' + k, evento: (id, t) => fetch(`/api/evento/${id}/${t}`, { method: 'POST' }).catch(() => {}),
    adm: { precisaSenha: true, get dentro() { return !!tk; }, async entrar(senha) { tk = (await j('/api/adm/entrar', 'POST', { senha })).tk; try { sessionStorage.setItem('nexa3d', tk); } catch (e) {} return true; }, sair() { tk = ''; try { sessionStorage.removeItem('nexa3d'); } catch (e) {} }, lista: () => j('/api/adm/lista'), salvar: (r) => j('/api/adm/imovel/' + r.id, 'PUT', r), precos: (p) => j('/api/adm/precos', 'PUT', p), apagar: (r) => j('/api/adm/imovel/' + r.id, 'DELETE'), senha: async (nova) => { tk = (await j('/api/adm/senha', 'PUT', { nova })).tk; try { sessionStorage.setItem('nexa3d', tk); } catch (e) {} }, guardar: async (r, blob, t, nome) => (await sobe(r.id, { blob, t, nome })).r },
  };
}
export async function ligar() { try { const r = await fetch('/api/precos'); if (r.ok && /json/.test(r.headers.get('content-type'))) return servidor(); } catch (e) {} return local(); }
