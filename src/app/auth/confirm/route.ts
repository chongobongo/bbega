// Email confirmation - where the link in the sign-up email lands
// src\app\auth\confirm\route.ts
//
// Handles both kinds of Supabase email links:
//   ?token_hash=...&type=...  (custom email template)
//   ?code=...                 (Supabase's default email template)
// On success the user is signed in and sent on to ?next= (their account by default).

import type { EmailOtpType } from "@supabase/supabase-js"
import { NextResponse, type NextRequest } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const tokenHash = searchParams.get("token_hash")
  const type = searchParams.get("type") as EmailOtpType | null
  const code = searchParams.get("code")
  const nextParam = searchParams.get("next") ?? "/account"
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/account"

  const supabase = await createClient()

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash })
    if (!error) return NextResponse.redirect(`${origin}${next}`)
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) return NextResponse.redirect(`${origin}${next}`)
  }

  return NextResponse.redirect(`${origin}/auth/error`)
}
