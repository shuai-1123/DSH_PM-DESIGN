import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import './StyleCreationDialog.css';

export function StyleCreationDialog({ children, onClose, busy }: { children: ReactNode; onClose: () => void; busy: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return createPortal(<dialog ref={ref} className="style-create-dialog" aria-labelledby="style-create-title"
    onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
    {children}
  </dialog>, document.body);
}
