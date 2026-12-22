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
        <span className="mt-1 block text-ink-sub">{concept.summary}</span>
      </span>
      <span
        className={`flex shrink-0 items-center gap-1 text-sm font-semibold ${
          isRead ? 'text-accent' : 'text-ink-mute'
        }`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth={isRead ? 2.25 : 1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d={isRead ? 'm5 12.5 4.5 4.5L19 7.5' : 'm9 6 6 6-6 6'} />
        </svg>
        {isRead && '읽음'}
      </span>
    </button>
  )
}
