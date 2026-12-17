import { asc, ne } from "drizzle-orm";
import { Flash } from "@/components/Flash";
import { products, users } from "@/db/schema";
import { fmtDateTime } from "@/lib/format";
import { listCohorts } from "@/server/admin";
import { listGroupMembers, listUpcomingEvents } from "@/server/adminContent";
import { requireAdminUser } from "@/server/session";
import { cancelarEncontro, criarEncontros } from "../actions";

const DIAS = [["1", "Seg"], ["2", "Ter"], ["3", "Qua"], ["4", "Qui"], ["5", "Sex"], ["6", "Sáb"], ["0", "Dom"]];

export default async function Agenda({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  const { ok, erro } = await searchParams;
  const { db } = await requireAdminUser();
  const prods = await db.select().from(products).where(ne(products.kind, "EBOOK")).orderBy(asc(products.sortOrder));
  const people = await db.select().from(users).orderBy(asc(users.name));
  const events = await listUpcomingEvents(db, new Date());
  const turmas = await listCohorts(db);
  const grupos = await listGroupMembers(db, new Date());

  return (
    <>
      <h1>Agenda</h1>
      <p className="sub">Crie encontros (um só ou repetidos toda semana). Quem tem o produto de grupo é inscrito e recebe lembretes 24h e 1h antes. Horário de Brasília.</p>
      <Flash ok={ok} erro={erro} />
      <section className="card">
        <h2>Novo encontro</h2>
        <form action={criarEncontros} className="form">
          <label>Produto
            <select name="productId" required>{prods.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          </label>
          <label>Pessoa (só para encontros individuais: terapia, mentoria, Despertar Digital)
            <select name="userId"><option value="">—</option>{people.map((u) => <option key={u.id} value={u.id}>{u.name} · {u.email}</option>)}</select>
          </label>
          <label>Turma (só se o encontro for de uma turma específica; vazio = todo o grupo)
            <select name="turmaId"><option value="">Todo o grupo</option>{turmas.map(({ c, product }) => <option key={c.id} value={c.id}>{product.name} · {c.name}</option>)}</select>
          </label>
          <label>Título<input name="titulo" required placeholder="ex.: Encontro de estudo bíblico" /></label>
          <label>Primeira data<input name="data" type="date" required /></label>
          <label>Hora<input name="hora" type="time" required defaultValue="20:00" /></label>
          <label>Duração (minutos)<input name="duracao" type="number" min={5} defaultValue={60} /></label>
          <fieldset><legend>Repetir nos dias</legend>
            {DIAS.map(([v, l]) => <label key={v} className="check"><input type="checkbox" name="dias" value={v} /> {l}</label>)}
            <small>Sem marcar nada, repete no mesmo dia da semana da primeira data.</small>
          </fieldset>
          <label>Por quantas semanas<input name="semanas" type="number" min={1} max={52} defaultValue={1} /></label>
          <label>Link da reunião (opcional)<input name="link" type="url" placeholder="https://meet.google.com/..." /></label>
          <label>Quem conduz (opcional)<input name="anfitriao" placeholder="ex.: Professor convidado" /></label>
          <button className="btn">Criar</button>
        </form>
      </section>
      <h2 className="section">Quem está em cada grupo</h2>
      <p className="sub">Quem tem o acesso ativo entra sozinho nos encontros do grupo, inclusive nos já marcados. Para mudar, use Pessoas.</p>
      {grupos.map(({ product, members }) => (
        <section key={product.id} className="card">
          <h2>{product.name} <span className="badge">{members.length}</span></h2>
          {members.length === 0 ? <span>Ninguém com acesso ativo.</span> : <p>{members.map((m) => m.cohort ? `${m.name} (${m.cohort})` : m.name).join(", ")}</p>}
        </section>
      ))}
      <h2 className="section">Próximos encontros</h2>
      {events.length === 0 ? <p className="empty-box">Nenhum encontro agendado.</p> : (
        <ul className="plain">
          {events.map(({ e, product, people: ps }) => (
            <li key={e.id}>
              <b>{e.title}</b> · {product.name} · {fmtDateTime(e.startsAt)}
              {ps.length > 0 && <> · {ps.length === 1 ? ps[0] : `${ps.length} inscritos`}</>}
              <form action={cancelarEncontro} className="inline-form small">
                <input type="hidden" name="id" value={e.id} />
                <button className="btn ghost">Cancelar</button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
