// Become a Student - pick the Online or In-Person form, or see where your request stands
// src\app\(protected)\account\join\page.tsx
//
// For Free Members (and students whose membership lapsed). While a request waits for Bill,
// this page shows its status instead of the forms.

import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { GateLoading } from "@/components/auth/AccessGate"
import { RequestStatus } from "@/components/join/RequestStatus"
import { Container } from "@/components/layout/Container"
import { withRls } from "@/db"
import { getMyLatestRequest } from "@/lib/applications"
import { getAuthState, requireUser } from "@/lib/auth/dal"
import { hasFullAccess, isStaff } from "@/lib/auth/roles"
import { formatPrice, IN_PERSON_INCLUDES, IN_PERSON_PRICES, ONLINE_PLAN_INFO } from "@/lib/plans"

export const metadata: Metadata = {
  title: "Become a Student | Bill Blair's Electric Guitar Academy",
}

export default function JoinPage() {
  return (
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <Suspense fallback={<GateLoading />}>
          <Join />
        </Suspense>
      </Container>
    </main>
  )
}

const card = "flex flex-col gap-3 rounded-lg border border-stone-200 bg-white p-6 shadow-sm"
const button = "flex h-12 items-center justify-center rounded-lg bg-blue-600 px-6 text-lg text-white hover:bg-blue-700 sm:w-fit"

async function Join() {
  const user = await requireUser("/account/join")
  const state = await getAuthState()
  const request =
    state.status === "signed-in" && !user.preview ? await withRls(state.claims, (tx) => getMyLatestRequest(tx, user.id)) : null

  const heading = <h1 className="font-secondary-display text-4xl sm:text-5xl lg:text-6xl">Become a Student</h1>

  if (hasFullAccess(user) || isStaff(user.role)) {
    return (
      <>
        {heading}
        <p className="mt-4 text-lg text-stone-700">
          {isStaff(user.role) ? "Staff accounts already open every lesson." : "You're already a student, with every lesson open."}
        </p>
        <Link href="/home" className={`${button} mt-6`}>
          My Dashboard
        </Link>
      </>
    )
  }

  if (request?.status === "pending") {
    return (
      <>
        {heading}
        <RequestStatus request={request} email={user.email} className="mt-8" />
        <Link href="/account" className="mt-6 inline-block text-blue-700 underline hover:text-blue-800">
          &larr; My Dashboard
        </Link>
      </>
    )
  }

  const online = ONLINE_PLAN_INFO.monthly
  const inPersonFrom = Math.min(...Object.values(IN_PERSON_PRICES.single))

  return (
    <>
      {heading}
      <p className="mt-3 max-w-2xl text-lg text-stone-700">
        Students open every lesson at every level: 300 video lessons across Beginner, Intermediate and Advanced. Pick how
        you&apos;d like to learn.
      </p>
      {request?.status === "declined" && <RequestStatus request={request} email={user.email} className="mt-6" />}

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="online" className={card}>
          <h2 id="online" className="text-2xl font-semibold">
            Online Student
          </h2>
          <p className="text-2xl font-semibold">
            {formatPrice(online.price)} <span className="text-base font-normal text-stone-600">{online.per}</span>
          </p>
          <p className="text-stone-700">
            Learn at your own pace from anywhere: every lesson, live streams and messages with Bill. Or{" "}
            {formatPrice(ONLINE_PLAN_INFO.yearly.price)} a year.
          </p>
          <Link href="/account/join/online" className={`${button} mt-auto`}>
            Online Student Form
          </Link>
        </section>

        <section aria-labelledby="in-person" className={card}>
          <h2 id="in-person" className="text-2xl font-semibold">
            In-Person Student
          </h2>
          <p className="text-2xl font-semibold">
            From {formatPrice(inPersonFrom)} <span className="text-base font-normal text-stone-600">a lesson</span>
          </p>
          <p className="text-stone-700">
            Lessons with Bill in Santa Cruz, every one filmed for you to practise with. {IN_PERSON_INCLUDES}
          </p>
          <Link href="/account/join/in-person" className={`${button} mt-auto`}>
            In-Person Student Form
          </Link>
        </section>
      </div>

      <p className="mt-6 text-sm text-stone-600">
        Nothing is charged when you send a form. Bill will contact you to arrange payment, then open your lessons.
      </p>
    </>
  )
}
