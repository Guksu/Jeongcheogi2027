import type { RoadmapDay } from '../../lib/roadmap'
import type { Concept } from '../../lib/types'
import { TodayIcon } from './TodayIcon'
import { dayStateLabel } from './roadmapText'
import type { DayState, NowLabel } from './roadmapText'

interface RoadmapDayRowProps {
  day: RoadmapDay
  /** 그날의 개념 (순서대로) */
  concepts: Concept[]
  readIds: string[]
  state: DayState
  nowLabel: NowLabel
  onOpen: (id: string) => void
}

const STATE_COLOR = {
  done: 'text-accent',
  now: 'text-accent',
  left: 'text-ink-mute',
}

/** 로드맵의 하루. 좁은 화면에서는 개념 제목을 날 번호 아래에 놓는다 */
export function RoadmapDayRow({
  day,
  concepts,
  readIds,
  state,
  nowLabel,
  onOpen,
}: RoadmapDayRowProps) {
  return (
    <li
      aria-current={state === 'now' ? 'step' : undefined}
      className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 py-3 lg:grid-cols-[5rem_minmax(0,1fr)_auto]"
    >
      <p className={`py-2 tabular-nums ${state === 'now' ? 'font-bold' : 'font-semibold'}`}>
        {day.day}일째
      </p>
      <p
        className={`flex items-center gap-1 self-start py-2 text-sub font-semibold lg:order-last ${STATE_COLOR[state]}`}
      >
        {state === 'done' && <TodayIcon name="check" />}
        {dayStateLabel(state, nowLabel)}
      </p>
      <div className="col-span-2 min-w-0 lg:col-span-1">
        {day.kind === 'recap' ? (
          <p className="py-2 text-ink-sub tabular-nums">
            정리하는 날 · 이번 주 개념 {day.conceptIds.length}개 문제 풀기
          </p>
        ) : (
          <ul>
            {concepts.map((concept) => (
              <li key={concept.id}>
                <button
                  type="button"
                  data-concept-id={concept.id}
                  onClick={() => onOpen(concept.id)}
                  className="flex min-h-11 w-full items-center gap-2 py-2 text-left underline-offset-4 hover:underline"
                >
                  <span className="min-w-0">{concept.title}</span>
                  {/* 끝낸 날은 모두 읽은 것이라 줄마다 되풀이하지 않는다 */}
                  {state !== 'done' && readIds.includes(concept.id) && (
                    <span className="flex shrink-0 items-center gap-1 text-sub font-semibold text-accent">
                      <TodayIcon name="check" className="size-4" />
                      읽음
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  )
}
