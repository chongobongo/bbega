"use client"

// Sign In Form
// src\components\auth\SignInForm.tsx

import { useActionState } from "react"
import { useSearchParams } from "next/navigation"
import { signIn } from "@/app/(auth)/actions"
import { FormMessage } from "./FormMessage"
import { inputClass, labelClass, primaryButtonClass } from "./form-styles"

export function SignInForm() {
  const [state, formAction, pending] = useActionState(signIn, undefined)
  // Where to go after signing in, e.g. /sign-in?next=/intermediate
  const next = useSearchParams().get("next") ?? "/account"

  return (
    <form action={formAction} className="flex w-full flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      <div>
        <label htmlFor="email" className={labelClass}>Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required className={inputClass} />
      </div>
      <div>
        <label htmlFor="password" className={labelClass}>Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className={inputClass} />
      </div>
      <FormMessage state={state} />
      <button type="submit" disabled={pending} className={primaryButtonClass}>
        {pending ? "Signing in…" : "Sign In"}
      </button>
    </form>
  )
}
