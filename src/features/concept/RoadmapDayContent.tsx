import type { RoadmapDay } from '../../lib/roadmap'
import type { Concept } from '../../lib/types'
import { TodayIcon } from './TodayIcon'

interface RoadmapDayContentProps {
  day: RoadmapDay
  /** 그날의 개념 (순서대로) */
  concepts: Concept[]
  readIds: string[]
  onOpen: (id: string) => void
}

/** 로드맵에서 고른 하루의 내용. 개념 제목을 누르면 그 개념을 연다 */
export function RoadmapDayContent({ day, concepts, readIds, onOpen }: RoadmapDayContentProps) {
  if (day.kind === 'recap') {
    return (
      <p className="py-2 text-ink-sub tabular-nums">
        이번 주 개념 {day.conceptIds.length}개에서 문제 풀기
      </p>
    )
  }
  return (
    <ul aria-label={`${day.day}일째 개념`}>
      {concepts.map((concept) => (
        <li key={concept.id}>
          <button
            type="button"
            data-concept-id={concept.id}
            onClick={() => onOpen(concept.id)}
            className="flex min-h-11 w-full items-center justify-between gap-3 py-2 text-left underline-offset-4 hover:underline"
          >
            <span className="min-w-0">{concept.title}</span>
            {readIds.includes(concept.id) && (
              <span className="shrink-0 text-accent">
                <TodayIcon name="check" />
                <span className="sr-only">읽음</span>
              </span>
            )}
          </button>
        </li>
      ))}
    </ul>
  )
}
