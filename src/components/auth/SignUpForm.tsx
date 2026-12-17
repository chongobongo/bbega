"use client"

// Sign Up Form
// src\components\auth\SignUpForm.tsx

import { useActionState } from "react"
import { signUp } from "@/app/(auth)/actions"
import { FormMessage } from "./FormMessage"
import { inputClass, labelClass, primaryButtonClass } from "./form-styles"

export function SignUpForm() {
  const [state, formAction, pending] = useActionState(signUp, undefined)

  // After a successful sign-up, show only the "check your email" message
  if (state?.message) return <FormMessage state={state} />

  return (
    <form action={formAction} className="flex w-full flex-col gap-4">
      <div>
        <label htmlFor="displayName" className={labelClass}>Name</label>
        <input id="displayName" name="displayName" type="text" autoComplete="name" className={inputClass} />
      </div>
      <div>
        <label htmlFor="email" className={labelClass}>Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required className={inputClass} />
      </div>
      <div>
        <label htmlFor="password" className={labelClass}>Password</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          aria-describedby="password-hint"
          className={inputClass}
        />
        <p id="password-hint" className="mt-1 text-left text-sm text-stone-500">At least 8 characters.</p>
      </div>
      <FormMessage state={state} />
      <button type="submit" disabled={pending} className={primaryButtonClass}>
        {pending ? "Creating account…" : "Create Account"}
      </button>
    </form>
  )
}
