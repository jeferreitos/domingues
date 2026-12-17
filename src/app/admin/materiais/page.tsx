import { asc } from "drizzle-orm";
import { Flash } from "@/components/Flash";
import { products } from "@/db/schema";
import { fmtDate } from "@/lib/format";
import { listContent } from "@/server/adminContent";
import { requireAdminUser } from "@/server/session";
import { publicarMaterial, removerMaterial } from "../actions";

const TIPOS: [string, string][] = [
  ["DEVOTIONAL", "Devocional"], ["BOOK_TIP", "Dica de livro"], ["LESSON_LINK", "Link de aula"], ["ANNOUNCEMENT", "Aviso"],
];

export default async function Materiais({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  const { ok, erro } = await searchParams;
  const { db } = await requireAdminUser();
  const prods = await db.select().from(products).orderBy(asc(products.sortOrder));
  const items = await listContent(db);

  return (
    <>
      <h1>Materiais</h1>
      <p className="sub">Devocionais, dicas de livro, links de aula e avisos que aparecem dentro do produto.</p>
      <Flash ok={ok} erro={erro} />
      <section className="card">
        <h2>Novo material</h2>
        <form action={publicarMaterial} className="form">
          <label>Produto
            <select name="productId" required>{prods.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          </label>
          <label>Tipo
            <select name="tipo">{TIPOS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </label>
          <label>Título<input name="titulo" required /></label>
          <label>Texto (opcional)<textarea name="texto" rows={4} /></label>
          <label>Link (opcional)<input name="link" type="url" placeholder="https://..." /></label>
          <label>Aparece a partir de (vazio = agora)<input name="data" type="date" /></label>
          <button className="btn">Publicar</button>
        </form>
      </section>
      <h2 className="section">Publicados</h2>
      {items.length === 0 ? <p className="empty-box">Nada publicado ainda.</p> : (
        <ul className="plain">
          {items.map(({ c, product }) => (
            <li key={c.id}>
              <b>{c.title}</b> · {product.name} · {TIPOS.find(([v]) => v === c.kind)?.[1] ?? c.kind} · {fmtDate(c.publishAt)}
              {c.kind !== "FILE" && (
                <form action={removerMaterial} className="inline-form small">
                  <input type="hidden" name="id" value={c.id} />
                  <button className="btn ghost">Remover</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
