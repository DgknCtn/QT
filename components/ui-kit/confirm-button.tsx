"use client";

import { useState, useTransition } from "react";
import { Button } from "./button";
import { Modal } from "./modal";

/** A button for something that cannot be undone: it asks first, in the app's own dialog. */
export function ConfirmButton({ question, detail, confirmLabel = "Sil", onConfirm, children, disabled, ...props }: Omit<React.ComponentProps<"button">, "onClick"> & {
  question: string;
  detail?: string;
  confirmLabel?: string;
  onConfirm: () => Promise<void>;
}) {
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  function confirm() {
    setFailed(false);
    startTransition(async () => {
      try {
        await onConfirm();
        setAsking(false);
      } catch (e) {
        // A redirect after deleting also arrives as an error; Next handles that one.
        if (e instanceof Error && "digest" in e && String(e.digest).startsWith("NEXT_")) throw e;
        setFailed(true);
      }
    });
  }

  return (
    <>
      <button type="button" {...props} disabled={disabled || pending} onClick={() => setAsking(true)}>{children}</button>
      {asking && (
        <Modal title={question} description={detail} onClose={() => { if (!pending) setAsking(false); }} className="max-w-sm">
          {failed && <p role="alert" className="text-xs text-danger">Olmadı. Tekrar dene.</p>}
          <div className="flex justify-end gap-2">
            <Button onClick={() => setAsking(false)} disabled={pending}>Vazgeç</Button>
            <Button variant="danger" onClick={confirm} disabled={pending}>{pending ? "Bekle…" : confirmLabel}</Button>
          </div>
        </Modal>
      )}
    </>
  );
}
