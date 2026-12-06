"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { clearAccessToken } from "@/lib/session";
import { useSession } from "./session-provider";

export function SiteHeader() {
  const user = useSession();
  const router = useRouter();

  function signOut() {
    clearAccessToken();
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="border-b border-line bg-teal text-paper">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <div>
          <Link href="/user" className="font-serif text-2xl tracking-tight">
            Bliss Registry
          </Link>
          <p className="text-sm text-paper/75">Staff directory</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-sm font-semibold">{user.name}</p>
            <p className="text-xs tracking-wide text-paper/75 uppercase">{user.role}</p>
          </div>
          <button
            type="button"
            data-testid="sign-out"
            onClick={signOut}
            className="rounded-full border border-paper/30 px-4 py-2 text-sm font-semibold hover:bg-paper/10"
          >
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
