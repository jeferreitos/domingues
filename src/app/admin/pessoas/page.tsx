import { Flash } from "@/components/Flash";
import { fmtDate } from "@/lib/format";
import { listCohorts, listPeople } from "@/server/admin";
import { requireAdminUser } from "@/server/session";
import { products as productsTable } from "@/db/schema";
import { asc } from "drizzle-orm";
import { enviarAnotacao, liberarAcesso, revogarAcesso } from "../actions";

export default async function Pessoas({ searchParams }: { searchParams: Promise<{ q?: string; ok?: string; erro?: string }> }) {
  const { q, ok, erro } = await searchParams;
  const { db } = await requireAdminUser();
  const people = await listPeople(db, new Date(), q);
  const prods = await db.select().from(productsTable).orderBy(asc(productsTable.sortOrder));
  const turmas = await listCohorts(db);

  return (
    <>
      <h1>Pessoas</h1>
      <p className="sub">Libere ou remova o acesso de alguém a um produto. Tudo fica registrado.</p>
      <Flash ok={ok} erro={erro} />
      <form className="inline-form" action="/admin/pessoas">
        <input name="q" defaultValue={q} placeholder="Buscar por nome, e-mail ou celular" />
        <button className="btn">Buscar</button>
      </form>
      {people.length === 0 && <p className="empty-box">Ninguém encontrado.</p>}
      <div className="grid">
        {people.map(({ user, active, exercises }) => (
          <section key={user.id} className="card">
            <h2>{user.name} {user.role === "ADMIN" && <span className="badge">admin</span>}</h2>
            <p>{user.email}{user.phone ? ` · ${user.phone}` : ""} · <a href={`/?ver=${user.id}`}>Ver a tela desta pessoa</a></p>
            {active.length === 0 ? <span>Sem acessos ativos.</span> : (
              <ul className="plain">
                {active.map((a) => (
                  <li key={a.id}>
                    <b>{a.productName}</b> · {a.expiresAt ? `até ${fmtDate(a.expiresAt)}` : "sem vencimento"}
                    <form action={revogarAcesso} className="inline-form small">
                      <input type="hidden" name="id" value={a.id} />
                      <input name="motivo" placeholder="Motivo para remover" required />
                      <button className="btn ghost">Remover</button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
            {exercises.length > 0 && (
              <>
                <h3>Exercícios</h3>
                <ul className="plain">
                  {exercises.map((e) => (
                    <li key={e.id}>
                      <b>{e.productName}</b>: {e.body}{e.dueAt ? ` (para ${fmtDate(e.dueAt)})` : ""}
                      {!e.visible && <> <span className="badge lock">interno</span></>}
                      <br />
                      {e.answeredAt
                        ? <span className="done">✓ Respondeu em {fmtDate(e.answeredAt)}: “{e.response}”</span>
                        : <span className="muted">Ainda não respondeu.</span>}
                    </li>
                  ))}
                </ul>
              </>
            )}
            <details>
              <summary>Enviar exercício ou anotação</summary>
              <form action={enviarAnotacao} className="form">
                <input type="hidden" name="userId" value={user.id} />
                <label>Produto
                  <select name="productId" required>{prods.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
                </label>
                <label>Tipo
                  <select name="tipo"><option value="EXERCISE">Exercício</option><option value="NOTE">Anotação</option></select>
                </label>
                <label>Quem vê
                  <select name="visivel"><option value="sim">A pessoa vê (e recebe aviso)</option><option value="nao">Só a equipe</option></select>
                </label>
                <label>Texto<textarea name="texto" required rows={4} /></label>
                <label>Prazo (só exercício)<input name="prazo" type="date" /></label>
                <button className="btn">Enviar</button>
              </form>
            </details>
            <details>
              <summary>Liberar um produto</summary>
              <form action={liberarAcesso} className="form">
                <input type="hidden" name="userId" value={user.id} />
                <label>Produto
                  <select name="productId" required>
                    {prods.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </label>
                <label>Turma (só para produtos em grupo)
                  <select name="turmaId"><option value="">—</option>
                    {turmas.map(({ c, product }) => <option key={c.id} value={c.id}>{product.name} · {c.name}</option>)}
                  </select>
                </label>
                <label>Vence em (deixe vazio para seguir a regra do produto)
                  <input name="vencimento" type="date" />
                </label>
                <label>Observação<input name="nota" /></label>
                <button className="btn">Liberar acesso</button>
              </form>
            </details>
          </section>
        ))}
      </div>
    </>
  );
}
