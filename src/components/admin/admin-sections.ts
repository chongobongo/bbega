// Admin sections - every tab in the admin dashboard, in order
// src\components\admin\admin-sections.ts
//
// To add a new admin area: add it here, then create its page at
// src/app/(protected)/admin/<folder>/page.tsx. The tabs and the overview cards update themselves.

export type AdminSection = {
  href: string
  label: string
  description: string
  ready: boolean // false shows a "Coming soon" tag
}

export const adminSections: AdminSection[] = [
  {
    href: "/admin/requests",
    label: "Requests",
    description: "Online and In-Person student forms waiting for you to approve.",
    ready: true,
  },
  {
    href: "/admin/students",
    label: "Students",
    description: "Every in-person and online student: their profile, lessons and schedule. Book and edit here.",
    ready: true,
  },
  {
    href: "/admin/users",
    label: "Users",
    description: "Set each person's account type, recommended level and membership.",
    ready: true,
  },
  {
    href: "/admin/lessons",
    label: "Lesson Maker",
    description: "Create, upload, number, draft and publish lessons for each level.",
    ready: true,
  },
  {
    href: "/admin/data",
    label: "Data",
    description: "Key numbers, the database, every video in Mux, and health checks. Look only.",
    ready: true,
  },
  {
    href: "/admin/live-streams",
    label: "Live Streams",
    description: "Schedule and manage instructors' live stream lessons.",
    ready: false,
  },
  {
    href: "/admin/calendar",
    label: "Calendar",
    description: "Lessons, events, live streams and closures in one calendar, with attendance.",
    ready: true,
  },
  {
    href: "/admin/financials",
    label: "Financials",
    description: "Memberships, one-on-one payments and prize costs.",
    ready: false,
  },
]
