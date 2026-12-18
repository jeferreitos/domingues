import type { Metadata, Viewport } from "next";
import { INSTAGRAM_URL, SLOGAN } from "@/config";
import "./globals.css";

export const metadata: Metadata = {
  title: "Despertar com Domingues",
  description: "Terapia, mentorias, estudo bíblico e conteúdo — tudo em um só lugar.",
  manifest: "/manifest.webmanifest",
};
export const viewport: Viewport = { themeColor: "#12022f", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        {children}
        <footer className="site-foot">
          <p>{SLOGAN}</p>
          <p><a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">Instagram</a> · <a href="/termos">Termos</a> · <a href="/privacidade">Privacidade</a></p>
        </footer>
      </body>
    </html>
  );
}
