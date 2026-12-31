// Casas da F.R.S montadas pelas medidas do projeto. Sem dados pessoais do projeto.
const P1 = [2.3, 5.075], P2 = [3.075, 5.875];
export const EMBAUBA = {
  comodos: [
    { n: 'Quarto', t: 'quarto', pts: [[3.115, .075], [6.045, .075], [6.045, 4.725], [3.54, 4.725], [3.115, 4.28]], alt: 4.3 },
    { n: 'Suíte', t: 'suite', pts: [[.075, 5.075], P1, P2, [3.075, 9.675], [.075, 9.675]], alt: 4.9, cor: '#C7C8C9' },
    { n: 'Circulação', t: 'corredor', pts: [P1, [3.115, 4.28], [3.54, 4.725], [6.045, 4.725], [6.045, 5.875], P2], alt: 4.3 },
    { n: 'Banheiro da suíte', t: 'banheiro', x: 3.075, y: 5.875, l: 1.45, p: 3.1, alt: 5.85 }, { n: 'Banheiro', t: 'banheiro', x: 4.525, y: 5.875, l: 1.52, p: 3.1, alt: 5.85 },
    { n: 'Lavanderia', t: 'lavanderia', x: 6.045, y: .075, l: 2.83, p: 1.1, alt: 4.3 }, { n: 'Cozinha', t: 'cozinha', pia: ['N', 7.4, 8.75], x: 6.045, y: 1.175, l: 2.83, p: 3.55, alt: 4.3 }, { n: 'Sala', t: 'sala', x: 6.045, y: 4.725, l: 2.83, p: 3.75, alt: 4.4 }],
  vaos: [
    { k: 'janela', dir: 'h', c: .075, m: 4.6, l: 1.5, z0: 1.1, z1: 2.1 }, { k: 'porta', dir: 'h', c: 4.725, m: 4.05, l: .8, abre: 1 }, { k: 'porta', dir: 'd', x1: P1[0], y1: P1[1], x2: P2[0], y2: P2[1], m: .56, l: .8, abre: -1 },
    { k: 'porta', dir: 'v', c: 3.075, m: 6.4, l: .7, abre: -1 }, { k: 'porta', dir: 'h', c: 5.875, m: 5.05, l: .7, abre: -1 }, { k: 'basc', dir: 'h', c: 8.975, m: 3.8, l: .8, z0: 1.5, z1: 2.1 }, { k: 'basc', dir: 'h', c: 8.975, m: 5.26, l: .8, z0: 1.5, z1: 2.1 },
    { k: 'livre', dir: 'v', c: 6.045, m: 5.3, l: 1 }, { k: 'livre', dir: 'h', c: 4.725, m: 7.46, l: 2.68 }, { k: 'porta', dir: 'h', c: 1.175, m: 6.65, l: .9 }, { k: 'janela', dir: 'h', c: 1.175, m: 8.02, l: 1.5, z0: 1.1, z1: 2.1 }, { k: 'aberto', dir: 'h', c: .075, m: 7.46, l: 2.66, z1: 2.7 },
    { k: 'entrada', dir: 'h', c: 8.475, m: 6.65, l: .9, z1: 2.1 }, { k: 'janela', dir: 'h', c: 8.475, m: 8.02, l: 1.5, z0: 1.1, z1: 2.1 }, { k: 'janela', dir: 'h', c: 9.675, m: 1.57, l: 2, z0: 1.1, z1: 2.1 }],
  volumes: [{ x0: 7.07, x1: 8.8, y0: 4.58, y1: 4.88, z0: 1.06, z1: 1.1, mat: 'granito', dentro: true }, { x0: 7.17, x1: 8.8, y0: 4.65, y1: 4.8, z0: .12, z1: 1.06, cor: '#F3F1EC', dentro: true },
    { x0: 0, x1: .4, y0: 9.74, y1: 10.15, z0: 0, z1: 3.2, fixo: true }, { x0: 0, x1: .4, y0: 9.74, y1: 10.15, z0: 3.2, z1: 5 }, { x0: .4, x1: 3.15, y0: 9.74, y1: 10.15, z0: 4.6, z1: 5 }, { x0: 0, x1: 3.15, y0: 9.55, y1: 9.76, z0: 4.88, z1: 5 },
    { x0: 2.97, x1: 6.5, y0: 5.75, y1: 9.45, z0: 5.85, z1: 6.25, cor: '#F3F1EC' }, { x0: 5.65, x1: 8.95, y0: 8.53, y1: 9.65, z0: 3.3, z1: 3.8 }, { x0: 5.97, x1: 8.95, y0: -1.1, y1: .02, z0: 3.2, z1: 3.32 }],
  pe: 3.2, frente: 80, lote: { l: 12, p: 20 }, afasta: .08, recuo: 5, vaga: { x: 9, l: 2.8 }, fachada: { cores: 'projeto', telhado: 'platibanda', muro: 'aberta' } };

