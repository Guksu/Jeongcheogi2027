import type { Concept } from '../../lib/types'

interface ConceptRowProps {
  concept: Concept
  isRead: boolean
  onOpen: () => void
}

/** 목록의 개념 한 줄. 줄 전체가 눌린다 */
export function ConceptRow({ concept, isRead, onOpen }: ConceptRowProps) {
  return (
    <button
      type="button"
      data-concept-id={concept.id}
      onClick={onOpen}
      className="group flex min-h-11 w-full items-center justify-between gap-4 py-4 text-left"
    >
      <span className="min-w-0">
        <span className="block font-semibold underline-offset-4 group-hover:underline">
          {concept.title}
        </span>
        <span className="block text-base text-zinc-600">{concept.summary}</span>
      </span>
      <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-zinc-900">
        {isRead && '읽음'}
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-5 text-zinc-500"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m9 6 6 6-6 6" />
        </svg>
      </span>
    </button>
  )
}
