/** Vídeos de apresentação (membro) e de ajuda (equipe). Arquivos no bucket privado "videos". */
export type VideoItem = { file: string; title: string; description: string; audience: "membro" | "admin" };

export const VIDEOS: VideoItem[] = [
  { file: "m01-conhecendo-o-app", audience: "membro", title: "1. Conhecendo o app", description: "Entrada, vitrine de produtos e como o membro navega." },
  { file: "m02-terapia", audience: "membro", title: "2. Terapia", description: "Agendar sessão, ver o encontro marcado e responder exercícios." },
  { file: "m03-estudo-biblico", audience: "membro", title: "3. Grupo de estudo bíblico", description: "Encontros do grupo, link da aula e materiais." },
  { file: "m04-d7-em-grupo", audience: "membro", title: "4. D7 em grupo", description: "Agenda da turma, encontros às terças e quintas." },
  { file: "m05-jornada-d7", audience: "membro", title: "5. Jornada D7", description: "Mentoria individual: semanas, exercícios e acompanhamento." },
  { file: "m06-ebook", audience: "membro", title: "6. E-book", description: "Baixar o e-book com a cópia personalizada." },
  { file: "m07-avisos", audience: "membro", title: "7. Avisos (o sininho)", description: "Lembretes, novidades e avisos do Domingues." },
  { file: "m08-preco-de-membro", audience: "membro", title: "8. Preço de membro", description: "Quem já é membro paga menos nos outros produtos." },
  { file: "m09-pedir-um-produto", audience: "membro", title: "9. Pedir um produto", description: "Visitante pede o produto e combina o pagamento pelo WhatsApp." },
  { file: "m10-minha-conta", audience: "membro", title: "10. Minha conta e privacidade", description: "Dados pessoais, baixar meus dados e pedir exclusão." },
  { file: "a01-visao-geral", audience: "admin", title: "1. Visão geral do painel", description: "Menu, pedidos pendentes e como se orientar." },
  { file: "a02-pedidos", audience: "admin", title: "2. Pedidos", description: "Aprovar ou recusar pedidos de acesso." },
  { file: "a03-liberar-acesso", audience: "admin", title: "3. Liberar ou tirar acesso", description: "Liberar manualmente um produto para uma pessoa e revogar." },
  { file: "a04-agenda", audience: "admin", title: "4. Agenda", description: "Criar encontros (únicos ou em série), ver grupos e cancelar." },
  { file: "a05-turmas", audience: "admin", title: "5. Turmas", description: "Criar turmas do D7 em grupo e colocar pessoas nelas." },
  { file: "a06-exercicios", audience: "admin", title: "6. Exercícios e respostas", description: "Enviar exercício e ler o que o membro respondeu." },
  { file: "a07-avisos", audience: "admin", title: "7. Avisos", description: "Escrever um aviso, ver a prévia e enviar para um grupo." },
  { file: "a08-materiais", audience: "admin", title: "8. Materiais", description: "Publicar devocionais, indicações e links para os membros." },
  { file: "a09-ebook", audience: "admin", title: "9. E-book", description: "Enviar o PDF do e-book." },
  { file: "a10-precos", audience: "admin", title: "10. Preços", description: "Alterar preços de membro e de visitante." },
  { file: "a11-ver-como-membro", audience: "admin", title: "11. Ver como o membro vê", description: "Conferir a tela de uma pessoa, só para leitura." },
];
