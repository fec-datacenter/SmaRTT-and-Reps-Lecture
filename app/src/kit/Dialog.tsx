import { useEffect, useRef, type ReactNode } from 'react';

export function Dialog({ title, open, onClose, children }: { title: string; open: boolean; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialog.current!;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={dialog} onClose={onClose} onClick={(e) => e.target === dialog.current && onClose()} aria-label={title}>
      {open && <div className="stack">
        <div className="row spread">
          <h2>{title}</h2>
          <button className="toggle" onClick={onClose}>Close</button>
        </div>
        {children}
      </div>}
    </dialog>
  );
}
