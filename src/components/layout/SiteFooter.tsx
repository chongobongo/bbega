// Site Footer
// src\components\layout\SiteFooter.tsx
//
// Stacks on phones, sits in one row from sm (640px) up.

import { Container } from "./Container"

// cacheComponents is on, so the current date must be read inside a cached function.
// The year is worked out when the site is built, which is fine for a copyright line.
async function CopyrightYear() {
  "use cache"
  return <>{new Date().getFullYear()}</>
}

export function SiteFooter() {
  return (
    <footer className="border-t border-stone-200 bg-white">
      <Container className="flex flex-col items-center gap-2 py-6 text-center text-sm text-stone-600 sm:flex-row sm:justify-between sm:text-left">
        <p>&copy; <CopyrightYear /> Bill Blair&apos;s Electric Guitar Academy</p>
        <p>bbega.com</p>
      </Container>
    </footer>
  )
}
