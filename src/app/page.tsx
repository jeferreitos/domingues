import { redirect } from "next/navigation";
import { buildShowcase, formatBRL, type ShowcaseState } from "@/domain";
import { supabaseConfigured } from "@/lib/supabase/env";
import { sair } from "./entrar/actions";
import { quererConversar } from "./actions";
import { SLOGAN, whatsappLink } from "@/config";
import { PRODUCT_SEEDS } from "@/catalog/products.seed";
import { Notifications } from "@/components/Notifications";
import { SiteHeader } from "@/components/SiteHeader";
import { DEMO_NOTIFICATIONS, DEMO_NOW, PROFILES, demoPrices, demoProducts } from "@/demo/data";

const FRIENDLY: Record<string, string> = {
  terapia: "Sessões individuais online de 50 minutos.",
  "jornada-d7": "7 semanas, 2 encontros por semana, acompanhamento próximo.",
  "d7-grupo": "Mentoria em grupo, terças e quintas às 20h.",
  "estudo-biblico": "Aulas online 2x por semana, sem viés religioso.",
  ebook: "Material para baixar e ler no seu ritmo.",
  "despertar-digital": "8 semanas de mentoria individual para criar conteúdo.",
};

/** Produtos cobrados todo mês (o preço mostra "/mês"). */
const MONTHLY = new Set(["estudo-biblico"]);

function dateBR(d: Date | null) {
  return d ? d.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) : null;
}

