export function SiteHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="site-head">
      <div className="in">
        <a className="brand" href="/">
          <img src="/brand/logo.png" alt="" width={42} height={42} />
          <span><b>Clube Domingues</b><small>Terapia · Mentorias · Estudo</small></span>
        </a>
        <div className="head-actions">{children}</div>
      </div>
      <div className="band" />
    </header>
  );
}
