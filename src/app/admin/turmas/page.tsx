import { asc, eq } from "drizzle-orm";
import { Flash } from "@/components/Flash";
import { products } from "@/db/schema";
import { fmtDate } from "@/lib/format";
import { listCohorts } from "@/server/admin";
import { requireAdminUser } from "@/server/session";
import { criarTurma } from "../actions";

export default async function Turmas({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  const { ok, erro } = await searchParams;
  const { db } = await requireAdminUser();
  const [turmas, grupo] = await Promise.all([
    listCohorts(db),
    db.select().from(products).where(eq(products.kind, "MENTORING_GROUP")).orderBy(asc(products.sortOrder)),
  ]);
  return (
    <>
      <h1>Turmas</h1>
      <p className="sub">Produtos em grupo (D7 em grupo) funcionam por turma. O acesso de quem entra termina no fim da turma.</p>
      <Flash ok={ok} erro={erro} />
      <section className="card">
        <h2>Nova turma</h2>
        <form action={criarTurma} className="form">
          <label>Produto
            <select name="productId" required>{grupo.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          </label>
          <label>Nome da turma<input name="nome" required placeholder="ex.: Turma 1 – Março" /></label>
          <label>Início<input name="inicio" type="date" required /></label>
          <label>Fim (o acesso termina neste dia)<input name="fim" type="date" required /></label>
          <label>Vagas (opcional)<input name="vagas" type="number" min={1} /></label>
          <button className="btn">Criar turma</button>
        </form>
      </section>
      <h2 className="section">Turmas criadas</h2>
      {turmas.length === 0 ? <p className="empty-box">Nenhuma turma ainda.</p> : (
        <ul className="plain">
          {turmas.map(({ c, product }) => (
            <li key={c.id}><b>{c.name}</b> · {product.name} · {fmtDate(c.startsAt)} a {fmtDate(c.endsAt)}{c.capacity ? ` · ${c.capacity} vagas` : ""}</li>
          ))}
        </ul>
      )}
    </>
  );
}
