import { recuperarSenha } from "../entrar/actions";

export default async function Recuperar({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const { ok } = await searchParams;
  return (
    <div className="auth-wrap"><div className="auth-card">
      <img className="logo" src="/brand/logo.png" alt="" width={104} height={104} />
      <h1>Recuperar senha</h1>
      {ok && <div className="demo" role="status">{ok}</div>}
      <form action={recuperarSenha} className="form">
        <label>E-mail<input name="email" type="email" required autoComplete="email" /></label>
        <button className="btn" type="submit">Enviar link</button>
      </form>
      <p className="foot"><a href="/entrar">Voltar</a></p>
    </div></div>
  );
}
