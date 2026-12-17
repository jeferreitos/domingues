import { buildShowcase, formatBRL, type ShowcaseState } from "@/domain";
import { PRODUCT_SEEDS } from "@/catalog/products.seed";
import { Notifications } from "@/components/Notifications";
import { DEMO_NOTIFICATIONS, DEMO_NOW, PROFILES, demoPrices, demoProducts } from "@/demo/data";

const FRIENDLY: Record<string, string> = {
  terapia: "Sessões individuais online de 1h.",
  "jornada-d7": "7 semanas, 2 encontros por semana, acompanhamento próximo.",
  "d7-grupo": "Mentoria em grupo, terças e quintas às 20h.",
  "estudo-biblico": "Aulas online 2x por semana, sem viés religioso.",
  ebook: "Material para baixar e ler no seu ritmo.",
  "despertar-digital": "8 semanas de mentoria individual para criar conteúdo.",
};

function dateBR(d: Date | null) {
  return d ? d.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) : null;
}

function Action({ st }: { st: ShowcaseState }) {
  switch (st.state) {
    case "OWNED":
      return (
        <>
          <span>
            {st.via === "INCLUDED" ? "Incluído na sua mentoria" : "Acesso ativo"}
            {st.expiresAt ? ` · até ${dateBR(st.expiresAt)}` : ""}
          </span>
          <button className="btn">Abrir</button>
        </>
      );
    case "BUYABLE":
    case "GATED_APPROVED": {
      if (!st.price) return <button className="btn" disabled>Em breve</button>;
      const p = st.price;
      return (
        <>
          <span className="price">
            {p.audience === "MEMBER" && p.visitorAmountCents != null && <s>{formatBRL(p.visitorAmountCents)}</s>}
            {formatBRL(p.amountCents)}
          </span>
          {p.memberSavingsCents > 0 && p.audience === "MEMBER" && (
            <span className="save">Preço de membro · você economiza {formatBRL(p.memberSavingsCents)}</span>
          )}
          <button className="btn">{st.renewal ? "Renovar" : st.state === "GATED_APPROVED" ? "Liberado — pagar agora" : "Desbloquear"}</button>
        </>
      );
    }
    case "GATED_LOCKED":
      return (
        <>
          <span>Acesso por conversa com a equipe.</span>
          <button className="btn ghost">Quero conversar</button>
        </>
      );
    case "GATED_PENDING":
      return <span>{st.status === "CALL_SCHEDULED" ? "Sua call está agendada." : "Pedido recebido — a equipe vai entrar em contato."}</span>;
    case "GATED_REJECTED":
      return <span>Este produto não está disponível para você no momento.</span>;
    case "NO_PRICE":
      return <button className="btn" disabled>Em breve</button>;
  }
}

function Badge({ st }: { st: ShowcaseState }) {
  if (st.state === "OWNED")
    return st.expiringSoon ? <span className="badge warn">vence em breve</span> : <span className="badge">seu</span>;
  if (st.state === "GATED_LOCKED" || st.state === "GATED_REJECTED") return <span className="badge lock">🔒 fechado</span>;
  if (st.state === "GATED_PENDING") return <span className="badge warn">em análise</span>;
  if (st.state === "GATED_APPROVED") return <span className="badge">liberado</span>;
  return <span className="badge lock">🔒</span>;
}

export default async function Home({ searchParams }: { searchParams: Promise<{ perfil?: string }> }) {
  const { perfil } = await searchParams;
  const key = perfil && perfil in PROFILES ? perfil : "visitante";
  const profile = PROFILES[key]!;
  const showcase = buildShowcase({
    userId: "demo", now: DEMO_NOW, products: demoProducts, prices: demoPrices,
    entitlements: profile.entitlements, accessRequests: profile.accessRequests,
  });

  return (
    <main>
      <div className="top">
        <div>
          <h1>Clube Domingues</h1>
          <p className="sub">Tudo em um só lugar. O que você ainda não tem aparece com cadeado.</p>
        </div>
        <Notifications initial={DEMO_NOTIFICATIONS} />
      </div>

      <div className="demo">
        <strong>Modo demonstração</strong> — preços fictícios, data fixa (10/03/2026). Veja a vitrine como:
        <div className="profiles">
          {Object.entries(PROFILES).map(([k, p]) => (
            <a key={k} href={`/?perfil=${k}`} aria-current={k === key} title={p.description}>{p.label}</a>
          ))}
        </div>
        <div style={{ marginTop: 6 }}>{profile.description}</div>
      </div>

      <div className="grid">
        {PRODUCT_SEEDS.map((s) => {
          const st = showcase.get(s.slug)!;
          const locked = st.state !== "OWNED";
          return (
            <section key={s.slug} className={`card${locked ? " locked" : ""}`}>
              <h2>{s.name} <Badge st={st} /></h2>
              <p>{FRIENDLY[s.slug]}</p>
              <Action st={st} />
            </section>
          );
        })}
      </div>
    </main>
  );
}
