// Proxy - runs before each page request (Next.js 16's replacement for middleware)
// src\proxy.ts
//
// Keeps the Supabase sign-in fresh and sends signed-out visitors away from protected pages.

import type { NextRequest } from "next/server"
import { updateSession } from "@/lib/supabase/proxy"

export async function proxy(request: NextRequest) {
  return updateSession(request)
}

export const config = {
  matcher: [
    // Every path except Next.js internals, alphaTab's files, videos and other static files
    "/((?!_next/static|_next/image|favicon.ico|alphatab/|videos/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp4|webm|mp3|wav|gp|gp5|gpx|xml|musicxml|mxl|sf2|woff2?|otf)$).*)",
  ],
}
