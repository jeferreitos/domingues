import { recuperarSenha } from "../entrar/actions";

export default async function Recuperar({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const { ok } = await searchParams;
  return (
    <main>
      <h1>Recuperar senha</h1>
      {ok && <div className="demo" role="status">{ok}</div>}
      <form action={recuperarSenha} className="form">
        <label>E-mail<input name="email" type="email" required autoComplete="email" /></label>
        <button className="btn" type="submit">Enviar link</button>
      </form>
      <p><a href="/entrar">Voltar</a></p>
    </main>
  );
}
