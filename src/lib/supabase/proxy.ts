// Session refresh and route protection, run by src/proxy.ts before every page request
// src\lib\supabase\proxy.ts

import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

// Pages that need a signed-in user. Finer checks (role, level) happen on the pages themselves.
const PROTECTED_PREFIXES = ["/home", "/account", "/beginner", "/intermediate", "/advanced", "/admin", "/instructor", "/moderator"]

// Pages a signed-in user doesn't need, so they're sent to their home page instead.
// "/" is the cover page for signed-out visitors; /home sends each role to its own dashboard.
const SIGNED_OUT_ONLY = ["/sign-in", "/sign-up"]

const startsWithAny = (path: string, prefixes: string[]) =>
  prefixes.some((p) => path === p || path.startsWith(`${p}/`))

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
          Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value))
        },
      },
    },
  )

  // Verifies the sign-in and refreshes it when it's about to expire.
  // Supabase: don't run other code between createServerClient and getClaims().
  const { data } = await supabase.auth.getClaims()
  const signedIn = Boolean(data?.claims?.sub)
  const path = request.nextUrl.pathname

  if (!signedIn && startsWithAny(path, PROTECTED_PREFIXES)) {
    const url = request.nextUrl.clone()
    url.pathname = "/sign-in"
    url.search = ""
    url.searchParams.set("next", path)
    return redirectKeepingCookies(url, response)
  }

  if (signedIn && (path === "/" || startsWithAny(path, SIGNED_OUT_ONLY))) {
    const url = request.nextUrl.clone()
    url.pathname = "/home"
    url.search = ""
    return redirectKeepingCookies(url, response)
  }

  return response
}

// A redirect is a new response, so it must carry over any refreshed sign-in cookies
// and cache headers, or the browser and server fall out of sync.
function redirectKeepingCookies(url: URL, from: NextResponse) {
  const redirect = NextResponse.redirect(url)
  from.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie))
  for (const header of ["cache-control", "expires", "pragma"]) {
    const value = from.headers.get(header)
    if (value) redirect.headers.set(header, value)
  }
  return redirect
}
