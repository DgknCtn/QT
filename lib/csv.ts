type Cell = string | number | boolean | null | undefined;

function cell(value: Cell): string {
  if (value == null) return "";
  // A number is safe as it is; quoting a loss would make spreadsheets read it as text.
  if (typeof value !== "string") return String(value);
  // Excel and Sheets run a cell that starts like this as a formula, and notes
  // can be pasted from anywhere. A leading apostrophe keeps it text (OWASP).
  const s = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** With a byte order mark, so Excel reads Turkish letters correctly. */
export function toCsv(headers: string[], rows: Cell[][]): string {
  return "\uFEFF" + [headers, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
}
