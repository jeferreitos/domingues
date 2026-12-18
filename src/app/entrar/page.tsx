import { headers } from "next/headers";
import { InAppBrowserBanner } from "@/components/InAppBrowserBanner";
import { isInAppBrowser } from "@/lib/inAppBrowser";
import { criarConta, entrar, entrarComGoogle } from "./actions";

export const metadata = { title: "Entrar — Despertar com Domingues" };

export default async function Entrar({ searchParams }: { searchParams: Promise<{ aba?: string; erro?: string; ok?: string }> }) {
  const { aba, erro, ok } = await searchParams;
  const embutido = isInAppBrowser((await headers()).get("user-agent"));
  const criar = aba === "criar";
  // O botão só aparece depois que o Google for ligado no Supabase (GOOGLE_LOGIN_ENABLED=true).
  const googleLigado = process.env.GOOGLE_LOGIN_ENABLED === "true";
  return (
    <div className="auth-wrap"><div className="auth-card">
      <img className="logo" src="/brand/logo.png" alt="Despertar com Domingues" width={104} height={104} />
      <h1>Despertar com Domingues</h1>
      <p className="sub">{criar ? "Crie sua conta para ver tudo o que o Despertar com Domingues oferece." : "Entre para continuar."}</p>
      {embutido && <InAppBrowserBanner />}
      {erro && <div className="demo" role="alert">{erro}</div>}
      {ok && <div className="demo" role="status">{ok}</div>}

      <form action={criar ? criarConta : entrar} className="form">
        {criar && <label>Nome<input name="nome" required autoComplete="name" /></label>}
        <label>E-mail<input name="email" type="email" required autoComplete="email" /></label>
        <label>Senha<input name="senha" type="password" required minLength={criar ? 8 : undefined} autoComplete={criar ? "new-password" : "current-password"} /></label>
        {criar && (
          <label className="check"><input type="checkbox" name="aceite" required /> Li e aceito os <a href="/termos" target="_blank">termos de uso</a> e a <a href="/privacidade" target="_blank">política de privacidade</a>.</label>
        )}
        <button className="btn" type="submit">{criar ? "Criar conta" : "Entrar"}</button>
      </form>

      {!criar && <p><a href="/recuperar">Esqueci minha senha</a></p>}

      {googleLigado && (
        <form action={entrarComGoogle}>
          <button className="btn ghost" type="submit" disabled={embutido} title={embutido ? "Abra no navegador para usar o Google" : undefined}>
            Continuar com Google
          </button>
        </form>
      )}

      <p className="foot"><a href="/termos">Termos</a> · <a href="/privacidade">Privacidade</a></p>
      <p className="foot">{criar ? <>Já tem conta? <a href="/entrar">Entrar</a></> : <>Primeira vez? <a href="/entrar?aba=criar">Criar conta</a></>}</p>
    </div></div>
  );
}
