// Site Nav - the logo link and menus, which change once someone is signed in
// src\components\layout\SiteNav.tsx
//
// Server Components that read the sign-in cookie, so SiteHeader wraps them in <Suspense>.
// Signed out: the logo and Home go to the cover page ("/"). Signed in: they go to the person's
// own home page (admin, instructor or moderator dashboard, or the student dashboard).

import Link from "next/link"
import { signOut } from "@/app/(auth)/actions"
import { getAuthState } from "@/lib/auth/dal"
import { roleHomeHref } from "@/lib/auth/roles"
import { MobileNav } from "./MobileNav"
import { signedInLinks, signedOutLinks } from "./nav-links"

async function homeHref() {
  try {
    const state = await getAuthState()
    return state.status === "signed-in" ? roleHomeHref(state.user) : state.status === "no-profile" ? "/account-problem" : null
  } catch {
    // A database hiccup shouldn't break the header: treat it as signed out
    return null
  }
}

export function Logo({ href }: { href: string }) {
  return (
    <Link href={href} className="font-display text-2xl text-stone-900 sm:text-3xl">
      <span className="lg:hidden">BBEGA</span>
      <span className="hidden lg:inline">Bill Blair&apos;s Electric Guitar Academy</span>
    </Link>
  )
}

export async function LogoLink() {
  return <Logo href={(await homeHref()) ?? "/"} />
}

const linkClass = "rounded-lg px-4 py-2 text-stone-700 transition-colors hover:bg-stone-100 hover:text-stone-900"

export async function SiteNav() {
  const home = await homeHref()
  const links = home ? signedInLinks(home) : signedOutLinks

  return (
    <>
      <nav aria-label="Main" className="hidden md:block">
        <ul className="flex items-center gap-1">
          {links.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className={linkClass}>
                {link.label}
              </Link>
            </li>
          ))}
          {home && (
            <li>
              <form action={signOut}>
                <button type="submit" className={`${linkClass} cursor-pointer`}>
                  Sign Out
                </button>
              </form>
            </li>
          )}
        </ul>
      </nav>
      <MobileNav links={links} signedIn={Boolean(home)} signOutAction={signOut} />
    </>
  )
}
