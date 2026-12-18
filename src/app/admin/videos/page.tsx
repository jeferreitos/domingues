import { supabaseService } from "@/lib/supabase/admin";
import { requireAdminUser } from "@/server/session";
import { VIDEOS, type VideoItem } from "@/content/videos";

export const dynamic = "force-dynamic";

export default async function Videos() {
  await requireAdminUser();
  const sb = supabaseService();
  const paths = VIDEOS.flatMap((v) => [`${v.file}.mp4`, `${v.file}.jpg`]);
  const { data } = await sb.storage.from("videos").createSignedUrls(paths, 60 * 60 * 6);
  const url = new Map<string, string>((data ?? []).flatMap((d) => (d.path && d.signedUrl ? [[d.path, d.signedUrl] as [string, string]] : [])));
  const section = (title: string, sub: string, aud: VideoItem["audience"]) => (
    <>
      <h2 className="section">{title}</h2>
      <p className="sub">{sub}</p>
      <div className="grid">
        {VIDEOS.filter((v) => v.audience === aud).map((v) => (
          <section className="card" key={v.file}>
            <h2>{v.title}</h2>
            <p>{v.description}</p>
            {url.get(`${v.file}.mp4`) ? (
              <video controls preload="none" playsInline poster={url.get(`${v.file}.jpg`)} src={url.get(`${v.file}.mp4`)} style={{ width: "100%", borderRadius: 10, background: "#12022f" }} />
            ) : <p className="empty-box">Vídeo indisponível.</p>}
            {url.get(`${v.file}.mp4`) && <a className="link" href={url.get(`${v.file}.mp4`)} download={`${v.file}.mp4`}>Baixar vídeo</a>}
          </section>
        ))}
      </div>
    </>
  );
  return (
    <>
      <h1>Vídeos</h1>
      <p className="sub">Os vídeos usam uma pessoa e dados fictícios. Têm legendas na tela, sem narração: explique ao vivo.</p>
      {section("Para apresentar aos membros (live)", "Um vídeo por tela do app, na ordem de apresentação.", "membro")}
      {section("Ajuda para a equipe", "Como usar cada parte do painel.", "admin")}
    </>
  );
}
