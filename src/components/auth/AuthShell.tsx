// Auth Shell - the shared look of the sign-in and sign-up pages
// src\components\auth\AuthShell.tsx

import Link from "next/link"
import type { ReactNode } from "react"
import { BackButton } from "@/components/navigation/BackButton"
import { secondaryButtonClass } from "./form-styles"

type AuthShellProps = {
  title: string
  intro?: ReactNode
  children: ReactNode
  footer?: ReactNode
}

export function AuthShell({ title, intro, children, footer }: AuthShellProps) {
  return (
    <main className="flex flex-1 flex-col">
      <div className="flex min-h-[70dvh] flex-col items-center justify-center gap-6 px-4 py-12 text-center">
        <h1 className="max-w-4xl font-secondary-display text-4xl text-balance sm:text-5xl lg:text-6xl">{title}</h1>
        {intro && <p className="max-w-md text-lg text-pretty text-stone-700">{intro}</p>}

        <div className="w-full max-w-sm rounded-lg border border-stone-200 bg-white p-6 shadow-sm">
          {children}
        </div>

        {footer && <p className="text-stone-700">{footer}</p>}

        {/* Stacked on phones, side by side from sm (640px) */}
        <div className="flex w-full max-w-xs flex-col gap-3 sm:max-w-md sm:flex-row sm:justify-center">
          <BackButton className={secondaryButtonClass} />
          <Link
            href="/tour"
            className="flex h-12 w-full sm:w-auto sm:flex-1 items-center justify-center rounded-lg bg-blue-600 px-6 text-lg text-white transition-colors hover:bg-blue-700"
          >
            Take the Tour
          </Link>
        </div>
      </div>
    </main>
  )
}
