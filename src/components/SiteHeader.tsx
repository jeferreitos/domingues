export function SiteHeader({ children, band = false }: { children?: React.ReactNode; band?: boolean }) {
  return (
    <header className="site-head">
      <div className="in">
        <a className="brand" href="/">
          <img src="/brand/logo.png" alt="" width={42} height={42} />
          <span><b>Despertar com Domingues</b><small>Terapia · Mentorias · Estudo</small></span>
        </a>
        <div className="head-actions">{children}</div>
      </div>
      {band && <div className="band" />}
    </header>
  );
}
