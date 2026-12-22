import { subjectName } from '../../lib/examConfig'
import type { Concept } from '../../lib/types'
import { TodayIcon } from './TodayIcon'

interface TodayConceptRowProps {
  concept: Concept
  isRead: boolean
  onOpen: () => void
}

/** 오늘 읽을 개념 한 줄. 줄 전체가 눌린다 */
export function TodayConceptRow({ concept, isRead, onOpen }: TodayConceptRowProps) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group flex min-h-11 w-full items-center justify-between gap-4 py-3 text-left"
    >
      <span className="min-w-0">
        <span className="block font-semibold underline-offset-4 group-hover:underline">
          {concept.title}
        </span>
        <span className="mt-0.5 block text-caption text-ink-mute">
          {subjectName(concept.subject)}
        </span>
      </span>
      <span
        className={`flex shrink-0 items-center gap-1 text-sub font-semibold ${
          isRead ? 'text-accent' : 'text-ink-mute'
        }`}
      >
        <TodayIcon name={isRead ? 'check' : 'next'} />
        {isRead && '읽음'}
      </span>
    </button>
  )
}
