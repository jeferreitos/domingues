import { SiteHeader } from "@/components/SiteHeader";
import { whatsappLink } from "@/config";

export const metadata = { title: "Termos de uso" };

export default function Termos() {
  return (
    <>
      <SiteHeader><a className="link on-dark" href="/">Início</a></SiteHeader>
      <main className="legal">
        <h1>Termos de uso</h1>
        <p className="muted">Versão em revisão. Última atualização: dezembro de 2026.</p>
        <h2>1. O que é este app</h2>
        <p>É o espaço Despertar com Domingues, onde você acessa os produtos que adquiriu (terapia, mentorias, grupos, e-book e programas), vê sua agenda, recebe avisos e materiais.</p>
        <h2>2. Sua conta</h2>
        <p>Você é responsável pelos dados que informa e por manter sua senha em segredo. A conta é pessoal e não deve ser compartilhada.</p>
        <h2>3. Acesso aos produtos</h2>
        <p>O acesso é liberado pela nossa equipe depois da combinação e da confirmação do pagamento, e vale pelo período de cada produto. Terminado o prazo, o acesso ao produto é encerrado.</p>
        <h2>4. Conteúdo e e-book</h2>
        <p>Os materiais são de uso pessoal. É proibido copiar, revender ou compartilhar. Os arquivos baixados trazem seu nome e e-mail como marca de licença.</p>
        <h2>5. Atendimentos</h2>
        <p>Os encontros são online. Faltas sem aviso prévio não são cobradas novamente: o encontro é remarcado conforme combinado com a equipe. O app não substitui atendimento de urgência; em situação de risco, procure o serviço de emergência da sua região (SAMU 192) ou o CVV (188).</p>
        <h2>6. Cancelamento e reembolso</h2>
        <p>Compras feitas pela internet têm direito de arrependimento em até 7 dias, nos termos do Código de Defesa do Consumidor. Fale com a equipe pelo WhatsApp.</p>
        <h2>7. Contato</h2>
        <p><a href={whatsappLink("Olá! Tenho uma dúvida sobre os termos de uso.")}>Fale com a equipe pelo WhatsApp</a>.</p>
      </main>
    </>
  );
}
