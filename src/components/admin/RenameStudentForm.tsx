"use client";

// Rename Student Form - Bill sets the name shown for a student
// src\components\admin\RenameStudentForm.tsx

import { useActionState } from "react";
import { renameStudent } from "@/app/(protected)/admin/students/actions";

export function RenameStudentForm({
  id,
  name,
}: {
  id: string;
  name: string | null;
}) {
  const [state, action, pending] = useActionState(renameStudent, undefined);
  return (
    <form
      action={action}
      className="flex flex-col gap-2 sm:flex-row sm:items-end"
    >
      <input type="hidden" name="id" value={id} />
      <label className="flex flex-1 flex-col gap-1 text-sm text-stone-700">
        Name
        <input
          name="displayName"
          defaultValue={name ?? ""}
          maxLength={60}
          className="h-11 rounded-lg border border-stone-300 bg-white px-3 text-base text-stone-900"
        />
      </label>
      <button
        type="submit"
        disabled={pending}
        className="h-11 cursor-pointer rounded-lg bg-blue-600 px-5 text-white hover:bg-blue-700 disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save Name"}
      </button>
      {state?.error && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state?.saved && (
        <p role="status" className="text-sm text-green-800">
          Saved.
        </p>
      )}
    </form>
  );
}
