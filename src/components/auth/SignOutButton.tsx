// Sign Out Button - a tiny form so it works even before JavaScript loads
// src\components\auth\SignOutButton.tsx

import { signOut } from "@/app/(auth)/actions"

export function SignOutButton({ className = "" }: { className?: string }) {
  return (
    <form action={signOut}>
      <button type="submit" className={className}>
        Sign Out
      </button>
    </form>
  )
}
