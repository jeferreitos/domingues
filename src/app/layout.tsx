import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Clube Domingues",
  description: "Terapia, mentorias, estudo bíblico e conteúdo — tudo em um só lugar.",
  manifest: "/manifest.webmanifest",
};
export const viewport: Viewport = { themeColor: "#12022f", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
