import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { users } from "@/db/schema";
import { Flash } from "@/components/Flash";
import { SiteHeader } from "@/components/SiteHeader";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { getProductView } from "@/server/productView";
import { requireUser } from "@/server/session";
import { responderExercicio } from "../actions";

export const dynamic = "force-dynamic";

const KIND_LABEL = { DEVOTIONAL: "Devocional", BOOK_TIP: "Indicação de leitura", LESSON_LINK: "Aula", ANNOUNCEMENT: "Aviso", FILE: "Arquivo" } as const;

export default async function Produto({ params, searchParams }: {
  params: Promise<{ slug: string }>; searchParams: Promise<{ ok?: string; erro?: string; ver?: string }>;
}) {
  const { slug } = await params;
  const { ok, erro, ver } = await searchParams;
  const { db, user } = await requireUser();
  const isAdmin = user.role === "ADMIN";
  let subject = user.id;
  let viewing: { id: string; name: string } | null = null;
  if (ver && isAdmin && ver !== user.id) {
    const [t] = await db.select().from(users).where(eq(users.id, ver));
    if (t) { subject = t.id; viewing = { id: t.id, name: t.name }; }
  }
  const q = viewing ? `?ver=${viewing.id}` : "";
  const v = await getProductView(db, subject, slug, new Date(), { unlockAll: isAdmin && !viewing });
  if (!v) {
    redirect(`/${q}`);
  }
  const { product: p } = v;
  const hasLive = p.kind !== "EBOOK";
  const hasFollowUp = ["THERAPY", "MENTORING_1ON1", "MENTORING_GROUP", "CONTENT_MENTORING"].includes(p.kind);
  const exercises = v.notes.filter((n) => n.kind === "EXERCISE");
  const notes = v.notes.filter((n) => n.kind === "NOTE");
  const files = v.content.filter((c) => c.kind === "FILE");
  const reading = v.content.filter((c) => c.kind !== "FILE");

  return (
    <>
      <SiteHeader><a className="link on-dark" href={`/${q}`}>← Voltar</a>{isAdmin && <a className="link on-dark" href="/admin">Administração</a>}</SiteHeader>
      <main>
        <section className="product-hero">
          <span className="badge">{v.via === "INCLUDED" ? "Incluído na sua mentoria" : "Seu acesso"}</span>
          <h1>{p.name}</h1>
          <p className="sub">Acesso {v.expiresAt ? `até ${fmtDate(v.expiresAt)}` : "sem data de vencimento"}.</p>
        </section>
        {viewing && <p className="empty-box"><b>Modo conferência:</b> tela de {viewing.name} (só leitura).</p>}
        <Flash ok={ok} erro={erro} />

        {hasLive && (
          <section className="block">
            <h2>Próximos encontros</h2>
            {v.events.length === 0 ? <p className="empty-box">Nenhum encontro marcado por enquanto. Quando a equipe marcar, aparece aqui e você recebe um aviso.</p> : (
              <ul className="events">
                {v.events.map((e) => (
                  <li key={e.id}>
                    <div className="when">{fmtDateTime(e.startsAt)}</div>
                    <div>
                      <b>{e.title}</b>
                      {e.hostName && <div className="muted">com {e.hostName}</div>}
                    </div>
                    {e.meetingUrl && <a className="btn" href={e.meetingUrl} target="_blank" rel="noreferrer">Entrar</a>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {p.communityUrl && (
          <section className="block">
            <h2>Grupo de WhatsApp</h2>
            <p className="muted">Acompanhamento e avisos entre os encontros.</p>
            <a className="btn" href={p.communityUrl} target="_blank" rel="noreferrer">Entrar no grupo</a>
          </section>
        )}

        {hasFollowUp && (
          <section className="block">
            <h2>Exercícios</h2>
            {exercises.length === 0 ? <p className="empty-box">Seus exercícios aparecem aqui depois dos encontros.</p> : (
              <div className="grid">
                {exercises.map((n) => (
                  <div key={n.id} className="card">
                    <b>{n.body}</b>
                    {n.dueAt && <span className="muted">Para {fmtDate(n.dueAt)}</span>}
                    {n.completedAt ? (
                      <p className="done">✓ Respondido em {fmtDate(n.completedAt)}<br /><span className="muted">{n.clientResponse}</span></p>
                    ) : viewing ? (
                      <p className="muted">Ainda não respondido.</p>
                    ) : (
                      <form action={responderExercicio} className="form">
                        <input type="hidden" name="noteId" value={n.id} />
                        <input type="hidden" name="slug" value={p.slug} />
                        <label>Sua resposta<textarea name="resposta" rows={3} required /></label>
                        <button className="btn">Enviar resposta</button>
                      </form>
                    )}
                  </div>
                ))}
              </div>
            )}
            {notes.length > 0 && (
              <>
                <h2 className="section">Anotações</h2>
                <div className="grid">
                  {notes.map((n) => (
                    <div key={n.id} className="card"><p className="muted">{fmtDate(n.createdAt)}</p><span>{n.body}</span></div>
                  ))}
                </div>
              </>
            )}
          </section>
        )}

        {(reading.length > 0 || p.kind === "STUDY_GROUP") && (
          <section className="block">
            <h2>Materiais</h2>
            {reading.length === 0 ? <p className="empty-box">Os devocionais e as indicações de leitura aparecem aqui.</p> : (
              <div className="grid">
                {reading.map((c) => (
                  <div key={c.id} className="card">
                    <span className="badge lock">{KIND_LABEL[c.kind]}</span>
                    <b>{c.title}</b>
                    {c.body && <p>{c.body}</p>}
                    {c.url && <a className="link" href={c.url} target="_blank" rel="noreferrer">Abrir</a>}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {p.kind === "EBOOK" && (
          <section className="block">
            <h2>Seu e-book</h2>
            {files.length === 0
              ? <p className="empty-box">O arquivo estará disponível para baixar aqui em breve.</p>
              : files.map((f) => <div key={f.id} className="card"><b>{f.title}</b><a className="btn" href={`/api/baixar/${f.id}`}>Baixar PDF</a></div>)}
          </section>
        )}
      </main>
    </>
  );
}
