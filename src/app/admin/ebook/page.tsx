import { eq } from "drizzle-orm";
import { contentItems, products } from "@/db/schema";
import { fmtDate } from "@/lib/format";
import { requireAdminUser } from "@/server/session";
import { Upload } from "./Upload";

export default async function Ebook() {
  const { db } = await requireAdminUser();
  const [p] = await db.select().from(products).where(eq(products.kind, "EBOOK"));
  const files = p ? await db.select().from(contentItems).where(eq(contentItems.productId, p.id)) : [];
  return (
    <>
      <h1>E-book</h1>
      <p className="sub">Envie o PDF aqui. Fica guardado em área privada e cada cliente baixa uma cópia com o nome e e-mail dele no rodapé. Quem tem a Jornada D7 também baixa.</p>
      {!p ? <p className="empty-box">Produto e-book não encontrado.</p> : (
        <>
          <section className="card"><h2>Enviar PDF</h2><Upload productId={p.id} /></section>
          <h2 className="section">Arquivos</h2>
          {files.filter((f) => f.kind === "FILE").length === 0 ? <p className="empty-box">Nenhum arquivo enviado ainda.</p> : (
            <ul className="plain">{files.filter((f) => f.kind === "FILE").map((f) => <li key={f.id}><b>{f.title}</b> · enviado em {fmtDate(f.publishAt)} · <a href={`/api/baixar/${f.id}`}>Baixar (teste)</a></li>)}</ul>
          )}
        </>
      )}
    </>
  );
}
