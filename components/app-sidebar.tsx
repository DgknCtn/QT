"use client";

import { useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { useMediaQuery, useStoredValue, writeStoredValue } from "@/lib/use-stored-value";
import { Settings, LogOut, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getNavGroups } from "@/lib/nav";
import { clearAllPrepDrafts } from "@/lib/use-prep-draft";
import { clearAppCaches } from "@/lib/offline-cache";

/** The labelled menu, as a column on wide screens and as a drawer on phones. */
export function AppSidebar({ isAdmin, mobileOpen, onMobileOpenChange }: {
  isAdmin: boolean;
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
}) {
  const isNarrow = useMediaQuery("(max-width: 767px)");
  const opener = useRef<HTMLElement | null>(null);
  // The collapse preference is for the desktop column only.
  const collapsed = useStoredValue("sidebar-collapsed", "false") === "true";
  const width = collapsed ? 56 : 224;
  const surface = { background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" };

  return (
    <>
      <aside className="hidden md:flex flex-col shrink-0 h-full border-r overflow-hidden transition-all duration-200" style={{ ...surface, width, minWidth: width }}>
        <SidebarContent
          isAdmin={isAdmin}
          collapsed={collapsed}
          onToggle={() => writeStoredValue("sidebar-collapsed", String(!collapsed))}
        />
      </aside>
      {/* Radix closes it on Escape and keeps focus inside while it is open. */}
      <Dialog.Root open={mobileOpen && isNarrow} onOpenChange={onMobileOpenChange}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50" />
          <Dialog.Content
            aria-describedby={undefined}
            // Two buttons open it, so there is no single trigger to return to.
            onOpenAutoFocus={() => { opener.current = document.activeElement as HTMLElement | null; }}
            onCloseAutoFocus={(e) => { e.preventDefault(); opener.current?.focus(); }}
            className="fixed inset-y-0 left-0 z-50 flex flex-col w-72 max-w-[85vw] border-r safe-area-y"
            style={surface}
          >
            <Dialog.Title className="sr-only">Menü</Dialog.Title>
            <SidebarContent isAdmin={isAdmin} collapsed={false} onNavigate={() => onMobileOpenChange(false)} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

function SidebarContent({ isAdmin, collapsed, onNavigate, onToggle }: {
  isAdmin: boolean;
  collapsed: boolean;
  onNavigate?: () => void;
  /** Desktop only: collapse to icons. */
  onToggle?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    // Oturum kapaninca kullaniciya ait yerel iz de kalmamali: localStorage ve
    // service worker cache'i oturumdan bagimsiz yasar. Ortak bir cihazda bir
    // sonraki kisi bunlari gorebiliyordu.
    clearAllPrepDrafts();
    await clearAppCaches();
    router.push("/login");
  }

  return (
    <>
      {/* Brand */}
      <div
        className="flex items-center border-b shrink-0"
        style={{
          borderColor: "var(--color-bg-border)",
          height: 56,
          padding: collapsed ? "0 12px" : "0 16px",
          justifyContent: collapsed ? "center" : "flex-start",
          gap: collapsed ? 0 : 10,
        }}
      >
        <Image
          src="/icon-192.png"
          alt="QT"
          width={28}
          height={28}
          className="rounded-md shrink-0"
        />
        {!collapsed && (
          <span className="text-sm font-semibold truncate" style={{ color: "var(--color-text-primary)" }}>
            QT Workspace
          </span>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto" style={{ padding: "8px 8px" }}>
        {getNavGroups({ isAdmin }).map(({ label: groupLabel, items }, groupIdx) => (
          <div key={groupLabel}>
            {collapsed ? (
              groupIdx > 0 && (
                <div className="my-2 mx-1 border-t" style={{ borderColor: "var(--color-bg-border)" }} />
              )
            ) : (
              <p
                className="px-3 mb-1"
                style={{
                  marginTop: groupIdx > 0 ? 12 : 4,
                  fontSize: "0.65rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  color: "var(--color-text-muted)",
                  fontWeight: 500,
                }}
              >
                {groupLabel}
              </p>
            )}
            {items.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={onNavigate}
                  title={collapsed ? label : undefined}
                  aria-label={collapsed ? label : undefined}
                  aria-current={active ? "page" : undefined}
                  className="flex items-center rounded-lg text-sm font-medium transition-colors"
                  style={{
                    gap: collapsed ? 0 : 12,
                    minHeight: onToggle ? undefined : 44,
            padding: collapsed ? "8px 0" : "8px 12px",
                    justifyContent: collapsed ? "center" : "flex-start",
                    color: active ? "var(--color-text-primary)" : "var(--color-text-secondary)",
                    background: active ? "var(--color-bg-hover)" : "transparent",
                    marginBottom: 2,
                  }}
                  onMouseEnter={(e) => {
                    if (!active) e.currentTarget.style.background = "var(--color-bg-surface)";
                  }}
                  onMouseLeave={(e) => {
                    if (!active) e.currentTarget.style.background = active ? "var(--color-bg-hover)" : "transparent";
                  }}
                >
                  <Icon
                    size={16}
                    style={{ color: active ? "var(--color-accent)" : "var(--color-text-muted)", flexShrink: 0 }}
                  />
                  {!collapsed && label}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="shrink-0 border-t" style={{ borderColor: "var(--color-bg-border)", padding: "8px" }}>
        {onToggle && (
        <button
          onClick={onToggle}
          title={collapsed ? "Genişlet" : "Daralt"}
          className="w-full flex items-center rounded-lg transition-colors mb-1"
          style={{
            gap: collapsed ? 0 : 12,
            padding: collapsed ? "8px 0" : "8px 12px",
            justifyContent: collapsed ? "center" : "flex-start",
            color: "var(--color-text-muted)",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "var(--color-bg-surface)";
            e.currentTarget.style.color = "var(--color-text-primary)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "transparent";
            e.currentTarget.style.color = "var(--color-text-muted)";
          }}
        >
          {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          {!collapsed && <span className="text-sm">Daralt</span>}
        </button>
        )}

        {/* Settings */}
        <Link
          href="/settings"
          onClick={onNavigate}
          title={collapsed ? "Ayarlar" : undefined}
          className="w-full flex items-center rounded-lg text-sm transition-colors mb-1"
          style={{
            gap: collapsed ? 0 : 12,
            minHeight: onToggle ? undefined : 44,
            padding: collapsed ? "8px 0" : "8px 12px",
            justifyContent: collapsed ? "center" : "flex-start",
            color: pathname === "/settings" ? "var(--color-text-primary)" : "var(--color-text-muted)",
            background: pathname === "/settings" ? "var(--color-bg-hover)" : "transparent",
          }}
          onMouseEnter={(e) => {
            if (pathname !== "/settings") e.currentTarget.style.background = "var(--color-bg-surface)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = pathname === "/settings" ? "var(--color-bg-hover)" : "transparent";
          }}
        >
          <Settings size={16} style={{ color: pathname === "/settings" ? "var(--color-accent)" : "var(--color-text-muted)", flexShrink: 0 }} />
          {!collapsed && "Ayarlar"}
        </Link>

        {/* Logout */}
        <button
          onClick={handleLogout}
          title={collapsed ? "Çıkış yap" : undefined}
          className="w-full flex items-center rounded-lg text-sm transition-colors"
          style={{
            gap: collapsed ? 0 : 12,
            minHeight: onToggle ? undefined : 44,
            padding: collapsed ? "8px 0" : "8px 12px",
            justifyContent: collapsed ? "center" : "flex-start",
            color: "var(--color-text-muted)",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = "var(--color-danger)";
            e.currentTarget.style.background = "rgba(239,68,68,0.08)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = "var(--color-text-muted)";
            e.currentTarget.style.background = "transparent";
          }}
        >
          <LogOut size={16} style={{ flexShrink: 0 }} />
          {!collapsed && "Çıkış yap"}
        </button>
      </div>
    </>
  );
}
