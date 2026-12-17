export function Flash({ ok, erro }: { ok?: string; erro?: string }) {
  if (!ok && !erro) return null;
  return <div className={`flash ${erro ? "err" : "ok"}`} role={erro ? "alert" : "status"}>{erro ?? ok}</div>;
}
