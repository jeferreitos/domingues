"use client";

import { useState } from "react";

export interface UiNotification {
  id: string; title: string; body: string; when: string; read: boolean;
}

/**
 * Sino com contador + painel + popup para o aviso mais recente não lido.
 * Em produção `initial` vem de listForUser e as ações chamam a API (markRead/markAllRead).
 */
export function Notifications({ initial }: { initial: UiNotification[] }) {
  const [items, setItems] = useState(initial);
  const [open, setOpen] = useState(false);
  const [toastDismissed, setToastDismissed] = useState(false);
  const unread = items.filter((i) => !i.read);
  const toast = !toastDismissed && !open ? unread[0] : undefined;

  const read = (id: string) => setItems((xs) => xs.map((x) => (x.id === id ? { ...x, read: true } : x)));
  const readAll = () => setItems((xs) => xs.map((x) => ({ ...x, read: true })));

  return (
    <>
      <div className="bell-wrap">
        <button className="bell" aria-label={`Avisos, ${unread.length} não lidos`} onClick={() => setOpen((o) => !o)}>
          🔔{unread.length > 0 && <span className="dot">{unread.length}</span>}
        </button>
        {open && (
          <div className="panel" role="dialog" aria-label="Avisos">
            <div className="panel-head">
              <strong>Avisos</strong>
              {unread.length > 0 && <button className="link" onClick={readAll}>Marcar todos como lidos</button>}
            </div>
            {items.length === 0 && <p className="empty">Nenhum aviso por enquanto.</p>}
            {items.map((n) => (
              <button key={n.id} className={`item${n.read ? "" : " unread"}`} onClick={() => read(n.id)}>
                <span className="t">{n.title}</span>
                <span className="b">{n.body}</span>
                <span className="w">{n.when}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {toast && (
        <div className="toast" role="status">
          <div>
            <strong>{toast.title}</strong>
            <div>{toast.body}</div>
          </div>
          <button className="link" onClick={() => { read(toast.id); setToastDismissed(true); }}>Ok</button>
        </div>
      )}
    </>
  );
}
