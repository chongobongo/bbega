// Site navigation links - shared by the desktop and mobile menus
// src\components\layout\nav-links.ts
//
// Signed-out visitors see the cover page as Home. Signed-in people see their own dashboard as
// Home (see roleHomeHref in src/lib/auth/roles.ts), their settings, and Sign Out (added by SiteNav).

export type NavLink = {
  href: string
  label: string
}

export const signedOutLinks: NavLink[] = [
  { href: "/", label: "Home" },
  { href: "/tour", label: "Take a Tour" },
  { href: "/sign-in", label: "Sign In" },
]

export function signedInLinks(homeHref: string): NavLink[] {
  return [
    { href: homeHref, label: "My Dashboard" },
    { href: "/account/settings", label: "Settings" },
  ]
}
