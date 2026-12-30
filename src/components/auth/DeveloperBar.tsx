// Developer Bar - the "Preview as" switcher, shown only to developers
// src\components\auth\DeveloperBar.tsx
//
// Server Component that reads the sign-in cookie, so it must sit inside <Suspense>
// (SiteHeader does this). Everyone else sees nothing.

import { getAuthState } from "@/lib/auth/dal";
import { setPreview } from "@/lib/auth/preview-actions";
import { PREVIEW_LABELS, PREVIEWS } from "@/lib/auth/roles";

const button = "h-8 cursor-pointer rounded-md px-3 text-sm font-medium";

export async function DeveloperBar() {
  let state;
  try {
    state = await getAuthState();
  } catch {
    return null;
  }
  if (state.status !== "signed-in" || !state.user.isDeveloper) return null;
  const { preview } = state.user;

  return (
    <div
      className={
        preview ? "bg-purple-700 text-white" : "bg-purple-50 text-purple-950"
      }
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2 text-sm sm:px-6 lg:px-8">
        <form
          action={setPreview}
          className="flex flex-wrap items-center gap-x-3 gap-y-2"
        >
          <span className="font-semibold">
            {preview ? `Previewing as ${PREVIEW_LABELS[preview]}` : "Developer"}
          </span>
          <label className="flex items-center gap-2">
            <span className={preview ? "sr-only" : ""}>Preview as</span>
            <select
              name="preview"
              defaultValue={preview ?? ""}
              className="h-8 rounded-md border border-purple-300 bg-white px-2 text-stone-900"
            >
              <option value="">Myself (Developer)</option>
              {PREVIEWS.map((p) => (
                <option key={p} value={p}>
                  {PREVIEW_LABELS[p]}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            className={`${button} ${preview ? "bg-white text-purple-800 hover:bg-purple-100" : "bg-purple-700 text-white hover:bg-purple-800"}`}
          >
            Go
          </button>
        </form>
        {preview && (
          <form action={setPreview}>
            <button
              type="submit"
              className={`${button} border border-white/60 hover:bg-purple-800`}
            >
              Stop previewing
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
