/** Marks a net P&L that leaves out a cost we know is missing. */
export function ApproxMark({ count }: { count?: number }) {
  const what = count ? `${count} pozisyonda maliyet verisi eksik` : "Maliyet verisi eksik";
  return (
    <span
      className="ml-1 cursor-help"
      style={{ color: "var(--color-warning)" }}
      title={`Yaklaşık: ${what} (funding ya da başka para birimiyle ödenen komisyon).`}
    >
      ~
    </span>
  );
}
