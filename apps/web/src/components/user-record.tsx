"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ApiError, apiFetch } from "@/lib/api";
import type { PublicUser, SessionUser } from "@/lib/types";
import { REFRESH_INTERVAL_MS } from "@/lib/time";
import { RefreshStatus } from "./refresh-status";
import { useSession } from "./session-provider";

export function UserRecord({ id }: { id: number }) {
  const session = useSession();
  const [record, setRecord] = useState<PublicUser | null>(null);
  const [role, setRole] = useState(session.role);
  const [revealed, setRevealed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const isAdmin = role === "ADMIN";

  const load = useCallback(async () => {
    const [me, user] = await Promise.all([
      apiFetch<SessionUser>("/auth/me"),
      apiFetch<PublicUser>(`/users/${id}`),
    ]);
    setRole(me.role);
    if (me.role !== "ADMIN") setRevealed(false);
    setRecord(user);
    setMissing(false);
    setError(null);
    setUpdatedAt(new Date());
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        await load();
      } catch (caught) {
        if (cancelled || (caught instanceof ApiError && caught.status === 401)) return;
        if (caught instanceof ApiError && caught.status === 404) {
          setMissing(true);
          return;
        }
        setError(caught instanceof Error ? caught.message : "Could not load this user");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [load]);

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await load();
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) return;
      if (caught instanceof ApiError && caught.status === 404) {
        setMissing(true);
        setRecord(null);
        return;
      }
      setError(caught instanceof Error ? caught.message : "Could not refresh this user");
    } finally {
      setIsRefreshing(false);
    }
  }, [load]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      void refresh();
    }, REFRESH_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [refresh]);

  if (missing) {
    return (
      <section className="space-y-4">
        <Link href="/user" className="text-sm font-semibold text-teal">
          Back to directory
        </Link>
        <h1 className="font-serif text-4xl">No record</h1>
        <p className="text-muted">User {id} is not in the registry.</p>
      </section>
    );
  }

  const hkidState = !record ? "loading" : isAdmin ? (revealed ? "revealed" : "hidden") : "masked";
  const hkidValue = !record
    ? ""
    : isAdmin && !revealed
      ? "••••••••"
      : record.hkid;

  return (
    <section className="space-y-5">
      <Link href="/user" className="text-sm font-semibold text-teal">
        Back to directory
      </Link>
      <div className="space-y-2">
        <h1 className="font-serif text-4xl tracking-tight">{record?.name ?? "User record"}</h1>
        <p className="text-muted">Identity details for this person.</p>
      </div>
      <RefreshStatus updatedAt={updatedAt} onRefresh={() => void refresh()} isRefreshing={isRefreshing} />
      {error ? (
        <p className="rounded-2xl bg-clay-soft px-4 py-3 text-sm text-clay" role="alert">
          {error}
        </p>
      ) : null}
      <div className="overflow-x-auto rounded-3xl border border-line bg-card shadow-sm">
        <table data-testid="user-record" className="w-full border-collapse text-left">
          <caption className="sr-only">User {id}</caption>
          <tbody>
            {isLoading || !record ? (
              <tr>
                <td className="px-4 py-8 text-muted">Loading record…</td>
              </tr>
            ) : (
              <>
                <RecordRow label="ID" value={String(record.id)} mono />
                <RecordRow label="Name" value={record.name} />
                <RecordRow label="Age" value={String(record.age)} />
                <tr className="border-t border-line">
                  <th scope="row" className="w-40 px-4 py-4 text-sm font-semibold text-muted">
                    HKID Number
                  </th>
                  <td className="px-4 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span
                        data-testid="hkid-value"
                        data-hkid-state={hkidState}
                        className="font-mono text-lg tracking-wide"
                      >
                        {hkidValue}
                      </span>
                      {isAdmin ? (
                        <button
                          type="button"
                          data-testid="hkid-toggle"
                          aria-pressed={revealed}
                          onClick={() => setRevealed((current) => !current)}
                          className="rounded-full bg-teal px-4 py-2 text-sm font-semibold text-paper hover:bg-teal-deep"
                        >
                          {revealed ? "Hide" : "Show"}
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              </>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function RecordRow({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <tr className="border-t border-line first:border-t-0">
      <th scope="row" className="w-40 px-4 py-4 text-sm font-semibold text-muted">
        {label}
      </th>
      <td className={`px-4 py-4 ${mono ? "font-mono tabular-nums" : "font-semibold"}`}>{value}</td>
    </tr>
  );
}
