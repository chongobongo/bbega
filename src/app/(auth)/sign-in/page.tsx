// Sign In Page
// src\app\(auth)\sign-in\page.tsx

import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { AuthShell } from "@/components/auth/AuthShell"
import { SignInForm } from "@/components/auth/SignInForm"

export const metadata: Metadata = {
  title: "Sign In | Bill Blair's Electric Guitar Academy",
}

export default function SignInPage() {
  return (
    <AuthShell
      title="Sign In"
      intro="Welcome back! Sign in to continue your lessons."
      footer={
        <>
          New here?{" "}
          <Link href="/sign-up" className="font-medium text-blue-700 underline hover:text-blue-800">
            Create an account
          </Link>
        </>
      }
    >
      {/* The form reads ?next= from the address, which needs a Suspense boundary */}
      <Suspense fallback={<p className="text-stone-500">Loading…</p>}>
        <SignInForm />
      </Suspense>
    </AuthShell>
  )
}
