export function safeNext(value: string | null | undefined): string {
  if (!value || !value.startsWith("/user") || value.startsWith("//") || value.includes("\\")) {
    return "/user";
  }
  return value;
}
