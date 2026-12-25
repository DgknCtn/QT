import { cn } from "@/lib/utils";

/** The width and rhythm every page shares. */
export function Page({ width = "normal", className, children }: { width?: "narrow" | "normal" | "wide"; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("mx-auto w-full space-y-5", { narrow: "max-w-2xl", normal: "max-w-4xl", wide: "max-w-5xl" }[width], className)}>
      {children}
    </div>
  );
}

/** The one main heading of a page. Its actions go in `children`: at most one of them primary. */
export function PageHeader({ title, sub, children }: { title: React.ReactNode; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-xl font-bold text-primary">{title}</h1>
        {sub && <div className="text-sm mt-0.5 text-muted">{sub}</div>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}
