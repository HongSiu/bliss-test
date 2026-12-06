import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { SessionProvider } from "@/components/session-provider";
import { SiteHeader } from "@/components/site-header";
import { getServerApiUrl } from "@/lib/config";
import type { SessionUser } from "@/lib/types";

function isSessionUser(value: unknown): value is SessionUser {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "number" &&
    typeof record.name === "string" &&
    typeof record.email === "string" &&
    (record.role === "ADMIN" || record.role === "USER")
  );
}

export default function UserLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className="px-4 py-16 text-center text-muted">Checking your session…</p>}>
      <AuthenticatedShell>{children}</AuthenticatedShell>
    </Suspense>
  );
}

async function AuthenticatedShell({ children }: { children: React.ReactNode }) {
  await connection();
  const token = (await cookies()).get("access_token")?.value;
  if (!token) redirect("/login");

  let response: Response;
  try {
    response = await fetch(`${getServerApiUrl()}/auth/me`, {
      headers: { Authorization: `Bearer ${decodeURIComponent(token)}` },
      cache: "no-store",
    });
  } catch {
    return <RegistryUnavailable />;
  }

  if (response.status === 401 || response.status === 403) redirect("/api/session/end");
  if (!response.ok) return <RegistryUnavailable />;

  const body: unknown = await response.json().catch(() => null);
  if (!isSessionUser(body)) redirect("/api/session/end");

  return (
    <SessionProvider user={body}>
      <div className="min-h-full">
        <SiteHeader />
        <main className="mx-auto w-full min-w-0 max-w-5xl px-4 py-8 sm:px-6">{children}</main>
      </div>
    </SessionProvider>
  );
}

function RegistryUnavailable() {
  return (
    <main className="mx-auto max-w-lg px-4 py-20 text-center">
      <h1 className="font-serif text-4xl">Registry unavailable</h1>
      <p className="mt-3 text-muted">The user API did not respond. Try again in a moment.</p>
    </main>
  );
}
