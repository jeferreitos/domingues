// Vídeos de AJUDA para o administrador (computador). Rodar: DEMO_PASS=... node admin.cjs [nome-da-cena]
const { main } = require('./lib.cjs');
const ADM = 'equipe@demo.dominguesapp.test';
const card = (nome) => `section.card:has(h2:has-text("${nome}"))`;
const flash = async (v, t = 3600) => { await v.page.waitForLoadState('networkidle'); await v.pause(500); };

main({
  'a01-visao-geral': async (b, rec) => {
    const v = await rec({ mobile: false, email: ADM });
    await v.go('/admin');
    await v.cap('Este é o painel da equipe. Só administradores enxergam estas abas', 4200);
    const tabs = [
      ['Pedidos', 'Pedidos: quem pediu para entrar num produto fechado, como o D7'],
      ['Pessoas', 'Pessoas: liberar ou remover o acesso de cada membro, e enviar exercícios'],
      ['Agenda', 'Agenda: criar os encontros, únicos ou repetidos toda semana'],
      ['Avisos', 'Avisos: escrever uma mensagem para os membros, vendo a prévia antes de enviar'],
      ['Materiais', 'Materiais: devocionais, indicações de leitura e links de aula'],
      ['E-book', 'E-book: enviar o PDF que os membros baixam'],
      ['Preços', 'Preços: o valor de visitante e de membro de cada produto'],
      ['Turmas', 'Turmas: os grupos do D7, com data de início, fim e vagas'],
    ];
    for (const [t, c] of tabs) { await v.tap(`.admin-nav a >> text="${t}"`, { wait: 1200 }); await v.cap(c, 3600); }
    await v.cap('No topo, “Ver como membro” mostra o app como o membro enxerga', 4200);
    await v.done();
  },

  'a02-pedidos': async (b, rec) => {
    const v = await rec({ mobile: false, email: ADM });
    await v.go('/admin');
    await v.cap('Quando alguém toca em “Quero conversar”, o pedido aparece aqui', 4200);
    await v.cap('Você vê o nome, o produto desejado e a mensagem da pessoa', 3600);
    await v.cap('Converse pelo WhatsApp: o botão “Chamar no WhatsApp” abre a conversa', 3800);
    await v.type(card('Juliana') + ' input[name=nota]', 'Combinado o Pix pelo WhatsApp', 45);
    await v.cap('Se decidir seguir, toque em Aprovar (ou Recusar, se não for o caso)', 3200);
    await v.tap(card('Juliana') + ' button:has-text("Aprovar")', { wait: 2500 });
    await v.cap('Pronto: o pedido sai da fila e fica registrado em “Últimos decididos”', 3800);
    await v.cap('Importante: depois que o Pix for confirmado, libere o produto na aba Pessoas', 4600);
    await v.done();
  },

  'a03-liberar-acesso': async (b, rec) => {
    const v = await rec({ mobile: false, email: ADM });
    await v.go('/admin/pessoas'); await v.cap('Em Pessoas você libera e remove o acesso de cada membro', 3800);
    await v.type('input[name=q]', 'Carlos', 80); await v.tap('button:has-text("Buscar")', { wait: 2200 });
    await v.cap('Busque pelo nome, e-mail ou celular. Aqui estão os acessos ativos da pessoa', 4000);
    await v.tap('details:has(summary:has-text("Liberar um produto")) summary', { wait: 900 });
    await v.cap('Toque em “Liberar um produto” e escolha qual', 3000);
    const det = 'details:has(summary:has-text("Liberar um produto"))';
    await v.page.selectOption(det + ' select[name=productId]', { label: 'E-book' }); await v.pause(900);
    await v.cap('Se o produto tem validade própria, o app calcula sozinho. Você pode definir um vencimento', 4200);
    await v.tap(det + ' button:has-text("Liberar")', { wait: 2500 });
    await v.cap('Acesso liberado! A pessoa recebe um aviso no sininho na hora', 3800);
    await v.go('/admin/pessoas?q=Carlos');
    await v.cap('Para tirar um acesso, escreva o motivo e toque em Remover', 3600);
    await v.type(card('Carlos') + ' li:has-text("E-book") input[name=motivo]', 'Demonstração', 60);
    await v.tap(card('Carlos') + ' li:has-text("E-book") button:has-text("Remover")', { wait: 2500 });
    await v.cap('Tudo fica registrado: quem liberou, quem removeu e quando', 3800);
    await v.done();
  },

  'a04-agenda': async (b, rec) => {
    const v = await rec({ mobile: false, email: ADM });
    await v.go('/admin/agenda'); await v.cap('Na Agenda você cria os encontros, um só ou uma série inteira', 3800);
    await v.page.selectOption('select[name=productId]', { label: 'Grupo de estudo bíblico' }); await v.pause(700);
    await v.cap('Escolha o produto. Quem tem acesso a ele entra sozinho no encontro, sem marcar um por um', 4600);
    await v.type('input[name=titulo]', 'Estudo bíblico: tema da semana', 40);
    await v.page.fill('input[name=data]', '2027-01-12'); await v.page.fill('input[name=hora]', '20:00'); await v.pause(700);
    await v.cap('Defina a primeira data e a hora (horário de Brasília)', 3200);
    await v.tap('input[name=dias][value="2"]', { wait: 400 }); await v.tap('input[name=dias][value="4"]', { wait: 500 });
    await v.page.fill('input[name=semanas]', '3');
    await v.cap('Para repetir, marque os dias (aqui, terças e quintas) e as semanas', 4000);
    await v.type('input[name=link]', 'https://zoom.us/j/0000000000', 30);
    await v.type('input[name=anfitriao]', 'Professor convidado', 50);
    await v.cap('Coloque o link da sala e, se houver, quem conduz', 3000);
    await v.tap('button:has-text("Criar")', { wait: 3000 });
    await v.cap('Pronto: os encontros foram criados e os lembretes já estão agendados (24h e 1h antes)', 4600);
    await v.scroll(1050, 1400); await v.cap('Aqui você vê quem está em cada grupo agora, e quem entra sozinho nos encontros', 4400);
    await v.scroll(900, 1400); await v.cap('E aqui, os próximos encontros marcados', 3600);
    await v.cap('Se precisar, toque em Cancelar: os inscritos recebem um aviso', 3800);
    await v.done();
  },

  'a05-turmas': async (b, rec) => {
    const v = await rec({ mobile: false, email: ADM });
    await v.go('/admin/turmas'); await v.cap('Os produtos em grupo, como o D7, funcionam por turma', 3800);
    await v.cap('Aqui estão as turmas criadas, com início, fim e vagas', 3200);
    await v.scroll(300);
    await v.type('input[name=nome]', 'Turma 2 – Março', 50);
    await v.page.fill('input[name=inicio]', '2027-03-01'); await v.page.fill('input[name=fim]', '2027-04-19'); await v.page.fill('input[name=vagas]', '50');
    await v.cap('Para uma nova turma: nome, data de início, data de fim e número de vagas', 4400);
    await v.cap('O acesso de cada membro termina no último dia da turma', 3600);
    await v.tap('button:has-text("Criar turma")', { wait: 2800 });
    await v.cap('Turma criada! Ao liberar o D7 para alguém, escolha a turma em Pessoas', 4200);
    await v.scroll(900, 1200); await v.cap('Ela já aparece na lista de turmas', 3000);
    await v.done();
  },

  'a06-exercicios': async (b, rec) => {
    const v = await rec({ mobile: false, email: ADM });
    await v.go('/admin/pessoas?q=Mariana');
    await v.cap('Em Pessoas você também envia exercícios e anotações para cada membro', 4000);
    await v.cap('Aqui aparecem os exercícios enviados e as respostas do membro', 3800);
    await v.scroll(260); await v.cap('Quando o membro responde, você recebe um aviso no sininho', 3800);
    await v.tap('details:has(summary:has-text("Enviar exercício")) summary', { wait: 800 });
    const det = 'details:has(summary:has-text("Enviar exercício"))';
    await v.page.selectOption(det + ' select[name=productId]', { label: 'Terapia' });
    await v.page.selectOption(det + ' select[name=tipo]', 'EXERCISE');
    await v.cap('Escolha o produto e se é um exercício ou uma anotação', 3200);
    await v.type(det + ' textarea[name=texto]', 'Escreva três coisas pelas quais você é grato hoje e uma ação para o fim de semana.', 30);
    await v.page.fill(det + ' input[name=prazo]', '2027-01-03');
    await v.cap('Escreva o texto, defina um prazo e deixe visível para o membro', 3600);
    await v.cap('“Só a equipe” guarda a anotação como interna: o membro nunca vê', 3800);
    await v.tap(det + ' button:has-text("Enviar")', { wait: 2800 });
    await v.cap('Enviado! O membro recebe o aviso e responde dentro do app', 4000);
    await v.done();
  },

  'a07-avisos': async (b, rec) => {
    const v = await rec({ mobile: false, email: ADM });
    await v.go('/admin/avisos'); await v.cap('Em Avisos você escreve uma mensagem para os membros. Ela aparece no sininho e no popup', 4600);
    await v.page.selectOption('select[name=para]', { label: 'Grupo de estudo bíblico' }); await v.pause(600);
    await v.cap('Escolha para quem: todos os membros, quem tem um produto, ou uma pessoa', 3800);
    await v.type('input[name=titulo]', 'Aula hoje às 20h', 50);
    await v.type('textarea[name=texto]', 'Hoje temos estudo com professor convidado. O link da sala está na página do grupo.', 25);
    await v.cap('Escreva o título e o texto, com o seu jeito de falar', 3200);
    await v.tap('button:has-text("Ver como vai ficar")', { wait: 2800 });
    await v.scroll(520, 1200);
    await v.cap('Antes de enviar, você vê a prévia e quantas pessoas vão receber', 4200);
    await v.tap('button:has-text("Enviar agora")', { wait: 2800 });
    await v.cap('Aviso enviado! Cada membro o vê no sininho do app', 3800);
    await v.done();
  },

  'a08-materiais': async (b, rec) => {
    const v = await rec({ mobile: false, email: ADM });
    await v.go('/admin/materiais'); await v.cap('Em Materiais você publica conteúdo que aparece dentro de cada produto', 4000);
    await v.page.selectOption('select[name=productId]', { label: 'Grupo de estudo bíblico' });
    await v.page.selectOption('select[name=tipo]', 'DEVOTIONAL'); await v.pause(600);
    await v.cap('Escolha o produto e o tipo: devocional, indicação de leitura, link de aula ou aviso', 4400);
    await v.type('input[name=titulo]', 'Devocional: gratidão', 50);
    await v.type('textarea[name=texto]', 'Antes de dormir, escreva uma coisa boa que aconteceu hoje.', 30);
    await v.cap('Escreva o título e o texto. Um link também pode ser colocado', 3400);
    await v.cap('Se escolher uma data, o material só aparece para o membro a partir dela', 3600);
    await v.tap('button:has-text("Publicar")', { wait: 3000 });
    await v.cap('Publicado! Ele já aparece para quem tem o produto', 3600);
    await v.scroll(400);
    await v.tap('li:has-text("Devocional: gratidão") button:has-text("Remover")', { wait: 2500 });
    await v.cap('Para retirar um material, toque em Remover', 3400);
    await v.done();
  },

  'a09-ebook': async (b, rec) => {
    const v = await rec({ mobile: false, email: ADM });
    await v.go('/admin/ebook'); await v.cap('Aqui você envia o PDF do e-book', 3400);
    await v.cap('O arquivo fica guardado em área privada, protegido', 3400);
    await v.cap('Cada membro baixa uma cópia com o próprio nome e e-mail no rodapé', 4200);
    await v.scroll(300); await v.cap('Quem tem a Jornada D7 também pode baixar, porque ela libera todo o app', 4200);
    await v.hover('a:has-text("Baixar (teste)")');
    await v.cap('O link “Baixar (teste)” deixa você conferir o arquivo como o membro recebe', 4200);
    await v.cap('Para trocar o e-book, envie o novo PDF pelo formulário', 3600);
    await v.done();
  },

  'a10-precos': async (b, rec) => {
    const v = await rec({ mobile: false, email: ADM });
    await v.go('/admin/precos'); await v.cap('Em Preços você define o valor de cada produto', 3600);
    await v.cap('Visitante: quem nunca comprou nada. Membro: quem já tem algum produto', 4200);
    await v.hover(card('Terapia') + ' input[name=visitante]');
    await v.cap('Cada produto tem os dois valores. Digite só números, como 97,00', 3800);
    await v.hover(card('Terapia') + ' button:has-text("Salvar")');
    await v.cap('Toque em Salvar. O novo preço vale na hora e o anterior fica no histórico', 4200);
    await v.scroll(500); await v.cap('Deixe em branco para o produto aparecer como “Em breve”', 3600);
    await v.done();
  },

  'a11-ver-como-membro': async (b, rec) => {
    const v = await rec({ mobile: false, email: ADM });
    await v.go('/admin/pessoas?q=Mariana');
    await v.cap('Quer saber como o membro enxerga o app? Toque em “Ver a tela desta pessoa”', 4200);
    await v.tap('a:has-text("Ver a tela desta pessoa")', { wait: 3000 });
    await v.cap('Esta é exatamente a tela da Mariana, só para leitura', 3800);
    await v.tap(card('Terapia') + ' a:has-text("Abrir")', { wait: 3000 });
    await v.cap('Você confere os encontros, exercícios e anotações como ela vê', 4000);
    await v.cap('Assim dá para checar uma mensagem ou um agendamento que você criou', 3800);
    await v.done();
  },
}).catch((e) => { console.error(e); process.exit(1); });
