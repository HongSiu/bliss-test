import { NextResponse } from "next/server";

export function GET(request: Request) {
  const response = NextResponse.redirect(new URL("/login?error=session", request.url));
  response.cookies.set({
    name: "access_token",
    value: "",
    path: "/",
    maxAge: 0,
    sameSite: "lax",
    secure: new URL(request.url).protocol === "https:",
  });
  return response;
}
