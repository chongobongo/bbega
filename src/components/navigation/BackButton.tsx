"use client"

// Back Button - returns to the previous page on this site
// src\components\navigation\BackButton.tsx
//
// If the visitor arrived from another website, or opened this page directly,
// there is no previous page here to return to, so it goes to the fallback page instead.

import { useRouter } from "next/navigation"

type BackButtonProps = {
  fallbackHref?: string   // where to go when there is no previous page on this site
  className?: string
  label?: string
}

export function BackButton({ fallbackHref = "/", className = "", label = "Back" }: BackButtonProps) {
  const router = useRouter()

  const goBack = () => {
    // Modern browsers: the Navigation API only counts earlier pages from this site in this tab.
    // Older browsers: fall back to checking which site the visitor arrived from.
    const nav = (window as Window & { navigation?: { canGoBack: boolean } }).navigation
    const canGoBackOnThisSite = nav
      ? nav.canGoBack
      : document.referrer.startsWith(window.location.origin) && window.history.length > 1

    if (canGoBackOnThisSite) {
      router.back()
    } else {
      router.push(fallbackHref)
    }
  }

  return (
    <button type="button" onClick={goBack} className={className}>
      {label}
    </button>
  )
}
