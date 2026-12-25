import {
  LayoutDashboard,
  ClipboardList,
  Calendar,
  BookOpen,
  BarChart3,
  TrendingUp,
  GraduationCap,
  Wallet,
  Calculator,
  Layers,
  ListChecks,
  Radar,
  Target,
  NotebookPen,
  Brain,
  FileText,
  CalendarCheck,
  type LucideIcon,
} from "lucide-react";

/**
 * Single source of truth for application navigation.
 *
 * The sidebar and the top bar used to keep two independent pathname-keyed lists,
 * which had already drifted apart -- seven routes had a title but no sidebar
 * entry. Both now derive from this array.
 */

export const NAV_GROUP_ORDER = ["Bugün", "İşlemler", "Analiz", "Araçlar", "Diğer"] as const;
export type NavGroup = (typeof NAV_GROUP_ORDER)[number];

export type NavItem = {
  href: string;
  /** Sidebar label and top-bar page title. */
  label: string;
  icon: LucideIcon;
  /** Omit to keep the route out of the sidebar; it still resolves a page title. */
  group?: NavGroup;
  /** Set when the section renders its own heading, to avoid a duplicate title. */
  hideTopBarTitle?: boolean;
  /** Only listed for admins. The pages still enforce access themselves. */
  adminOnly?: boolean;
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard",  label: "Dashboard", icon: LayoutDashboard, group: "Bugün" },
  { href: "/daily-prep", label: "Hazırlık",  icon: ClipboardList,   group: "Bugün" },
  { href: "/calendar",   label: "Takvim",    icon: Calendar,        group: "Bugün" },

  // One list for every exchange. /trade-log/[id] is the detail page of all of them.
  { href: "/trade-log",  label: "İşlemler",  icon: ListChecks,      group: "İşlemler" },
  { href: "/journal",    label: "Journal",   icon: BookOpen,        group: "İşlemler" },

  { href: "/analytics",     label: "Analytics", icon: BarChart3,     group: "Analiz" },
  { href: "/weekly-review", label: "Haftalık",  icon: CalendarCheck, group: "Analiz" },
  { href: "/accounts",      label: "Hesaplar",  icon: Wallet,        group: "Analiz" },

  { href: "/risk-calculator", label: "Risk",   icon: Calculator, group: "Araçlar" },
  { href: "/katmanlar",       label: "Eğitim", icon: Layers,     group: "Araçlar" },

  // The Market Research sub-app renders its own <h1> and tab bar.
  { href: "/market-research", label: "Market Research", icon: Radar, group: "Diğer", hideTopBarTitle: true, adminOnly: true },

  // DELIBERATELY HIDDEN from the sidebar (owner's decision) -- reachable by
  // direct URL only. They are listed here purely so the top bar can title them.
  // Do not add a `group` to these without asking first.
  { href: "/levels",        label: "Levels",         icon: TrendingUp },
  { href: "/setups",        label: "Setups",         icon: Target },
  { href: "/playbook",      label: "Playbook",       icon: NotebookPen },
  { href: "/knowledge",     label: "Knowledge Base", icon: Brain },
  { href: "/goals",         label: "Goals",          icon: Target },
  { href: "/mentorship",    label: "Mentorship",     icon: GraduationCap },
  { href: "/notion",        label: "Notion",         icon: FileText },
  { href: "/settings",      label: "Ayarlar",        icon: FileText, hideTopBarTitle: true },
];

/** The four places a phone needs within reach of a thumb; the menu holds the rest. */
export const MOBILE_NAV: { href: string; label: string; icon: LucideIcon; /** Also current here. */ also?: string }[] = [
  { href: "/dashboard", label: "Bugün", icon: LayoutDashboard },
  { href: "/daily-prep", label: "Hazırlık", icon: ClipboardList },
  { href: "/journal/review", label: "İncele", icon: ListChecks, also: "/journal" },
  { href: "/analytics", label: "Analiz", icon: BarChart3 },
];

/** Longest-prefix match, so `/journal/123/edit` still resolves to "Journal". */
export function findNavItem(pathname: string): NavItem | undefined {
  return NAV_ITEMS.filter((i) => pathname === i.href || pathname.startsWith(i.href + "/")).sort(
    (a, b) => b.href.length - a.href.length
  )[0];
}

/** Grouped items for the sidebar, in declared group order. */
export function getNavGroups({ isAdmin = false }: { isAdmin?: boolean } = {}): { label: NavGroup; items: NavItem[] }[] {
  return NAV_GROUP_ORDER.map((label) => ({
    label,
    items: NAV_ITEMS.filter((i) => i.group === label && (isAdmin || !i.adminOnly)),
  })).filter((g) => g.items.length > 0);
}
