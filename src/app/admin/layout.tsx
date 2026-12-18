import { SiteHeader } from "@/components/SiteHeader";
import { requireAdminUser } from "@/server/session";

export const dynamic = "force-dynamic";

const links = [
  ["/admin", "Pedidos"], ["/admin/pessoas", "Pessoas"], ["/admin/agenda", "Agenda"], ["/admin/avisos", "Avisos"], ["/admin/materiais", "Materiais"], ["/admin/ebook", "E-book"], ["/admin/precos", "Preços"], ["/admin/turmas", "Turmas"], ["/admin/videos", "Vídeos"],
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdminUser();
  return (
    <>
      <SiteHeader><a className="link on-dark" href="/">Ver como membro (tudo liberado)</a></SiteHeader>
      <main>
        <nav className="admin-nav" aria-label="Administração">
          {links.map(([href, label]) => <a key={href} href={href}>{label}</a>)}
        </nav>
        {children}
      </main>
    </>
  );
}
