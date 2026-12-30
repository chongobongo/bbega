// Sign Up Page
// src\app\(auth)\sign-up\page.tsx

import type { Metadata } from "next"
import Link from "next/link"
import { AuthShell } from "@/components/auth/AuthShell"
import { SignUpForm } from "@/components/auth/SignUpForm"

export const metadata: Metadata = {
  title: "Create an Account | Bill Blair's Electric Guitar Academy",
}

export default function SignUpPage() {
  return (
    <AuthShell
      title="Create an Account"
      intro="New accounts start as a free membership, with Lesson 1 of every level open. Take the free placement test in the tour to find your level."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/sign-in" className="font-medium text-blue-700 underline hover:text-blue-800">
            Sign in
          </Link>
        </>
      }
    >
      <SignUpForm />
    </AuthShell>
  )
}
