import { Flash } from "@/components/Flash";
import { fmtMoney } from "@/lib/format";
import { listPrices } from "@/server/admin";
import { requireAdminUser } from "@/server/session";
import { salvarPrecos } from "../actions";

export default async function Precos({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  const { ok, erro } = await searchParams;
  const { db } = await requireAdminUser();
  const rows = await listPrices(db, new Date());
  return (
    <>
      <h1>Preços</h1>
      <p className="sub"><b>Visitante</b>: quem nunca comprou nada na comunidade. <b>Membro</b>: quem já tem algum produto. Deixe em branco para o produto aparecer como “Em breve”.</p>
      <Flash ok={ok} erro={erro} />
      <div className="grid">
        {rows.map(({ product, visitorCents, memberCents }) => (
          <section key={product.id} className="card">
            <h2>{product.name} {product.acquisition === "GATED" && <span className="badge lock">🔒 fechado</span>}</h2>
            <form action={salvarPrecos} className="inline-form">
              <input type="hidden" name="productId" value={product.id} />
              <label>Visitante (R$)<input name="visitante" inputMode="decimal" defaultValue={fmtMoney(visitorCents)} placeholder="ex.: 49,90" /></label>
              <label>Membro (R$)<input name="membro" inputMode="decimal" defaultValue={fmtMoney(memberCents)} placeholder="ex.: 39,90" /></label>
              <button className="btn">Salvar</button>
            </form>
          </section>
        ))}
      </div>
    </>
  );
}
