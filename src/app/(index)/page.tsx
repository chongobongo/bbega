// Home Page - Blair Academy
// src\app\(index)\page.tsx
//
// The cover image fills the screen on a dark background, with the two neon buttons underneath.
// The image's edges fade into the page, so it blends in at any screen size. On phones it is shown
// wider than the screen (the empty dark sides are cropped) so the logo stays a good size.

import Image from "next/image"
import Link from "next/link"

const neonButton =
  "flex h-12 flex-1 items-center justify-center rounded-xl border-2 bg-black/40 px-3 font-secondary-display text-sm font-semibold tracking-[0.12em] whitespace-nowrap uppercase transition duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:h-14 sm:min-w-52 sm:flex-none sm:px-8 sm:text-xl sm:tracking-[0.15em]"

export default function HomePage() {
  return (
    // The page color matches the dark edges of the cover image, so the faded edges disappear into it
    <main className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-[#090d18] px-4 pt-6 pb-14">

      <h1 id="header" className="sr-only">
        Bill Blair&apos;s Electric Guitar Academy
      </h1>

      <Image
        src="/images/index-cover.jpg"
        alt="Bill Blair's Electric Guitar Academy"
        width={2400}
        height={1350}
        priority
        sizes="(min-width: 640px) min(100vw, 1200px), 150vw"
        className="relative h-auto w-[150vw] max-w-none [mask-image:radial-gradient(ellipse_closest-side_at_center,black_82%,transparent_100%)] sm:w-full sm:max-w-[min(1200px,calc((100dvh-9rem)*16/9))]"
      />

      <div className="relative -mt-[2vw] flex w-full max-w-sm flex-row items-center justify-center gap-3 sm:-mt-3 sm:w-auto sm:max-w-none sm:gap-8">
        <Link
          href="/tour"
          className={`${neonButton} border-[#2fbf4a] text-[#d9ffe0] shadow-[0_0_4px_#5ef07a,0_0_14px_#2fbf4a,0_0_32px_#228b22,0_0_64px_rgba(34,139,34,0.7),inset_0_0_16px_rgba(47,191,74,0.55)] [text-shadow:0_0_8px_#2fbf4a,0_0_18px_#228b22] hover:bg-[#0b2410]/60 hover:shadow-[0_0_6px_#7dff95,0_0_20px_#3fdc5c,0_0_44px_#2fbf4a,0_0_90px_rgba(34,139,34,0.9),inset_0_0_20px_rgba(47,191,74,0.7)]`}
        >
          Take a Tour
        </Link>
        <Link
          href="/sign-in"
          className={`${neonButton} border-[#d0122a] text-[#ffe0e3] shadow-[0_0_4px_#ff3a4f,0_0_14px_#d0122a,0_0_32px_#9b0a1a,0_0_64px_rgba(139,0,0,0.8),inset_0_0_16px_rgba(208,18,42,0.55)] [text-shadow:0_0_8px_#e0182f,0_0_18px_#9b0a1a] hover:bg-[#2a0508]/60 hover:shadow-[0_0_6px_#ff5a6c,0_0_20px_#ff2a40,0_0_44px_#d0122a,0_0_90px_rgba(139,0,0,0.95),inset_0_0_20px_rgba(208,18,42,0.7)]`}
        >
          Sign In
        </Link>
      </div>
    </main>
  )
}