function Action({ st, productId, slug, name, real, q = "" }: { st: ShowcaseState; productId: string; slug: string; name: string; real: boolean; q?: string }) {
  switch (st.state) {
    case "OWNED":
      return (
        <>
          <span>
            {st.via === "INCLUDED" ? "Incluído na sua mentoria" : "Acesso ativo"}
            {st.expiresAt ? ` · até ${dateBR(st.expiresAt)}` : ""}
          </span>
          <a className="btn" href={`/produto/${slug}${q}`}>Abrir</a>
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
            {formatBRL(p.amountCents)}{MONTHLY.has(slug) && <small> /mês</small>}
          </span>
          {p.memberSavingsCents > 0 && p.audience === "MEMBER" && (
            <span className="save">Preço de membro · você economiza {formatBRL(p.memberSavingsCents)}</span>
          )}
          <a className="btn" href={whatsappLink(`Olá! Quero ${st.renewal ? "renovar" : "adquirir"}: ${name} (${formatBRL(p.amountCents)}${MONTHLY.has(slug) ? " por mês" : ""}). Como faço o pagamento por Pix?`)}>
            {st.renewal ? "Renovar pelo WhatsApp" : "Quero este — falar no WhatsApp"}
          </a>
          <small className="muted">Pagamento por Pix combinado com a nossa equipe. O acesso é liberado assim que confirmarmos.</small>
        </>
      );
    }
    case "GATED_LOCKED":
      return (
        <>
          <span>Acesso por conversa com a equipe.</span>
          {real ? (
            <form action={quererConversar.bind(null, productId)}><button className="btn ghost">Quero conversar</button></form>
          ) : (
            <a className="btn ghost" href={whatsappLink(`Olá! Tenho interesse em: ${name}.`)}>Quero conversar</a>
          )}
        </>
      );
    case "GATED_PENDING":
      return (
        <>
          <span>{st.status === "CALL_SCHEDULED" ? "Sua call está agendada." : "Pedido recebido — a equipe vai entrar em contato."}</span>
          <a className="btn ghost" href={whatsappLink(`Olá! Sobre meu pedido de: ${name}.`)}>Falar no WhatsApp</a>
        </>
      );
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

type Entry = { id: string; slug: string; name: string };

async function loadReal(ver?: string) {
  const [{ supabaseServer }, { getDb }, { ensureAppUser }, { loadShowcaseInput }, { listForUser }] = await Promise.all([
    import("@/lib/supabase/server"), import("@/db/client"), import("@/server/appUser"),
    import("@/server/showcase"), import("@/server/notifications"),
  ]);
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getUser();
  if (!data.user?.email) redirect("/entrar");
  const db = getDb();
  const now = new Date();
  const user = await ensureAppUser(db, {
    id: data.user.id, email: data.user.email, emailVerified: !!data.user.email_confirmed_at,
    name: (data.user.user_metadata?.name as string | undefined) ?? null,
  });
  // Admin pode ver a tela de outra pessoa (só leitura) com ?ver=<id>.
  let viewing: { id: string; name: string } | null = null;
  if (ver && user.role === "ADMIN" && ver !== user.id) {
    const { eq } = await import("drizzle-orm");
    const { users } = await import("@/db/schema");
    const [t] = await db.select().from(users).where(eq(users.id, ver));
    if (t) viewing = { id: t.id, name: t.name };
  }
  const subject = viewing?.id ?? user.id;
  const input = await loadShowcaseInput(db, subject, now, { unlockAll: user.role === "ADMIN" && !viewing });
  const { items } = await listForUser(db, subject, now);
  const rel = (d: Date) => d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
  return {
    entries: input.catalog as Entry[],
    showcase: buildShowcase(input),
    notifications: items.map((n) => ({ id: n.id, title: n.title, body: n.body, when: rel(n.sendAt), read: !!n.readAt })),
    userName: viewing?.name ?? user.name,
    viewing,
    isAdmin: user.role === "ADMIN",
  };
}

export default async function Home({ searchParams }: { searchParams: Promise<{ perfil?: string; ver?: string }> }) {
  if (supabaseConfigured() && process.env.DATABASE_URL) {
    const r = await loadReal((await searchParams).ver);
    const q = r.viewing ? `?ver=${r.viewing.id}` : "";
    return (
      <>
        <SiteHeader band>
          {r.isAdmin && <a className="link on-dark" href="/admin">Administração</a>}
          <Notifications initial={r.notifications} />
          <a className="link on-dark" href="/conta">Minha conta</a>
          <form action={sair}><button className="link">Sair</button></form>
        </SiteHeader>
        <main>
          <Welcome title={`Olá, ${r.userName.split(" ")[0]}`} text={`${SLOGAN}. O que você ainda não tem aparece com cadeado.`} />
          {r.viewing && <p className="empty-box"><b>Modo conferência:</b> você está vendo a tela de {r.viewing.name} (só leitura). <a href="/admin/pessoas">Voltar ao painel</a></p>}
          {r.isAdmin && !r.viewing && <p className="empty-box">Você é administrador: todos os produtos aparecem liberados para você conferir as telas.</p>}
          <Cards entries={r.entries} showcase={r.showcase} real q={q} />
        </main>
      </>
    );
  }

  const { perfil } = await searchParams;
  const key = perfil && perfil in PROFILES ? perfil : "visitante";
  const profile = PROFILES[key]!;
  const showcase = buildShowcase({
    userId: "demo", now: DEMO_NOW, products: demoProducts, prices: demoPrices,
    entitlements: profile.entitlements, accessRequests: profile.accessRequests,
  });
  return (
    <>
      <SiteHeader band><Notifications initial={DEMO_NOTIFICATIONS} /></SiteHeader>
      <main>
        <Welcome title="Despertar com Domingues" text="Tudo em um só lugar. O que você ainda não tem aparece com cadeado." />
        <div className="demo">
          <strong>Modo demonstração</strong> — preços fictícios, data fixa (10/03/2026). Veja a vitrine como:
          <div className="profiles">
            {Object.entries(PROFILES).map(([k, p]) => (
              <a key={k} href={`/?perfil=${k}`} aria-current={k === key} title={p.description}>{p.label}</a>
            ))}
          </div>
          <div style={{ marginTop: 6 }}>{profile.description}</div>
        </div>
        <Cards entries={PRODUCT_SEEDS.map((s) => ({ id: s.slug, slug: s.slug, name: s.name }))} showcase={showcase} real={false} />
      </main>
    </>
  );
}

function Welcome({ title, text }: { title: string; text: string }) {
  return (
    <section className="welcome">
      <img src="/brand/domingues.jpg" alt="Domingues" width={96} height={96} />
      <div>
        <h1>{title}</h1>
        <p>{text}</p>
      </div>
    </section>
  );
}

function Cards({ entries, showcase, real, q = "" }: { entries: Entry[]; showcase: Map<string, ShowcaseState>; real: boolean; q?: string }) {
  return (
    <div className="grid">
      {entries.map((e) => {
        const st = showcase.get(e.id);
        if (!st) return null;
        return (
          <section key={e.id} className={`card${st.state === "OWNED" ? " owned" : " locked"}`}>
            <h2>{e.name} <Badge st={st} /></h2>
            <p>{FRIENDLY[e.slug]}</p>
            <Action st={st} productId={e.id} slug={e.slug} name={e.name} real={real} q={q} />
          </section>
        );
      })}
    </div>
  );
}