const Q1 = [2.42, 4.875], Q2 = [3.225, 5.7], Q3 = [3.225, 4.12], Q4 = [4.13, 4.625];
export const NAPOLIS = {
  comodos: [
    { n: 'Quarto', t: 'quarto', pts: [[3.225, .075], [5.985, .075], [5.985, 4.625], Q4, Q3] }, { n: 'Suíte', t: 'suite', pts: [[.075, 4.875], Q1, Q2, [3.225, 9.425], [.075, 9.425]] }, { n: 'Circulação', t: 'corredor', pts: [Q1, Q3, Q4, [5.985, 4.625], [5.985, 5.775], [3.225, 5.775], Q2] },
    { n: 'Banheiro da suíte', t: 'banheiro', x: 3.225, y: 5.775, l: 1.38, p: 3.1 }, { n: 'Banheiro', t: 'banheiro', x: 4.605, y: 5.775, l: 1.38, p: 3.1 }, { n: 'Lavanderia', t: 'lavanderia', x: 5.985, y: .075, l: 2.84, p: 1.2 }, { n: 'Cozinha', t: 'cozinha', pia: ['N', 7.1, 8.7], x: 5.985, y: 1.275, l: 2.84, p: 3.35 }, { n: 'Sala', t: 'sala', x: 5.985, y: 4.625, l: 2.84, p: 3.7 }],
  vaos: [
    { k: 'janela', dir: 'h', c: .075, m: 4.65, l: 1.5, z0: 1.1, z1: 2.1 }, { k: 'porta', dir: 'd', x1: Q3[0], y1: Q3[1], x2: Q4[0], y2: Q4[1], m: .53, l: .8, abre: 1 }, { k: 'porta', dir: 'd', x1: Q1[0], y1: Q1[1], x2: Q2[0], y2: Q2[1], m: .57, l: .8, abre: -1 },
    { k: 'porta', dir: 'v', c: 3.225, m: 6.3, l: .7, abre: -1 }, { k: 'porta', dir: 'h', c: 5.775, m: 5.14, l: .7, abre: -1 }, { k: 'basc', dir: 'h', c: 8.875, m: 3.92, l: .8, z0: 1.7, z1: 2.2 }, { k: 'basc', dir: 'h', c: 8.875, m: 5.28, l: .8, z0: 1.7, z1: 2.2 },
    { k: 'livre', dir: 'v', c: 5.985, m: 5.2, l: 1 }, { k: 'livre', dir: 'h', c: 4.625, m: 6.58, l: 1.05 }, { k: 'porta', dir: 'h', c: 1.275, m: 6.63, l: .9 }, { k: 'janela', dir: 'h', c: 1.275, m: 7.95, l: 1.5, z0: 1.1, z1: 2.1 }, { k: 'aberto', dir: 'h', c: .075, m: 7.4, l: 2.66, z1: 2.2 },
    { k: 'entrada', dir: 'h', c: 8.325, m: 6.73, l: 1.2, z1: 2.2 }, { k: 'janela', dir: 'h', c: 8.325, m: 8.02, l: 1.2, z0: 1.2, z1: 2.2 }, { k: 'janela', dir: 'h', c: 9.425, m: 1.65, l: 2, z0: 1.2, z1: 2.2 }],
  aguas: [{ x0: 0, x1: 3.2, y0: 4.76, y1: 10.2, z0: 4.9, z1: 3 }, { x0: 3.2, x1: 4, y0: 8.98, y1: 10.2, z0: 3.43, z1: 3, parede: false }, { x0: 3.15, x1: 9.6, y0: 4.55, y1: 8.98, z0: 5.35, z1: 3.8 }, { x0: 3.15, x1: 9.6, y0: -.7, y1: 4.55, z0: 3.02, z1: 4.83 }, { x0: 4, x1: 9.6, y0: 8.4, y1: 9.6, z0: 3.64, z1: 3.22, parede: false }],
  volumes: [{ x0: 3.15, x1: 6.06, y0: 5.72, y1: 5.86, z0: 4.3, z1: 6, cor: '#F2F1EE' }, { x0: 3.15, x1: 3.29, y0: 3.84, y1: 5.72, z0: 4.3, z1: 6, cor: '#F2F1EE' }, { x0: 5.92, x1: 6.06, y0: 3.84, y1: 5.72, z0: 4.3, z1: 6, cor: '#F2F1EE' }, { x0: 0, x1: .4, y0: 9.49, y1: 9.95, z0: 0, z1: 3.02, cor: '#F2F1EE', fixo: true }],
  pe: 3.2, frente: 38, lote: { l: 10, p: 22.5 }, afasta: .08, recuo: 5.45, vaga: { x: 6.9, l: 2.8 }, fachada: { cores: 'neutro', telhado: 'platibanda', muro: 'aberta', corTelha: '#6F747B' } };
