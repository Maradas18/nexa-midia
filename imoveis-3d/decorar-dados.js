// Decorar com IA: imóveis, cômodos e versões decoradas.
// A foto "base" é a foto real do cômodo. As versões (estilos, noite, cores do sofá) são geradas
// uma vez por IA em cima da foto real, só com móveis e luz, e ficam em fotos/decor/.
// Versão sem arquivo = null: o botão aparece como "em breve".
// pronto:false = prévia interna (não aparece na vitrine nem tem botão no app).
export const DECORAR = {
  'poncho-verde': {
    nome: 'Casa no Poncho Verde',
    cidade: 'Primavera do Leste – MT',
    dono: 'F.R.S Construções',
    zap: '5566981140551',
    pronto: false,
    comodos: [
      { id: 'sala', nome: 'Sala e cozinha', base: 'fotos/casa-poncho-03.jpg',
        estilos: { moderno: null, aconchegante: null, clean: null },
        noite: { moderno: null, aconchegante: null, clean: null },
        sofa: { original: null, verde: null, terracota: null } },
      { id: 'banheiro', nome: 'Banheiro', base: 'fotos/casa-poncho-05.jpg',
        estilos: { moderno: null, aconchegante: null, clean: null },
        noite: {} },
      { id: 'entrada', nome: 'Entrada', base: 'fotos/casa-poncho-02.jpg',
        estilos: { moderno: null, aconchegante: null, clean: null },
        noite: { moderno: null, aconchegante: null, clean: null } }
    ]
  }
};
export const ESTILOS = [
  ['vazio', 'Como está', 'A foto real, sem móveis'],
  ['moderno', 'Moderno', 'Linhas retas, madeira e preto'],
  ['aconchegante', 'Aconchegante', 'Tons quentes, tecidos e plantas'],
  ['clean', 'Clean', 'Branco, claro e leve']
];
export const SOFA = [['original', 'Bege', '#d9cbb3'], ['verde', 'Verde', '#6f8a4f'], ['terracota', 'Terracota', '#b65a3c']];
