import { Flash } from "@/components/Flash";
import { SiteHeader } from "@/components/SiteHeader";
import { requireUser } from "@/server/session";
import { pedirExclusao } from "./actions";

export const dynamic = "force-dynamic";

export default async function Conta({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  const { ok, erro } = await searchParams;
  const { user } = await requireUser();
  return (
    <>
      <SiteHeader><a className="link on-dark" href="/">← Voltar</a></SiteHeader>
      <main>
        <h1>Minha conta</h1>
        <p className="sub">{user.name} · {user.email}</p>
        <Flash ok={ok} erro={erro} />
        <section className="card">
          <h2>Meus dados</h2>
          <p>Baixe uma cópia dos seus dados no app: cadastro, acessos, encontros, exercícios e avisos.</p>
          <a className="btn" href="/api/meus-dados">Baixar meus dados</a>
        </section>
        <section className="card" style={{ marginTop: 14 }}>
          <h2>Excluir minha conta</h2>
          <p>A equipe é avisada e conversa com você para concluir. Alguns dados podem precisar ser guardados por obrigação legal, e acessos pagos em andamento serão encerrados.</p>
          <form action={pedirExclusao}><button className="btn ghost">Pedir exclusão</button></form>
        </section>
        <p className="foot"><a href="/termos">Termos</a> · <a href="/privacidade">Privacidade</a></p>
      </main>
    </>
  );
}
