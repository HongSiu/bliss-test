import { Suspense } from "react";
import { LoginForm } from "@/components/login-form";
import { safeNext } from "@/lib/paths";

export const metadata = { title: "Sign in" };

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  return (
    <main className="mx-auto grid min-h-full max-w-5xl items-stretch gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:py-16">
      <section className="flex flex-col justify-between rounded-3xl bg-teal px-6 py-8 text-paper sm:px-10">
        <div className="space-y-4">
          <p className="text-sm tracking-[0.2em] uppercase text-paper/70">Bliss Registry</p>
          <h1 className="font-serif text-5xl leading-none tracking-tight">Records, kept carefully.</h1>
          <p className="max-w-md text-paper/80">
            Sign in to browse the directory. Administrators can reveal a full HKID number. Everyone
            else sees it masked.
          </p>
        </div>
        <p className="mt-10 text-sm text-paper/70">Updates on each record refresh once a minute.</p>
      </section>
      <section className="rounded-3xl border border-line bg-card p-6 shadow-sm sm:p-8">
        <h2 className="font-serif text-3xl tracking-tight">Sign in</h2>
        <p className="mt-2 mb-6 text-sm text-muted">Use a seeded account, or type your own credentials.</p>
        <Suspense fallback={<p className="text-sm text-muted">Loading sign-in…</p>}>
          <LoginGate searchParams={searchParams} />
        </Suspense>
      </section>
    </main>
  );
}

async function LoginGate({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const nextPath = safeNext(typeof params.next === "string" ? params.next : undefined);
  return <LoginForm nextPath={nextPath} sessionEnded={params.error === "session"} />;
}
