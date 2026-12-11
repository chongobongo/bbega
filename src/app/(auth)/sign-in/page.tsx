// Sign In Temp Page
// src\app\(auth)\sign-in\page.tsx

export default function SingInTempPage() {
  return (

    <main className="flex flex-1 flex-col bg-stone-100">
      <div className="flex min-h-[70dvh] flex-col items-center justify-center gap-4 px-4 py-12 text-center">
        <h1
          id="header"
          className="font-display text-4xl sm:text-5xl lg:text-6xl"
        >
          This is a protected site!
        </h1>
        <p className="max-w-md text-lg sm:text-xl">
          We are under contruction at the moment. Please take a tour to see what's coming!
        </p>
      </div>
    </main>
  )
}
