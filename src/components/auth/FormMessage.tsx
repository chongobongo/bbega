// Form Message - error or success text under an auth form
// src\components\auth\FormMessage.tsx

import type { AuthFormState } from "@/app/(auth)/actions"

export function FormMessage({ state }: { state: AuthFormState }) {
  if (state?.error) {
    return (
      <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-left text-sm text-red-800">
        {state.error}
      </p>
    )
  }
  if (state?.message) {
    return (
      <p role="status" className="rounded-lg border border-green-200 bg-green-50 p-3 text-left text-sm text-green-800">
        {state.message}
      </p>
    )
  }
  return null
}
