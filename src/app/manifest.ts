import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Clube Domingues",
    short_name: "Domingues",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f3ee",
    theme_color: "#1f3a34",
    lang: "pt-BR",
    // TODO: ícones 192/512 quando houver identidade visual
    icons: [],
  };
}
