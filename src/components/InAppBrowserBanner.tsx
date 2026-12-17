"use client";
import { useState } from "react";

export function InAppBrowserBanner() {
  const [copied, setCopied] = useState(false);
  return (
    <div className="demo" role="note">
      <strong>Você está dentro do Instagram/outro app.</strong> Para instalar o app, receber avisos e entrar com o Google,
      abra este link no navegador do celular (menu ⋯ → “Abrir no navegador”).
      <div style={{ marginTop: 6 }}>
        <button className="link" onClick={async () => { await navigator.clipboard?.writeText(location.href); setCopied(true); }}>
          {copied ? "Link copiado!" : "Copiar link"}
        </button>
      </div>
    </div>
  );
}
