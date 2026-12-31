// Admin - Calendar: add a lesson, event, live stream or closure
// src\app\(protected)\admin\calendar\new\page.tsx
//
// ?date=YYYY-MM-DD fills in the date; ?kind= picks what's being added; ?student= picks the student.

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { GateLoading } from "@/components/auth/AccessGate";
import { BookingForm } from "@/components/calendar/BookingForm";
import { Container } from "@/components/layout/Container";
import { withRls } from "@/db";
import { getSessionClaims } from "@/lib/auth/dal";
import { STUDENT_TYPE_LABELS } from "@/lib/auth/roles";
import { CALENDAR_KINDS, type CalendarKind } from "@/lib/calendar/kinds";
import { listBookablePeople, listLocations } from "@/lib/calendar/service";
import { isDateKey, STUDIO_TZ_LABEL, todayKey } from "@/lib/calendar/time";

export const metadata: Metadata = {
  title: "Add to Calendar | Admin | Bill Blair's Electric Guitar Academy",
};

export default function NewCalendarItemPage({
  searchParams,
}: PageProps<"/admin/calendar/new">) {
  return (
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <div className="mx-auto max-w-3xl">
          <Link
            href="/admin/calendar"
            className="text-blue-700 underline hover:text-blue-800"
          >
            &larr; Calendar
          </Link>
          <h1 className="mt-4 font-secondary-display text-4xl sm:text-5xl">
            Add to Calendar
          </h1>
          <p className="mt-2 text-stone-700">Times are {STUDIO_TZ_LABEL}.</p>
          <div className="mt-8">
            <Suspense fallback={<GateLoading />}>
              <Form searchParams={searchParams} />
            </Suspense>
          </div>
        </div>
      </Container>
    </main>
  );
}

async function Form({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const date =
    typeof params.date === "string" && isDateKey(params.date)
      ? params.date
      : todayKey();
  const kind =
    typeof params.kind === "string" &&
    CALENDAR_KINDS.includes(params.kind as CalendarKind)
      ? (params.kind as CalendarKind)
      : "in_person";

  const studentId = typeof params.student === "string" && /^[0-9a-f-]{36}$/.test(params.student) ? params.student : undefined

  const claims = await getSessionClaims();
  if (!claims) return null;
  const [people, places] = await withRls(
    claims,
    async (tx) =>
      [await listBookablePeople(tx), await listLocations(tx)] as const,
  );

  return (
    <BookingForm
      date={date}
      kind={kind}
      studentId={studentId}
      people={people.map((p) => ({
        id: p.id,
        label: `${p.name || p.email}${p.name ? ` (${p.email})` : ""} · ${p.role === "student" && p.studentType ? STUDENT_TYPE_LABELS[p.studentType] : "Free Member"}`,
      }))}
      places={places.map((p) => ({ id: p.id, name: p.name }))}
    />
  );
}
