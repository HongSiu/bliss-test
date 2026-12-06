const COOKIE = "access_token";

export function persistAccessToken(token: string, expiresInSeconds: number): void {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  const maxAge = Math.max(1, Math.floor(expiresInSeconds));
  document.cookie = `${COOKIE}=${encodeURIComponent(token)}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
}

export function readAccessToken(): string | null {
  const row = document.cookie.split("; ").find((part) => part.startsWith(`${COOKIE}=`));
  if (!row) return null;
  const value = row.slice(COOKIE.length + 1);
  return value ? decodeURIComponent(value) : null;
}

export function clearAccessToken(): void {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
}
