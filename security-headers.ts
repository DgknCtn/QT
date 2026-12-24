/**
 * Response headers for every route, used by next.config.ts.
 *
 * The full policy is report-only for now: violations show up in the browser
 * console without breaking a widget. `frame-ancestors` is enforced separately
 * because browsers ignore it in a report-only policy.
 */
export function securityHeaders({ supabaseUrl, isDev }: { supabaseUrl?: string; isDev: boolean }) {
  const supabase = supabaseUrl ? new URL(supabaseUrl).origin : "";
  const policy: Record<string, string> = {
    "default-src": "'self'",
    // 'unsafe-inline': the theme script in app/layout.tsx and Next's own inline
    // scripts. Dropping it needs nonces, which make every page dynamic.
    "script-src": `'self' 'unsafe-inline' https://s3.tradingview.com${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src": "'self' 'unsafe-inline'",
    "img-src": `'self' data: blob: ${supabase}`,
    "font-src": "'self'",
    "connect-src": `'self' ${supabase}${isDev ? " ws:" : ""}`,
    // Chart and calendar widgets, then lesson videos.
    "frame-src":
      "https://*.tradingview.com https://*.tradingview-widget.com https://www.youtube.com https://player.vimeo.com",
    "worker-src": "'self'",
    "object-src": "'none'",
    "base-uri": "'self'",
    "form-action": "'self'",
  };

  return [
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
    { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
    {
      key: "Content-Security-Policy-Report-Only",
      value: Object.entries(policy).map(([name, value]) => `${name} ${value.trim()}`).join("; "),
    },
  ];
}
