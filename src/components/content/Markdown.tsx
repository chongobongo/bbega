// Markdown - shows lesson notes written in Markdown, styled to match the site
// src\components\content\Markdown.tsx
//
// Raw HTML in the notes is ignored (react-markdown's default), so notes can't inject scripts.
// "node" is removed from each element's props so it isn't passed on to the page as an attribute.

import ReactMarkdown from "react-markdown"

export function Markdown({ children }: { children: string }) {
  return (
    <div className="space-y-4 text-lg leading-relaxed text-stone-800">
      <ReactMarkdown
        components={{
          h1: ({ node: _node, ...props }) => <h2 className="font-secondary-display text-3xl text-stone-900" {...props} />,
          h2: ({ node: _node, ...props }) => <h2 className="font-secondary-display text-3xl text-stone-900" {...props} />,
          h3: ({ node: _node, ...props }) => <h3 className="text-xl font-semibold text-stone-900" {...props} />,
          ul: ({ node: _node, ...props }) => <ul className="list-disc space-y-1 pl-6" {...props} />,
          ol: ({ node: _node, ...props }) => <ol className="list-decimal space-y-1 pl-6" {...props} />,
          a: ({ node: _node, ...props }) => <a className="font-medium text-blue-700 underline hover:text-blue-800" target="_blank" rel="noreferrer" {...props} />,
          code: ({ node: _node, ...props }) => <code className="rounded bg-stone-200 px-1.5 py-0.5 font-mono text-[0.9em]" {...props} />,
          blockquote: ({ node: _node, ...props }) => <blockquote className="border-l-4 border-stone-300 pl-4 text-stone-600" {...props} />,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  )
}
