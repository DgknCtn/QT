import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({
  getUser: vi.fn(),
  exchangeCodeForSession: vi.fn(),
  verifyOtp: vi.fn(),
  signInWithPassword: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  updateUser: vi.fn(),
  signOut: vi.fn(),
}));
const userUpdate = vi.hoisted(() => vi.fn());

vi.mock("@supabase/ssr", () => ({ createServerClient: () => ({ auth }) }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth }) }));
vi.mock("@/lib/prisma", () => ({
  prisma: { user: { findUnique: async () => ({ id: "admin", role: "ADMIN" }), update: userUpdate } },
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ origin: "https://app.test" }) }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => { throw new Error(`REDIRECT:${to}`); },
  notFound: () => { throw new Error("NOT_FOUND"); },
}));

import { proxy } from "@/proxy";
import { GET } from "@/app/auth/callback/route";
import { login } from "@/app/(auth)/login/actions";
import { requestPasswordReset } from "@/app/(auth)/forgot-password/actions";
import { updatePassword } from "@/app/(auth)/reset-password/actions";
import { setUserRole } from "@/app/(app)/mentorship/actions";

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [k, v] of Object.entries(fields)) data.set(k, v);
  return data;
};

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "info").mockImplementation(() => {});
  userUpdate.mockReset();
  for (const fn of Object.values(auth)) fn.mockReset().mockResolvedValue({ data: {}, error: null });
  auth.getUser.mockResolvedValue({ data: { user: { id: "admin" } } });
});

describe("proxy", () => {
  const visit = async (path: string, signedIn: boolean) => {
    auth.getUser.mockResolvedValue({ data: { user: signedIn ? { id: "u" } : null } });
    const res = await proxy(new NextRequest(`https://app.test${path}`));
    return res.headers.get("location")?.replace("https://app.test", "") ?? "pass";
  };

  it.each([
    // path, signed out, signed in
    ["/", "/login", "/dashboard"],
    ["/login", "pass", "/dashboard"],
    ["/signup", "pass", "/dashboard"],
    ["/forgot-password", "pass", "/dashboard"],
    ["/auth/callback", "pass", "pass"],
    ["/reset-password", "/login", "pass"],
    ["/offline", "pass", "pass"],
    ["/dashboard", "/login", "pass"],
    // Only exact paths are public, not everything that starts like one.
    ["/login-history", "/login", "pass"],
    ["/authors", "/login", "pass"],
  ])("%s: signed out -> %s, signed in -> %s", async (path, signedOut, signedIn) => {
    expect(await visit(path, false)).toBe(signedOut);
    expect(await visit(path, true)).toBe(signedIn);
  });
});

describe("auth callback", () => {
  const open = async (query: string) =>
    (await GET(new Request(`https://app.test/auth/callback${query}`))).headers.get("location");

  it("sends a confirmed sign-in to the dashboard", async () => {
    expect(await open("?code=c")).toBe("https://app.test/dashboard");
  });

  it("sends recovery and invite links to the new password form", async () => {
    expect(await open("?code=c&next=/reset-password")).toBe("https://app.test/reset-password");
    expect(await open("?token_hash=h&type=recovery")).toBe("https://app.test/reset-password");
    expect(await open("?token_hash=h&type=invite")).toBe("https://app.test/reset-password");
  });

  it("does not follow an arbitrary next target", async () => {
    expect(await open("?code=c&next=https://evil.example")).toBe("https://app.test/dashboard");
    expect(await open("?code=c&next=//evil.example")).toBe("https://app.test/dashboard");
  });

  it("reports a failed or empty link instead of swallowing it", async () => {
    auth.exchangeCodeForSession.mockResolvedValue({ error: { code: "bad", status: 400 } });
    auth.verifyOtp.mockResolvedValue({ error: { code: "otp_expired", status: 403 } });
    expect(await open("?code=c")).toBe("https://app.test/login?error=link");
    expect(await open("?token_hash=h&type=recovery")).toBe("https://app.test/login?error=link");
    expect(await open("")).toBe("https://app.test/login?error=link");
  });
});

describe("login", () => {
  const attempt = (error: object) => {
    auth.signInWithPassword.mockResolvedValue({ error });
    return login({ error: "" }, form({ email: "a@b.c", password: "x" }));
  };

  it("never shows the provider's own message", async () => {
    const wrong = await attempt({ code: "invalid_credentials", status: 400, message: "Invalid login credentials" });
    expect(wrong.error).toBe("E-posta veya şifre hatalı.");
    const down = await attempt({ code: "unexpected", status: 500, message: "db host 10.0.0.1 down" });
    expect(down.error).toBe("Giriş yapılamadı. Biraz sonra tekrar dene.");
    const limited = await attempt({ code: "over_request_rate_limit", status: 429, message: "x" });
    expect(limited.error).toContain("Çok fazla deneme");
  });
});

describe("password reset", () => {
  const initial = { error: "", sent: false };

  it("answers the same whether or not the address has an account", async () => {
    const known = await requestPasswordReset(initial, form({ email: "a@b.c" }));
    auth.resetPasswordForEmail.mockResolvedValue({ error: { code: "user_not_found", status: 404 } });
    const unknown = await requestPasswordReset(initial, form({ email: "z@b.c" }));
    expect(known).toEqual({ error: "", sent: true });
    expect(unknown).toEqual(known);
    expect(auth.resetPasswordForEmail).toHaveBeenCalledWith("a@b.c", {
      redirectTo: "https://app.test/auth/callback?next=/reset-password",
    });
  });

  it("enforces length and confirmation on the server", async () => {
    const short = await updatePassword({ error: "" }, form({ password: "1234567", confirm: "1234567" }));
    const mismatch = await updatePassword({ error: "" }, form({ password: "12345678", confirm: "12345679" }));
    expect(short.error).toContain("8");
    expect(mismatch.error).toContain("eşleşmiyor");
    expect(auth.updateUser).not.toHaveBeenCalled();
  });

  it("saves the password, ends other sessions and opens the dashboard", async () => {
    const run = updatePassword({ error: "" }, form({ password: "12345678", confirm: "12345678" }));
    await expect(run).rejects.toThrow("REDIRECT:/dashboard");
    expect(auth.updateUser).toHaveBeenCalledWith({ password: "12345678" });
    expect(auth.signOut).toHaveBeenCalledWith({ scope: "others" });
  });
});

describe("setUserRole", () => {
  it("can grant and take back the admin role", async () => {
    await setUserRole("u2", "ADMIN");
    await setUserRole("u2", "STUDENT");
    expect(userUpdate.mock.calls.map(([q]) => q.data.role)).toEqual(["ADMIN", "STUDENT"]);
  });

  it("does not let an admin change their own role, so one always remains", async () => {
    await expect(setUserRole("admin", "STUDENT")).rejects.toThrow("Kendi rolünü");
    expect(userUpdate).not.toHaveBeenCalled();
  });

  it("refuses a role that does not exist", async () => {
    await expect(setUserRole("u2", "OWNER" as "ADMIN")).rejects.toThrow("Geçersiz rol");
  });
});
