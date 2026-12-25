// Public Tour - Technical Information Page
// src\app\(public)\tour\tech-info\page.tsx

import type { Metadata } from "next"
import type { ReactNode } from "react"
import { Container } from "@/components/layout/Container"

export const metadata: Metadata = {
  title: "Technical Information | Bill Blair's Electric Guitar Academy",
}

/* ---------- Small building blocks used only on this page ---------- */

// Inline code, e.g. <C>{"className"}</C>
function C({ children }: { children: ReactNode }) {
  return (
    <code className="rounded bg-stone-200 px-1.5 py-0.5 font-mono text-[0.9em] text-stone-900">
      {children}
    </code>
  )
}

// Multi-line code example. overflow-x-auto lets long lines scroll sideways on phones.
function CodeBlock({ code }: { code: string }) {
  return (
    <pre className="overflow-x-auto rounded-lg bg-stone-900 p-4 text-sm leading-relaxed text-stone-100 sm:text-base">
      <code className="font-mono">{code}</code>
    </pre>
  )
}

// Table that scrolls sideways on small screens instead of squashing the columns
function DataTable({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-stone-200 bg-white shadow-sm">
      <table className="w-full min-w-[40rem] border-collapse text-left text-base">
        <thead className="bg-stone-50 text-stone-900">
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="border-b border-stone-200 px-4 py-3 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-stone-100 last:border-0">
              {row.map((cell, j) => (
                <td key={j} className="px-4 py-3 align-top">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-5">
      <h2 className="font-secondary-display text-3xl text-stone-900 sm:text-4xl">{title}</h2>
      {children}
    </section>
  )
}

/* ---------- Code examples ---------- */

const containerExample = `<div className="mx-auto w-full max-w-6xl px-4">
  {children}
</div>`

const propsExample = `type VideoPlayerProps = {
  src: string
  title: string
  orientation?: "landscape" | "portrait"
  poster?: string
  captions?: string
  className?: string
}`

const usageExample = `<VideoPlayer
  src="/videos/lesson-1-test-loud.mp4"
  title="Lesson example video"
  orientation="portrait"
/>`

/* ---------- Page ---------- */

export default function TechInfoPage() {
  return (
    // flex-1 makes the page fill the screen height, so the footer always sits at the bottom
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <h1 className="font-secondary-display text-4xl text-balance sm:text-5xl lg:text-6xl">
          Technical Information
        </h1>
        <p className="mt-3 text-lg text-stone-600">TypeScript and JSX in the BBEGA application</p>

        {/* max-w-4xl keeps lines a comfortable reading length on wide screens */}
        <div className="mt-10 max-w-4xl space-y-14 text-lg leading-relaxed text-stone-700">
          <Section title="Overview">
            <p>
              Bill Blair&apos;s Electric Guitar Academy (bbega.com) is built with Next.js and written entirely in
              TypeScript, with every page and component in a <C>{".tsx"}</C> file. TypeScript catches mistakes while
              the code is being written, and JSX lets each page&apos;s layout be written in a form that looks like HTML.
            </p>
            <DataTable
              head={["Part of the stack", "Version", "Role in the application"]}
              rows={[
                ["Next.js", "16.5.1", "Framework: routing, page rendering, builds and deployment to Vercel"],
                ["React", "19.3.1", "Builds the user interface from reusable components"],
                ["TypeScript", "5.x", "Adds types to JavaScript and checks the code before it runs"],
                ["JSX / TSX", "Part of React and TypeScript", "Describes page layout in HTML-like syntax inside the code"],
                ["Tailwind CSS", "4.3.3", "Styling and responsive layouts for phones, tablets and desktops"],
                ["Vercel", "Hosting", "Builds and publishes the site automatically on every push to GitHub"],
              ]}
            />
          </Section>

          <Section title="What TypeScript is">
            <p>
              TypeScript is JavaScript with types added: labels that say what kind of data each value, function or
              component expects. Browsers only run JavaScript, so the types are checked during development and then
              removed when the site is built.
            </p>
            <p>
              In plain JavaScript, a mistake such as passing text where a number was expected only shows up when
              someone visits the page. In TypeScript, the editor underlines it as soon as it is typed, and the build
              refuses to finish until it is fixed.
            </p>
            <p>Next.js supports TypeScript out of the box. In BBEGA it shows up in four places:</p>
            <ul className="list-disc space-y-3 pl-6">
              <li>
                <strong>
                  <C>{"tsconfig.json"}</C>
                </strong>{" "}
                holds the project&apos;s TypeScript settings, including the <C>{"@/"}</C> shortcut used in imports such
                as <C>{"@/components/layout/Container"}</C>.
              </li>
              <li>
                <strong>
                  <C>{".ts"}</C> and <C>{".tsx"}</C> files:
                </strong>{" "}
                <C>{".ts"}</C> for plain logic (for example <C>{"nav-links.ts"}</C>), <C>{".tsx"}</C> for anything that
                contains JSX.
              </li>
              <li>
                <strong>Types generated by Next.js:</strong> Next.js writes types for the app&apos;s own routes, such as{" "}
                <C>{'LayoutProps<"/">'}</C> in the root layout, so layouts and pages receive correctly typed data.
              </li>
              <li>
                <strong>The build step:</strong> <C>{"npm run build"}</C>, and every Vercel deploy, runs a full type
                check. Code with a type error never reaches the live site.
              </li>
            </ul>
          </Section>

          <Section title="Benefits of TypeScript">
            <p>
              The main benefit is that whole groups of bugs are caught on the developer&apos;s screen instead of by
              students on the live site. The table shows each benefit and where BBEGA already uses it.
            </p>
            <DataTable
              head={["Benefit", "What it means", "Example in BBEGA"]}
              rows={[
                [
                  "Errors caught early",
                  "Wrong or missing data is flagged in the editor and blocks the build",
                  <><C>{"<VideoPlayer>"}</C> will not build without its required <C>{"src"}</C> and <C>{"title"}</C></>,
                ],
                [
                  "Only valid options allowed",
                  "A value can be limited to a fixed list",
                  <><C>{"orientation"}</C> accepts only <C>{'"landscape"'}</C> or <C>{'"portrait"'}</C>; a typo like <C>{'"portait"'}</C> is rejected</>,
                ],
                [
                  "Self-documenting components",
                  "A component's props describe how to use it",
                  <><C>{"ComingSoon"}</C> takes a <C>{"title"}</C> and a <C>{"description"}</C>, both text, visible on hover in the editor</>,
                ],
                [
                  "Editor autocomplete",
                  "The editor suggests props, functions and file paths as you type",
                  <>Typing <C>{"<VideoPlayer "}</C> lists <C>{"src"}</C>, <C>{"title"}</C>, <C>{"orientation"}</C>, <C>{"poster"}</C>, <C>{"captions"}</C></>,
                ],
                [
                  "Safer changes",
                  "Rename or change a prop and every place that uses it is flagged",
                  <>Renaming a nav link field in <C>{"nav-links.ts"}</C> flags both the desktop and the mobile menu</>,
                ],
                [
                  "Correct framework usage",
                  "Next.js ships types for its features",
                  <><C>{"Metadata"}</C> and <C>{"Viewport"}</C> types check page titles and viewport settings</>,
                ],
                [
                  "Easier teamwork",
                  "New developers can read the types instead of guessing",
                  "Props types at the top of each component explain its inputs",
                ],
              ]}
            />
            <p>
              As the academy grows to include lessons, student accounts and payments, these checks matter more. Data
              like a student&apos;s level or a lesson&apos;s video URL can be typed once and checked everywhere it is used.
            </p>
          </Section>

          <Section title="JSX (JavaScript XML) and TSX">
            <p>
              JSX, short for JavaScript XML, is a syntax that lets HTML-like markup be written directly inside
              JavaScript. It is how every BBEGA page describes what appears on screen. TSX is the same syntax inside a
              TypeScript file, which is why the project&apos;s pages end in <C>{".tsx"}</C>.
            </p>
            <p>
              Browsers cannot read JSX directly. During the build, each tag is converted into an ordinary JavaScript
              function call that React uses to create the page. A simplified example from the project&apos;s{" "}
              <C>{"Container"}</C> component:
            </p>
            <CodeBlock code={containerExample} />
            <p>JSX looks like HTML but follows JavaScript&apos;s rules. The differences that matter most in this project:</p>
            <DataTable
              head={["HTML", "JSX", "Why"]}
              rows={[
                [<C key="a">{'class="..."'}</C>, <C key="b">{'className="..."'}</C>, <><C>{"class"}</C> is a reserved word in JavaScript</>],
                [<><C>{"onclick"}</C>, <C>{"playsinline"}</C></>, <><C>{"onClick"}</C>, <C>{"playsInline"}</C></>, "Attributes use camelCase"],
                [<C key="a">{"<br>"}</C>, <C key="b">{"<br />"}</C>, "Every tag must be closed"],
                ["Any number of top-level tags", <>One root element, or a fragment <C>{"<>...</>"}</C></>, "A component returns a single value"],
                [<C key="a">{"<!-- comment -->"}</C>, <C key="b">{"{/* comment */}"}</C>, "Comments are JavaScript comments inside braces"],
                ["Fixed text only", <><C>{"{title}"}</C>, <C>{"{new Date().getFullYear()}"}</C></>, "Curly braces insert any JavaScript value or expression"],
                [<><C>{"'"}</C> in text</>, <C key="b">{"&apos;"}</C>, <>The project&apos;s linter flags unescaped quotes, as in <C>{"Bill Blair&apos;s"}</C></>],
              ]}
            />
            <p>
              JSX also makes repeated content short to write. The tour page builds its whole grid of links from one
              list using <C>{"tourStops.map(...)"}</C>, so adding a tour stop is one line of data rather than another
              block of markup.
            </p>
          </Section>

          <Section title="How TypeScript and JSX work together">
            <p>
              In a <C>{".tsx"}</C> file, TypeScript checks the JSX itself: every tag, every attribute and every value
              passed to a component. The project&apos;s video player shows how this works. Its props are declared once:
            </p>
            <CodeBlock code={propsExample} />
            <p>
              The <C>{"?"}</C> marks a prop as optional, and <C>{'"landscape" | "portrait"'}</C> limits that prop to
              exactly those two words. On the Lesson Example page, the component is then used like an HTML tag:
            </p>
            <CodeBlock code={usageExample} />
            <p>
              TypeScript checks that tag against the declared props. Leaving out <C>{"title"}</C>, misspelling a prop
              name or passing an unsupported orientation is flagged before the page can be built.
            </p>
            <p>The same checks apply to standard HTML elements and events:</p>
            <ul className="list-disc space-y-3 pl-6">
              <li>
                <strong>HTML attributes:</strong> a misspelled attribute such as <C>{"classname"}</C>, or an invalid
                value on a <C>{'<button type="...">'}</C>, is flagged.
              </li>
              <li>
                <strong>Events:</strong> in the mobile menu, the Escape-key handler is typed as a{" "}
                <C>{"KeyboardEvent"}</C>, so the editor knows <C>{"e.key"}</C> exists and suggests it.
              </li>
              <li>
                <strong>Children:</strong> the <C>{"Container"}</C> component types its <C>{"children"}</C> as{" "}
                <C>{"ReactNode"}</C>, which accepts any valid page content.
              </li>
            </ul>
            <p>Together, JSX makes the layout easy to read, and TypeScript makes sure the pieces fit.</p>
          </Section>

          <Section title="Trade-offs and summary">
            <p>
              TypeScript asks for a little more up-front effort in exchange for fewer bugs and safer changes. For a
              site that will keep growing, that exchange pays off quickly.
            </p>
            <DataTable
              head={["Trade-off", "How it plays out in BBEGA"]}
              rows={[
                ["Some extra code to write types", "Small: most types are a few lines at the top of a component, and many are inferred automatically"],
                ["A learning curve", "The basics (strings, numbers, optional props, option lists) cover nearly everything the site needs today"],
                ["Builds can fail on type errors", "Intended: a broken page is stopped before it reaches students instead of after"],
                ["No speed cost for visitors", "Types are removed at build time, so the live site runs plain, fast JavaScript"],
              ]}
            />
            <p>
              <strong className="text-stone-900">Summary:</strong> Writing BBEGA in TypeScript with TSX gives the
              academy a codebase that catches mistakes early, explains itself to anyone who works on it, and can grow
              into lessons, student accounts and payments without becoming fragile. JSX keeps each page&apos;s layout
              readable, and TypeScript checks that every component is used correctly.
            </p>
          </Section>
        </div>
      </Container>
    </main>
  )
}
