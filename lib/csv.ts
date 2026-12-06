// Excel runs cells that start with = + - @ as formulas, so a guest typing "=HYPERLINK(...)" as their name would
// attack whoever opens the export. Prefix those cells with an apostrophe (OWASP's CSV-injection advice).
const cell = (v: unknown): string => {
  let s = v == null ? "" : String(v);
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** RFC 4180 CSV with a BOM so Excel reads UTF-8 names correctly. */
export const toCsv = (rows: unknown[][]) => "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
