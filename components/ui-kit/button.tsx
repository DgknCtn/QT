import { cn } from "@/lib/utils";

const VARIANTS = {
  primary: { background: "var(--color-accent-strong)", color: "#fff" },
  secondary: { background: "var(--color-bg-surface)", color: "var(--color-text-secondary)", border: "1px solid var(--color-bg-border)" },
  danger: { background: "#b91c1c", color: "#fff" },
} as const;

export function Button({ variant = "secondary", className, style, type = "button", ...props }: React.ComponentProps<"button"> & { variant?: keyof typeof VARIANTS }) {
  return (
    <button
      type={type}
      className={cn("inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-50", className)}
      style={{ ...VARIANTS[variant], ...style }}
      {...props}
    />
  );
}
