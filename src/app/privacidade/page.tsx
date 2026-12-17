import { SiteHeader } from "@/components/SiteHeader";
import { whatsappLink } from "@/config";

export const metadata = { title: "Política de privacidade" };

export default function Privacidade() {
  return (
    <>
      <SiteHeader><a className="link on-dark" href="/">Início</a></SiteHeader>
      <main className="legal">
        <h1>Política de privacidade</h1>
        <p className="muted">Versão em revisão. Última atualização: dezembro de 2026. Em conformidade com a Lei Geral de Proteção de Dados (LGPD).</p>
        <h2>Quais dados guardamos</h2>
        <ul>
          <li>Nome, e-mail e, se você informar, telefone.</li>
          <li>Seus acessos (quais produtos, de quando até quando) e pedidos.</li>
          <li>Agenda dos seus encontros e os avisos que enviamos.</li>
          <li>Nos acompanhamentos: exercícios, suas respostas e anotações que a equipe deixar para você. Esses dados podem ser sensíveis e são tratados com cuidado extra.</li>
          <li>Registro de downloads do e-book (quem e quando).</li>
        </ul>
        <h2>Para que usamos</h2>
        <p>Para prestar o serviço que você contratou: liberar seu acesso, organizar seus encontros, enviar avisos dentro do app e dar suporte. Não vendemos seus dados.</p>
        <h2>Quem vê</h2>
        <p>Só você e a equipe autorizada. Anotações marcadas como internas nunca aparecem para você nem para outros clientes. Usamos provedores de infraestrutura (hospedagem e banco de dados) para o app funcionar.</p>
        <h2>Por quanto tempo</h2>
        <p>Enquanto sua conta existir e pelo prazo que a lei exigir. Você pode pedir a exclusão da conta e dos dados, salvo os que precisamos guardar por obrigação legal.</p>
        <h2>Seus direitos</h2>
        <p>Você pode pedir acesso, correção, exportação e exclusão dos seus dados, e revogar o consentimento, a qualquer momento.</p>
        <h2>Contato</h2>
        <p><a href={whatsappLink("Olá! Quero exercer meus direitos sobre meus dados (LGPD).")}>Fale com a equipe pelo WhatsApp</a>.</p>
      </main>
    </>
  );
}
