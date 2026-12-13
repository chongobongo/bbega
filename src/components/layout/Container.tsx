// Container - centers content and keeps consistent side padding on every screen size
// src\components\layout\Container.tsx
//
// Phones: 16px sides. Tablets (sm): 24px. Laptops and up (lg): 32px.
// Content never gets wider than max-w-6xl (1152px) so lines stay readable on big monitors.

import type { ReactNode } from "react"

type ContainerProps = {
  children: ReactNode
  className?: string
}

export function Container({ children, className = "" }: ContainerProps) {
  return (
    <div className={`mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 ${className}`}>
      {children}
    </div>
  )
}
