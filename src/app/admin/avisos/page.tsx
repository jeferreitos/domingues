import { asc } from "drizzle-orm";
import { Flash } from "@/components/Flash";
import { products, users } from "@/db/schema";
import { resolveAudience, type Audience } from "@/server/announcements";
import { requireAdminUser } from "@/server/session";
import { enviarAviso } from "../actions";

type SP = { ok?: string; erro?: string; para?: string; titulo?: string; texto?: string; link?: string; ver?: string };

function parse(para?: string): Audience | null {
  if (!para) return null;
  if (para === "todos") return { kind: "ALL" };
  if (para.startsWith("produto:")) return { kind: "PRODUCT", productId: para.slice(8) };
  if (para.startsWith("pessoa:")) return { kind: "USER", userId: para.slice(7) };
  return null;
}

export default async function Avisos({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { db } = await requireAdminUser();
  const prods = await db.select().from(products).orderBy(asc(products.sortOrder));
  const people = await db.select().from(users).orderBy(asc(users.name));
  const aud = parse(sp.para);
  const preview = sp.ver && aud && sp.titulo && sp.texto ? await resolveAudience(db, aud, new Date()) : null;

  return (
    <>
      <h1>Avisos</h1>
      <p className="sub">Escreva um aviso, confira como fica e só então envie. Ele aparece no sino e no popup dos clientes.</p>
      <Flash ok={sp.ok} erro={sp.erro} />
      <section className="card">
        <h2>Novo aviso</h2>
        <form action="/admin/avisos" method="get" className="form">
          <input type="hidden" name="ver" value="1" />
          <label>Para quem
            <select name="para" defaultValue={sp.para ?? "todos"}>
              <option value="todos">Todos os clientes</option>
              <optgroup label="Quem tem o produto">{prods.map((p) => <option key={p.id} value={`produto:${p.id}`}>{p.name}</option>)}</optgroup>
              <optgroup label="Uma pessoa">{people.map((u) => <option key={u.id} value={`pessoa:${u.id}`}>{u.name} · {u.email}</option>)}</optgroup>
            </select>
          </label>
          <label>Título (até 80)<input name="titulo" required maxLength={80} defaultValue={sp.titulo} placeholder="ex.: Aula hoje às 20h" /></label>
          <label>Texto (até 400)<textarea name="texto" required rows={4} maxLength={400} defaultValue={sp.texto} /></label>
          <label>Link (opcional)<input name="link" type="url" defaultValue={sp.link} placeholder="https://zoom.us/..." /></label>
          <button className="btn ghost">Ver como vai ficar</button>
        </form>
      </section>
      {preview && (
        <section className="card" style={{ marginTop: 14 }}>
          <h2>Pré-visualização</h2>
          <div className="empty-box"><b>{sp.titulo}</b><br />{sp.texto}{sp.link && <><br /><a href={sp.link}>{sp.link}</a></>}</div>
          <p><b>{preview.length}</b> {preview.length === 1 ? "pessoa vai receber" : "pessoas vão receber"}
            {preview.length > 0 && preview.length <= 8 ? `: ${preview.map((p) => p.name).join(", ")}` : ""}.</p>
          {preview.length > 0 ? (
            <form action={enviarAviso}>
              <input type="hidden" name="para" value={sp.para} /><input type="hidden" name="titulo" value={sp.titulo} />
              <input type="hidden" name="texto" value={sp.texto} /><input type="hidden" name="link" value={sp.link ?? ""} />
              <button className="btn">Enviar agora</button>
            </form>
          ) : <p>Ninguém para receber. Escolha outro público.</p>}
        </section>
      )}
    </>
  );
}
