// Supabase client for the server (Server Components, Server Actions, Route Handlers)
// src\lib\supabase\server.ts
//
// Create a new client for every request - never store it in a shared variable.

import "server-only"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"

export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
          } catch {
            // Server Components can't write cookies. That's fine: src/proxy.ts refreshes the session.
          }
        },
      },
    },
  )
}
