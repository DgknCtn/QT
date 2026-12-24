"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MoreHorizontal } from "lucide-react";
import { MOBILE_NAV } from "@/lib/nav";

const ITEM = "flex-1 min-h-14 flex flex-col items-center justify-center gap-1 text-[11px] font-medium";

export function MobileNav({ onMore }: { onMore: () => void }) {
  const pathname = usePathname();
  const within = (base: string) => pathname === base || pathname.startsWith(base + "/");

  return (
    <nav aria-label="Alt menü" className="md:hidden flex shrink-0 border-t border-app bg-elevated safe-area-b">
      {MOBILE_NAV.map(({ href, label, icon: Icon, also }) => {
        const active = within(href) || (also !== undefined && within(also));
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={ITEM}
            style={{ color: active ? "var(--color-accent)" : "var(--color-text-secondary)" }}
          >
            <Icon size={20} aria-hidden="true" />
            {label}
          </Link>
        );
      })}
      <button type="button" onClick={onMore} className={ITEM} style={{ color: "var(--color-text-secondary)" }}>
        <MoreHorizontal size={20} aria-hidden="true" />
        Diğer
      </button>
    </nav>
  );
}
