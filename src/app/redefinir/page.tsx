import { redefinirSenha } from "../entrar/actions";

export default async function Redefinir({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  return (
    <main>
      <h1>Nova senha</h1>
      {erro && <div className="demo" role="alert">{erro}</div>}
      <form action={redefinirSenha} className="form">
        <label>Nova senha<input name="senha" type="password" required minLength={8} autoComplete="new-password" /></label>
        <button className="btn" type="submit">Salvar</button>
      </form>
    </main>
  );
}
