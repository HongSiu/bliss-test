"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, apiFetch } from "@/lib/api";
import type { PaginatedUsers, PublicUser } from "@/lib/types";
import { REFRESH_INTERVAL_MS } from "@/lib/time";
import { RefreshStatus } from "./refresh-status";

const PAGE_SIZE = 10;

export function UserDirectory() {
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const pageRef = useRef(1);
  const loadingMoreRef = useRef(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const loadPage = useCallback((pageNumber: number) => {
    return apiFetch<PaginatedUsers>(`/users?page=${pageNumber}&limit=${PAGE_SIZE}`);
  }, []);

  const replaceLoaded = useCallback(async () => {
    const loadedPages = pageRef.current;
    const pages = await Promise.all(
      Array.from({ length: loadedPages }, (_, index) => loadPage(index + 1)),
    );
    const merged = pages.flatMap((entry) => entry.data);
    const seen = new Set<number>();
    setUsers(merged.filter((user) => (seen.has(user.id) ? false : seen.add(user.id))));
    setTotal(pages[0]?.total ?? 0);
    setUpdatedAt(new Date());
    setError(null);
  }, [loadPage]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const first = await loadPage(1);
        if (cancelled) return;
        pageRef.current = 1;
        setUsers(first.data);
        setTotal(first.total);
        setUpdatedAt(new Date());
        setError(null);
      } catch (caught) {
        if (cancelled || (caught instanceof ApiError && caught.status === 401)) return;
        setError(caught instanceof Error ? caught.message : "Could not load users");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadPage]);

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await replaceLoaded();
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) return;
      setError(caught instanceof Error ? caught.message : "Could not refresh users");
    } finally {
      setIsRefreshing(false);
    }
  }, [replaceLoaded]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      void refresh();
    }, REFRESH_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const hasMore = !isLoading && users.length < total;

  const loadMore = useCallback(async () => {
    if (loadingMoreRef.current || !hasMore) return;
    loadingMoreRef.current = true;
    setIsLoadingMore(true);
    try {
      const nextPage = pageRef.current + 1;
      const result = await loadPage(nextPage);
      pageRef.current = nextPage;
      setTotal(result.total);
      setUsers((current) => {
        const seen = new Set(current.map((user) => user.id));
        return [...current, ...result.data.filter((user) => !seen.has(user.id))];
      });
      setUpdatedAt(new Date());
      setError(null);
    } catch (caught) {
      if (!(caught instanceof ApiError && caught.status === 401)) {
        setError(caught instanceof Error ? caught.message : "Could not load more users");
      }
    } finally {
      loadingMoreRef.current = false;
      setIsLoadingMore(false);
    }
  }, [hasMore, loadPage]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void loadMore();
      },
      { rootMargin: "240px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loadMore]);

  return (
    <section className="w-full min-w-0 space-y-5">
      <div className="space-y-2">
        <h1 className="font-serif text-4xl tracking-tight">Directory</h1>
        <p className="max-w-2xl text-muted">
          Every registered person. Open a record for age and identity number. The list keeps
          loading as you reach the end.
        </p>
      </div>
      <RefreshStatus updatedAt={updatedAt} onRefresh={() => void refresh()} isRefreshing={isRefreshing} />
      {error ? (
        <p className="rounded-2xl bg-clay-soft px-4 py-3 text-sm text-clay" role="alert">
          {error}
        </p>
      ) : null}
      <div className="w-full max-w-full overflow-x-auto rounded-3xl border border-line bg-card shadow-sm">
        <table data-testid="user-table" className="w-full border-collapse text-left">
          <caption className="sr-only">All users</caption>
          <thead className="bg-paper text-xs tracking-wide text-muted uppercase">
            <tr>
              <th scope="col" className="px-3 py-3 font-semibold sm:px-4">
                ID
              </th>
              <th scope="col" className="px-3 py-3 font-semibold sm:px-4">
                Name
              </th>
              <th scope="col" className="px-3 py-3 font-semibold sm:px-4">
                Age
              </th>
              <th scope="col" className="px-3 py-3 font-semibold sm:px-4">
                <span className="sr-only">Record</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {isLoading
              ? Array.from({ length: 6 }, (_, index) => (
                  <tr key={index} className="border-t border-line">
                    <td className="px-4 py-4" colSpan={4}>
                      <div className="h-4 animate-pulse rounded-full bg-line" />
                    </td>
                  </tr>
                ))
              : null}
            {!isLoading && users.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-muted">
                  No users are registered yet.
                </td>
              </tr>
            ) : null}
            {users.map((user) => (
              <tr key={user.id} className="border-t border-line hover:bg-paper/70">
                <td className="px-3 py-3 font-mono text-sm whitespace-nowrap tabular-nums sm:px-4">
                  {user.id}
                </td>
                <td className="px-3 py-3 font-semibold break-words sm:px-4">
                  <Link href={`/user/${user.id}`} className="hover:text-teal">
                    {user.name}
                  </Link>
                </td>
                <td className="px-3 py-3 whitespace-nowrap tabular-nums sm:px-4">{user.age}</td>
                <td className="px-3 py-3 text-right whitespace-nowrap sm:px-4">
                  <Link
                    href={`/user/${user.id}`}
                    className="text-sm font-semibold text-teal hover:text-teal-deep"
                  >
                    Open
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div ref={sentinelRef} className="h-8" />
      <p className="text-sm text-muted" data-testid="directory-count">
        {isLoadingMore
          ? "Loading more records…"
          : hasMore
            ? `Showing ${users.length} of ${total}`
            : total > 0
              ? `Showing all ${total} records`
              : null}
      </p>
    </section>
  );
}
