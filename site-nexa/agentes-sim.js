/* Nexa IA · simulação do time de agentes (negócios fictícios, nenhum dado de cliente) */
(function () {
  "use strict";
  var AG = [
    { id: "estrategista", s: "Concorrência", n: "Estrategista", e: "🧭", c: "#4da3ff", p: "Estuda a concorrência e decide o que testar", faz: ["Assiste os vídeos que mais deram certo no seu ramo", "Acha o padrão: gancho, formato, horário", "Troca a estratégia quando um teste não bate a meta"] },
    { id: "copy", s: "Textos e ganchos", n: "Copy", e: "✍️", c: "#C6FF3D", p: "Escreve ganchos, legendas e roteiros", faz: ["Escolhe os temas da semana", "Escreve 3 começos para cada post", "Passa a pauta pro editor e pro designer"] },
    { id: "designer", s: "Artes e capas", n: "Designer", e: "🎨", c: "#fb923c", p: "Faz carrossel, story, capa e arte de anúncio", faz: ["Usa as fotos reais do seu negócio", "Segue as suas cores e o seu logo", "Confere cada arte no tamanho do celular"] },
    { id: "editor", s: "Vídeos", n: "Editor", e: "🎬", c: "#f472b6", p: "Edita os vídeos com cortes, legenda e motion", faz: ["Corta no ritmo da música", "Coloca legenda e efeitos", "Confere quadro a quadro antes de entregar"] },
    { id: "trafego", s: "Anúncios", n: "Tráfego", e: "📣", c: "#fbbf24", p: "Monta os anúncios e mede qual vende mais", faz: ["Cria 3 versões de cada anúncio", "Mede qual traz mais conversa", "Propõe ficar com a que venceu"] },
    { id: "publicador", s: "Agenda de posts", n: "Publicador", e: "📤", c: "#60a5fa", p: "Agenda e publica o que você aprovou", faz: ["Só publica o que o dono aprovou", "Posta no melhor horário", "Avisa quando foi ao ar"] },
    { id: "atendente", s: "Clientes e lembretes", n: "Atendente", e: "💬", c: "#a78bfa", p: "Lembra dos seus clientes e prepara as respostas", faz: ["Guarda quem comprou e quando", "Lembra de chamar de volta na hora certa", "Deixa a mensagem pronta para você enviar"] },
    { id: "email", s: "Caixa de entrada", n: "E-mail", e: "📬", c: "#22d3ee", p: "Lê a caixa de entrada e separa o que importa", faz: ["Esconde propaganda", "Resume o que importa", "Escreve rascunhos de resposta"] },
    { id: "cacador", s: "Novos contatos", n: "Caçador", e: "🎯", c: "#34d399", p: "Encontra novos clientes na sua região", faz: ["Procura negócios que combinam com você", "Monta a lista com o motivo de cada um", "Prepara a primeira mensagem"] },
    { id: "gerente", s: "Relatórios", n: "Gerente", e: "🤝", c: "#9AB4FF", p: "Junta tudo num relatório simples", faz: ["Mostra o que foi feito no mês", "Compara com o mês anterior", "Diz o próximo passo"] },
    { id: "programador", s: "Sites e apps", n: "Programador", e: "💻", c: "#2dd4bf", p: "Cuida do seu site e do seu app", faz: ["Atualiza fotos e preços no site", "Deixa o site rápido no celular", "Arruma o que quebrou"] }
  ];
  var MAP = {}; AG.forEach(function (a) { MAP[a.id] = a; });

  /* cada passo: agente, o que faz, o que entrega e para quem passa */
  var NEG = {
    imobiliaria: { nome: "Imobiliária", ic: "🏠", passos: [
      ["estrategista", "Assistindo os 20 vídeos de imóveis que mais cresceram na região", "Padrão: tour de 30 s começando pela fachada", "copy"],
      ["copy", "Escrevendo 3 começos para a casa de 3 quartos", "\"Essa casa tem quintal pro churrasco de domingo\"", "editor"],
      ["editor", "Cortando o tour da casa no ritmo da música", "Reels de 28 s com legenda", "publicador"],
      ["designer", "Montando o carrossel com as fotos da casa", "7 artes no padrão da imobiliária", "publicador"],
      ["publicador", "Tudo pronto: esperando o dono aprovar", "APROVAR", null],
      ["atendente", "Lembrete: contrato de aluguel vence em 60 dias", "Rascunho de renovação pronto para o dono enviar", null],
      ["trafego", "Testando 3 começos no anúncio da casa", "Versão B está trazendo mais conversas", "gerente"],
      ["cacador", "Procurando construtoras novas na cidade", "Lista com 12 contatos e o motivo de cada um", null],
      ["email", "Separando a caixa: 3 interessados em visita", "Resumo pronto, propagandas escondidas", "atendente"],
      ["programador", "Colocando a casa nova no site", "Página da casa no ar, rápida no celular", null],
      ["gerente", "Montando o relatório do mês", "Visitas ao site e conversas no WhatsApp, mês a mês", null]
    ]},
    restaurante: { nome: "Restaurante", ic: "🍔", passos: [
      ["estrategista", "Vendo o que os restaurantes da cidade postam na hora do almoço", "Padrão: prato saindo da cozinha às 11h", "copy"],
      ["copy", "Escrevendo o gancho do prato do dia", "\"O cheiro desse chega até aí?\"", "editor"],
      ["editor", "Editando o vídeo do prato saindo quentinho", "Reels de 15 s com close e vapor", "publicador"],
      ["designer", "Fazendo o story do cardápio de hoje", "Story com o prato e o botão de pedir", "publicador"],
      ["publicador", "Tudo pronto: esperando o dono aprovar", "APROVAR", null],
      ["atendente", "Cliente que pedia toda sexta sumiu há 30 dias", "Mensagem de \"sentimos sua falta\" pronta para o dono", null],
      ["trafego", "Anúncio para quem está a 3 km do restaurante", "Versão A trouxe mais pedidos pelo WhatsApp", "gerente"],
      ["email", "Separando a caixa: 2 pedidos de orçamento para festa", "Resumo pronto para o dono", "atendente"],
      ["programador", "Atualizando o cardápio do app de pedidos", "Preços e fotos novas no ar", null],
      ["cacador", "Procurando empresas para almoço em grupo", "8 empresas perto, com contato", null],
      ["gerente", "Relatório da semana", "Pedidos por dia e o prato que mais saiu", null]
    ]},
    loja: { nome: "Loja", ic: "🛍️", passos: [
      ["estrategista", "Vendo os produtos que mais viralizaram esta semana", "Padrão: antes e depois em 10 s", "copy"],
      ["copy", "Escrevendo 3 começos para o produto novo", "\"Eu não sabia que precisava disso\"", "designer"],
      ["designer", "Fazendo o carrossel do produto", "6 artes com preço e o \"comenta EU QUERO\"", "editor"],
      ["editor", "Editando o vídeo do produto funcionando", "Reels de 12 s com legenda", "publicador"],
      ["publicador", "Tudo pronto: esperando o dono aprovar", "APROVAR", null],
      ["atendente", "3 clientes compraram há 3 dias", "Mensagem de pós-venda pronta para o dono", null],
      ["trafego", "Testando 3 fotos no anúncio", "Foto C com mais cliques no link", "gerente"],
      ["email", "Separando a caixa: fornecedor mandou a tabela nova", "Resumo pronto, propagandas escondidas", null],
      ["programador", "Colocando o produto novo na loja online", "Página no ar com fotos e preço", null],
      ["cacador", "Procurando revendedores na região", "Lista com 10 lojas parceiras possíveis", null],
      ["gerente", "Relatório do mês", "Produto que mais vendeu e de onde veio a venda", null]
    ]},
    clinica: { nome: "Clínica e estética", ic: "💆", passos: [
      ["estrategista", "Vendo os vídeos de estética que mais salvaram", "Padrão: bastidor do atendimento, sem mostrar rosto", "copy"],
      ["copy", "Escrevendo o roteiro do bastidor", "\"Por trás de 1 hora de cuidado\"", "editor"],
      ["editor", "Editando o bastidor com música calma", "Reels de 20 s com legenda", "publicador"],
      ["designer", "Fazendo o carrossel de perguntas frequentes", "5 artes no padrão da clínica", "publicador"],
      ["publicador", "Tudo pronto: esperando o dono aprovar", "APROVAR", null],
      ["atendente", "Cliente faz retorno a cada 30 dias", "Lembrete de agendamento pronto para o dono", null],
      ["trafego", "Anúncio para quem mora perto da clínica", "Versão A com mais agendamentos pelo WhatsApp", "gerente"],
      ["email", "Separando a caixa: 4 pedidos de horário", "Resumo pronto para responder", "atendente"],
      ["programador", "Ligando a agenda online no site", "Botão de agendar funcionando no celular", null],
      ["cacador", "Procurando academias para parceria", "6 academias perto, com contato", null],
      ["gerente", "Relatório do mês", "Agendamentos por semana e o serviço mais procurado", null]
    ]},
    servicos: { nome: "Serviços", ic: "🧰", passos: [
      ["estrategista", "Vendo como os profissionais da área explicam o serviço", "Padrão: 1 dúvida comum respondida em 30 s", "copy"],
      ["copy", "Escrevendo a dúvida da semana", "\"Quanto tempo leva? A resposta curta\"", "editor"],
      ["editor", "Editando o vídeo de dúvida com legenda grande", "Reels de 30 s", "publicador"],
      ["designer", "Fazendo o carrossel \"antes de contratar, veja isso\"", "6 artes no padrão da empresa", "publicador"],
      ["publicador", "Tudo pronto: esperando o dono aprovar", "APROVAR", null],
      ["atendente", "Cliente atendido há 6 meses: hora da revisão", "Mensagem de revisão pronta para o dono", null],
      ["trafego", "Testando 3 começos no anúncio", "Versão B com mais pedidos de orçamento", "gerente"],
      ["email", "Separando a caixa: 2 pedidos de orçamento", "Rascunho de resposta pronto", "atendente"],
      ["programador", "Colocando os trabalhos feitos no site", "Galeria nova no ar", null],
      ["cacador", "Procurando empresas que precisam do serviço", "Lista com 15 contatos e o motivo", null],
      ["gerente", "Relatório do mês", "Orçamentos pedidos e fechados, mês a mês", null]
    ]}
  };

  var subs = [], neg = "imobiliaria", i = 0, timer = null, aprovado = false, esperando = false;
  var estado = {}; AG.forEach(function (a) { estado[a.id] = { st: "livre", tarefa: "De olho, pronto para a próxima" }; });
  var feed = [];

  function hora() { var d = new Date(); return ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); }
  function emitir(ev) { subs.forEach(function (f) { try { f(ev); } catch (e) {} }); }

  function passo() {
    var ps = NEG[neg].passos, p = ps[i % ps.length];
    var a = p[0], txt = p[1], out = p[2], para = p[3];
    AG.forEach(function (x) { if (estado[x.id].st === "trabalhando") estado[x.id].st = "livre"; });
    if (out === "APROVAR") {
      estado[a] = { st: "esperando", tarefa: txt };
      esperando = true; aprovado = false;
      var item = { h: hora(), ag: a, txt: txt, out: "Tudo pronto. Posso publicar?", aprovar: true };
      feed.unshift(item); feed = feed.slice(0, 30);
      emitir({ tipo: "aprovar", item: item, estado: estado, feed: feed });
      return; /* espera o visitante (ou 9 s) */
    }
    estado[a] = { st: "trabalhando", tarefa: txt };
    var it = { h: hora(), ag: a, txt: txt, out: out, para: para };
    feed.unshift(it); feed = feed.slice(0, 30);
    emitir({ tipo: "passo", item: it, estado: estado, feed: feed });
    i++;
  }

  function aprovar() {
    if (!esperando) return;
    esperando = false; aprovado = true;
    var ps = NEG[neg].passos, p = ps[i % ps.length];
    estado[p[0]] = { st: "trabalhando", tarefa: "Publicando o que o dono aprovou" };
    var it = { h: hora(), ag: "publicador", txt: "Dono aprovou. Publicado no melhor horário", out: "No ar (simulação)" };
    feed.unshift(it);
    emitir({ tipo: "aprovado", item: it, estado: estado, feed: feed });
    i++;
  }

  var parado = 0;
  function tick() {
    if (document.hidden) return;
    if (esperando) { parado++; if (parado >= 4) { parado = 0; aprovar(); } return; }
    parado = 0; passo();
  }

  window.NexaSim = {
    agentes: AG, mapa: MAP, negocios: NEG,
    negocio: function () { return neg; },
    trocar: function (n) {
      if (!NEG[n]) return; neg = n; i = 0; esperando = false; feed = [];
      AG.forEach(function (a) { estado[a.id] = { st: "livre", tarefa: "De olho, pronto para a próxima" }; });
      emitir({ tipo: "troca", estado: estado, feed: feed }); passo();
    },
    aprovar: aprovar,
    ouvir: function (f) { subs.push(f); f({ tipo: "inicio", estado: estado, feed: feed }); },
    iniciar: function (ms) { if (timer) return; passo(); timer = setInterval(tick, ms || 2600); }
  };
})();
