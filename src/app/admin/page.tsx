import { Flash } from "@/components/Flash";
import { fmtDate } from "@/lib/format";
import { listAccessRequests } from "@/server/admin";
import { requireAdminUser } from "@/server/session";
import { decidirPedido } from "./actions";

const STATUS: Record<string, string> = {
  REQUESTED: "Novo", CALL_SCHEDULED: "Call marcada", APPROVED: "Aprovado", REJECTED: "Recusado", CANCELLED: "Cancelado",
};

export default async function Pedidos({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  const { ok, erro } = await searchParams;
  const { db } = await requireAdminUser();
  const rows = await listAccessRequests(db);
  const abertos = rows.filter((r) => r.r.status === "REQUESTED" || r.r.status === "CALL_SCHEDULED");
  const decididos = rows.filter((r) => !abertos.includes(r)).slice(0, 20);

  return (
    <>
      <h1>Pedidos de acesso</h1>
      <p className="sub">Pessoas que clicaram em “Quero conversar”. Depois da conversa, aprove ou recuse. Quando o Pix for confirmado, libere o produto em Pessoas → Liberar um produto.</p>
      <Flash ok={ok} erro={erro} />

      {abertos.length === 0 && <p className="empty-box">Nenhum pedido em aberto.</p>}
      <div className="grid">
        {abertos.map(({ r, user, product }) => (
          <section key={r.id} className="card">
            <h2>{user.name} <span className="badge lock">{STATUS[r.status]}</span></h2>
            <p>{user.email}{user.phone ? ` · ${user.phone}` : ""}</p>
            <span>Quer: <b>{product.name}</b> · pedido em {fmtDate(r.createdAt)}</span>
            {r.message && <p>“{r.message}”</p>}
            <form action={decidirPedido} className="inline-form">
              <input type="hidden" name="id" value={r.id} />
              <input name="nota" placeholder="Observação (opcional)" />
              <button className="btn" name="decisao" value="aprovar">Aprovar</button>
              <button className="btn ghost" name="decisao" value="recusar">Recusar</button>
            </form>
            {user.phone && (
              <a className="link" href={`https://wa.me/${user.phone.replace(/\D/g, "")}`}>Chamar no WhatsApp</a>
            )}
          </section>
        ))}
      </div>

      {decididos.length > 0 && (
        <>
          <h2 className="section">Últimos decididos</h2>
          <ul className="plain">
            {decididos.map(({ r, user, product }) => (
              <li key={r.id}><b>{user.name}</b> · {product.name} · {STATUS[r.status]} {r.decidedAt ? `em ${fmtDate(r.decidedAt)}` : ""}</li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
