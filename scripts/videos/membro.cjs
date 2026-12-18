// Vídeos de apresentação para o MEMBRO (celular). Rodar: DEMO_PASS=... node membro.js [nome-da-cena]
const { main } = require('./lib.cjs');
const D = '@demo.dominguesapp.test';

main({
  'm01-conhecendo-o-app': async (b, rec) => {
    const v = await rec({ mobile: true, email: null });
    await v.go('/entrar'); await v.cap('Este é o seu app: Despertar com Domingues', 3000);
    await v.cap('Primeiro, você entra com seu e-mail e senha', 2200);
    await v.type('input[name=email]', 'mariana.souza' + D, 60);
    await v.type('input[name=senha]', 'Demo-2026!', 80);
    await v.cap('Se esquecer a senha, é só tocar em “Esqueci minha senha”', 2800);
    await v.tap('button[type=submit]', { wait: 3500 });
    await v.page.waitForLoadState('networkidle'); await v.pause(800);
    await v.cap('Esta é a sua vitrine: tudo o que existe na comunidade, num só lugar', 3800);
    await v.cap('Os produtos que você tem aparecem com o selo “SEU” e o botão Abrir', 3600);
    await v.scroll(520); await v.cap('O que você ainda não tem aparece com cadeado 🔒', 3600);
    await v.scroll(520); await v.cap('Você vê o preço de membro, e pode pedir pelo WhatsApp quando quiser', 4200);
    await v.top(); await v.done();
  },

  'm02-terapia': async (b, rec) => {
    const v = await rec({ mobile: true, email: 'mariana.souza' + D });
    await v.go('/'); await v.cap('A Terapia é um dos seus produtos. Toque em Abrir', 2600);
    await v.tap('section.card:has(h2:has-text("Terapia")) a:has-text("Abrir")', { wait: 2500 });
    await v.cap('Aqui ficam as suas próximas sessões, com dia e horário', 3600);
    await v.hover('.events a.btn'); await v.cap('No horário, toque em Entrar: abre a sala da sessão no Zoom', 3800);
    await v.scroll(560); await v.cap('Entre uma sessão e outra, o Domingues deixa exercícios para você', 3800);
    await v.type('textarea[name=resposta]', 'Segunda: antes de uma reunião, respirei fundo. Quarta: saí para caminhar. Sexta: conversei com minha irmã.', 35);
    await v.cap('Escreva a sua resposta e toque em Enviar resposta', 2800);
    await v.tap('button:has-text("Enviar resposta")', { wait: 3500 });
    await v.cap('Pronto! A equipe recebe um aviso e lê o que você escreveu', 3600);
    await v.scroll(520); await v.cap('As anotações de cada sessão também ficam guardadas aqui', 3800);
    await v.done();
  },

  'm03-estudo-biblico': async (b, rec) => {
    const v = await rec({ mobile: true, email: 'mariana.souza' + D });
    await v.go('/'); await v.scroll(500, 700);
    await v.tap('section.card:has(h2:has-text("Grupo de estudo bíblico")) a:has-text("Abrir")', { wait: 2500 });
    await v.cap('Grupo de estudo bíblico: as aulas ao vivo acontecem duas vezes por semana', 4000);
    await v.hover('.events a.btn'); await v.cap('Algumas aulas têm professor convidado, e o link para entrar está aqui', 4000);
    await v.scroll(520); await v.cap('Todo dia tem um devocional curto, para começar o dia com calma', 4000);
    await v.scroll(380); await v.cap('E indicações de leitura para ir além do estudo', 3600);
    await v.done();
  },

  'm04-d7-em-grupo': async (b, rec) => {
    const v = await rec({ mobile: true, email: 'mariana.souza' + D });
    await v.go('/'); await v.scroll(380, 700);
    await v.tap('section.card:has(h2:has-text("D7 em grupo")) a:has-text("Abrir")', { wait: 2500 });
    await v.cap('D7 em grupo: encontros às terças e quintas, às 20h', 4000);
    await v.hover('.events a.btn'); await v.cap('O link da sala está sempre aqui, no encontro do dia', 3600);
    await v.scroll(520); await v.cap('Você vê todos os encontros da sua turma, semana a semana', 3800);
    await v.scroll(700); await v.cap('O seu acesso vai até o fim da turma, e o app avisa antes de acabar', 4000);
    await v.done();
  },

  'm05-jornada-d7': async (b, rec) => {
    const v = await rec({ mobile: true, email: 'roberto.alves' + D });
    await v.go('/'); await v.cap('Na Jornada D7, mentoria individual, todo o clube fica liberado para você', 4200);
    await v.scroll(480); await v.cap('Os outros produtos aparecem como “Incluído na sua mentoria”', 4200);
    await v.top();
    await v.tap('section.card:has(h2:has-text("Jornada D7")) a:has-text("Abrir")', { wait: 2500 });
    await v.cap('São dois encontros por semana, durante 7 semanas', 3800);
    await v.hover('.events a.btn'); await v.cap('Toque em Entrar no horário combinado', 3000);
    await v.scroll(520); await v.cap('Os exercícios da mentoria ficam aqui, com prazo e espaço para responder', 4200);
    await v.scroll(520); await v.cap('E as anotações do Domingues, depois de cada encontro', 3800);
    await v.done();
  },

  'm06-ebook': async (b, rec) => {
    const v = await rec({ mobile: true, email: 'mariana.souza' + D });
    await v.go('/'); await v.scroll(700, 700);
    await v.tap('section.card:has(h2:has-text("E-book")) a:has-text("Abrir")', { wait: 2500 });
    await v.cap('O seu e-book fica guardado aqui, para baixar quando quiser', 3800);
    const dl = v.page.waitForEvent('download', { timeout: 60000 });
    await v.tap('a:has-text("Baixar PDF")', { wait: 800 });
    await v.cap('O PDF baixa direto no seu aparelho', 3000);
    await dl; await v.cap('Ele vem com o seu nome no rodapé: é a sua cópia pessoal', 4200);
    await v.done();
  },

  'm07-avisos': async (b, rec) => {
    const v = await rec({ mobile: true, email: 'mariana.souza' + D });
    await v.go('/'); await v.cap('Os avisos chegam aqui, no sininho. O número mostra quantos você ainda não leu', 4200);
    await v.tap('button.bell', { wait: 1500 });
    await v.cap('Lembrete de encontro, exercício novo, aviso da equipe e vencimento do acesso', 4400);
    await v.hover('.panel .item >> nth=1'); await v.cap('Toque num aviso para marcar como lido', 3000);
    await v.tap('.panel .item >> nth=1', { wait: 1200 });
    await v.tap('.panel-head .link', { wait: 1500 });
    await v.cap('Ou marque todos como lidos de uma vez', 3200);
    await v.done();
  },

  'm08-preco-de-membro': async (b, rec) => {
    const v = await rec({ mobile: true, email: 'ana.ribeiro' + D });
    await v.go('/'); await v.cap('Quem já é membro paga menos nos outros produtos', 3800);
    await v.scroll(900, 700);
    await v.hover('section.card:has(h2:has-text("E-book")) .price');
    await v.cap('O e-book: R$ 29,90 para quem ainda não é membro, e só R$ 14,90 para você', 4600);
    await v.cap('Para adquirir, toque no botão: a conversa abre no WhatsApp com a mensagem pronta', 4600);
    await v.done();
  },

  'm09-pedir-um-produto': async (b, rec) => {
    const v = await rec({ mobile: true, email: 'juliana.costa' + D });
    await v.go('/'); await v.cap('Se você ainda não tem nenhum produto, vê todos com cadeado e o preço de visitante', 4600);
    await v.scroll(520); await v.cap('Pronto para entrar? Toque no botão e converse com a equipe no WhatsApp', 4200);
    await v.scroll(480); await v.cap('Alguns produtos, como o D7, abrem por conversa: o pedido fica “em análise”', 4600);
    await v.cap('Assim que o pagamento é combinado, a equipe libera e você recebe um aviso no app', 4600);
    await v.done();
  },

  'm10-minha-conta': async (b, rec) => {
    const v = await rec({ mobile: true, email: 'mariana.souza' + D });
    await v.go('/'); await v.tap('a:has-text("Minha conta")', { wait: 2500 });
    await v.cap('Em Minha conta, você controla os seus dados', 3400);
    await v.cap('Pode baixar uma cópia de tudo o que o app guarda sobre você', 3800);
    await v.hover('button:has-text("Pedir exclusão")');
    await v.cap('E, se um dia quiser, pedir a exclusão da conta: a equipe conversa com você para concluir', 4800);
    await v.done();
  },
}).catch((e) => { console.error(e); process.exit(1); });
