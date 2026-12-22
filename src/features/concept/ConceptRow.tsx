import type { Concept } from '../../lib/types'

interface ConceptRowProps {
  concept: Concept
  /** 주요항목 안의 순서 (1부터) */
  number: number
  isRead: boolean
  onOpen: () => void
}

/** 목록의 개념 한 줄. 줄 전체가 눌린다 */
export function ConceptRow({ concept, number, isRead, onOpen }: ConceptRowProps) {
  return (
    <button
      type="button"
      data-concept-id={concept.id}
      onClick={onOpen}
      className="group flex min-h-11 w-full items-center justify-between gap-4 py-3 text-left"
    >
      <span className="flex min-w-0 items-baseline gap-3">
        <span aria-hidden="true" className="w-6 shrink-0 text-sub text-ink-mute tabular-nums">
          {String(number).padStart(2, '0')}
        </span>
        <span className="min-w-0">
          <span className="block font-semibold underline-offset-4 group-hover:underline">
            {concept.title}
          </span>
          <span className="mt-0.5 line-clamp-2 max-w-[44rem] text-sub text-ink-sub">
            {concept.summary}
          </span>
        </span>
      </span>
      <span
        className={`flex shrink-0 items-center gap-1 text-sub font-semibold ${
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
