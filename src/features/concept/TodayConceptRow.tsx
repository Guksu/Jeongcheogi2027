import type { Concept } from '../../lib/types'
import { TodayIcon } from './TodayIcon'

interface TodayConceptRowProps {
  concept: Concept
  isRead: boolean
  onOpen: () => void
}

/** 오늘 읽을 개념 한 줄. 줄 전체가 눌리고, 읽은 것도 다시 열 수 있다 */
export function TodayConceptRow({ concept, isRead, onOpen }: TodayConceptRowProps) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex min-h-11 w-full items-center justify-between gap-3 py-2 text-left underline-offset-4 hover:underline"
    >
      <span className={`min-w-0 ${isRead ? 'text-ink-sub' : ''}`}>{concept.title}</span>
      {isRead && (
        <>
          <span className="sr-only">읽음</span>
          <TodayIcon name="check" className="size-5 text-accent" />
        </>
      )}
    </button>
  )
}
