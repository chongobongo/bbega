// Site navigation links - shared by the desktop and mobile menus
// src\components\layout\nav-links.ts

export type NavLink = {
  href: string
  label: string
}

export const navLinks: NavLink[] = [
  { href: "/", label: "Home" },
  { href: "/tour", label: "Take a Tour" },
  { href: "/sign-in", label: "Sign In" },
]
