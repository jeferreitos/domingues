import { redefinirSenha } from "../entrar/actions";

export default async function Redefinir({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  return (
    <div className="auth-wrap"><div className="auth-card">
      <img className="logo" src="/brand/logo.png" alt="" width={104} height={104} />
      <h1>Nova senha</h1>
      {erro && <div className="demo" role="alert">{erro}</div>}
      <form action={redefinirSenha} className="form">
        <label>Nova senha<input name="senha" type="password" required minLength={8} autoComplete="new-password" /></label>
        <button className="btn" type="submit">Salvar</button>
      </form>
    </div></div>
  );
}
