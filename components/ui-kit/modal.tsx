"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/** A dialog that closes on Escape or outside, keeps focus, and names itself. Mount it to open it. */
export function Modal({ title, description, onClose, children, className }: {
  title: React.ReactNode;
  description?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60" />
        <Dialog.Content
          {...(description ? {} : { "aria-describedby": undefined })}
          className={cn("card fixed left-1/2 top-1/2 z-50 w-[calc(100vw-2rem)] max-w-md max-h-[85dvh] -translate-x-1/2 -translate-y-1/2 overflow-y-auto p-5 space-y-4", className)}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <Dialog.Title className="text-sm font-semibold text-primary">{title}</Dialog.Title>
              {description && <Dialog.Description asChild><div className="text-xs mt-0.5 text-secondary">{description}</div></Dialog.Description>}
            </div>
            <Dialog.Close aria-label="Kapat" className="-m-2 p-2 max-md:p-3 rounded-lg text-muted hover-surface"><X size={16} aria-hidden="true" /></Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
