"use server"

// Sign-in, sign-up and sign-out - Server Actions used by the auth forms
// src\app\(auth)\actions.ts

import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"

export type AuthFormState = { error?: string; message?: string } | undefined

const MIN_PASSWORD_LENGTH = 8

// Only allow redirects to pages on this site (blocks "//evil.com" style tricks)
function safeNext(value: FormDataEntryValue | null) {
  const path = typeof value === "string" ? value : ""
  return path.startsWith("/") && !path.startsWith("//") && !path.startsWith("/\\") ? path : "/account"
}

function friendlyError(code: string | undefined, fallback: string) {
  switch (code) {
    case "invalid_credentials":
      return "That email and password don't match. Please try again."
    case "email_not_confirmed":
      return "Please confirm your email first. Check your inbox for the link we sent."
    case "weak_password":
      return "Please choose a stronger password."
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Too many attempts. Please wait a minute and try again."
    default:
      return fallback
  }
}

export async function signIn(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "").trim()
  const password = String(formData.get("password") ?? "")
  if (!email || !password) return { error: "Please enter your email and password." }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) return { error: friendlyError(error.code, "We couldn't sign you in. Please try again.") }

  redirect(safeNext(formData.get("next")))
}

export async function signUp(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const displayName = String(formData.get("displayName") ?? "").trim()
  const email = String(formData.get("email") ?? "").trim()
  const password = String(formData.get("password") ?? "")

  if (!email || !password) return { error: "Please enter your email and a password." }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { error: `Your password needs at least ${MIN_PASSWORD_LENGTH} characters.` }
  }

  // The confirmation email links back to this site, so use the address the form was sent from
  const origin = (await headers()).get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${origin}/auth/confirm?next=/account`,
      data: { display_name: displayName },
    },
  })
  if (error) return { error: friendlyError(error.code, "We couldn't create your account. Please try again.") }

  // If email confirmation is switched off in Supabase, the user is signed in straight away
  if (data.session) redirect("/account")

  return { message: `Almost done! We sent a confirmation link to ${email}. Open it to finish creating your account.` }
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect("/")
}
