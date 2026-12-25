"use client";

import { useState } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui-kit/button";
import { Modal } from "@/components/ui-kit/modal";
import { BROKER_SOURCES } from "@/lib/broker/sources";
import { ImportUploader } from "./import-uploader";

/** Each exchange exports a different file, so the full list asks which one first. */
export function ImportMenu() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}><Upload size={14} aria-hidden="true" /> CSV yükle</Button>
      {open && (
        <Modal title="Hangi borsa?" onClose={() => setOpen(false)}>
          <ul className="space-y-4">
            {Object.values(BROKER_SOURCES).map((s) => (
              <li key={s.source} className="space-y-1.5">
                <ImportUploader source={s.source} />
                <p className="text-xs text-muted">{s.exportHint}</p>
              </li>
            ))}
          </ul>
        </Modal>
      )}
    </>
  );
}
