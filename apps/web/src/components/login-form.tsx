"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { getClientApiUrl } from "@/lib/config";
import { persistAccessToken } from "@/lib/session";
import type { LoginResponse } from "@/lib/types";

const demos = [
  { id: "admin", label: "Admin", email: "admin@example.com", password: "Admin123!" },
  { id: "user", label: "User", email: "user@example.com", password: "User123!" },
] as const;

export function LoginForm({ nextPath, sessionEnded }: { nextPath: string; sessionEnded: boolean }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch(`${getClientApiUrl()}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const body = (await response.json().catch(() => null)) as
        | LoginResponse
        | { message?: string | string[] }
        | null;

      if (!response.ok || !body || !("accessToken" in body)) {
        const message = body && "message" in body ? body.message : "Sign-in failed";
        setError(Array.isArray(message) ? message.join(", ") : message || "Sign-in failed");
        return;
      }

      persistAccessToken(body.accessToken, body.expiresIn);
      router.push(nextPath);
      router.refresh();
    } catch {
      setError("The registry API is unreachable. Start it and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" data-testid="login-form">
      {sessionEnded ? (
        <p className="rounded-2xl bg-clay-soft px-4 py-3 text-sm text-clay" role="status">
          Your session ended. Sign in again to continue.
        </p>
      ) : null}
      <div className="space-y-2">
        <label htmlFor="email" className="text-sm font-semibold">
          Email
        </label>
        <input
          id="email"
          data-testid="login-email"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="w-full rounded-2xl border border-line bg-paper px-4 py-3 outline-none focus:border-teal"
        />
      </div>
      <div className="space-y-2">
        <label htmlFor="password" className="text-sm font-semibold">
          Password
        </label>
        <input
          id="password"
          data-testid="login-password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="w-full rounded-2xl border border-line bg-paper px-4 py-3 outline-none focus:border-teal"
        />
      </div>
      {error ? (
        <p className="text-sm text-clay" role="alert" data-testid="login-error">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        data-testid="login-submit"
        disabled={isSubmitting}
        className="w-full rounded-full bg-teal px-4 py-3 font-semibold text-paper hover:bg-teal-deep disabled:opacity-60"
      >
        {isSubmitting ? "Signing in…" : "Sign in"}
      </button>
      <div className="space-y-2">
        <p className="text-sm text-muted">Demo accounts</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {demos.map((demo) => (
            <button
              key={demo.id}
              type="button"
              data-testid={`demo-${demo.id}`}
              onClick={() => {
                setEmail(demo.email);
                setPassword(demo.password);
                setError(null);
              }}
              className="rounded-2xl border border-line bg-paper px-3 py-3 text-left hover:border-teal"
            >
              <span className="block text-sm font-semibold">{demo.label}</span>
              <span className="block text-xs text-muted">{demo.email}</span>
              <span className="block font-mono text-xs text-ink">{demo.password}</span>
            </button>
          ))}
        </div>
      </div>
    </form>
  );
}
