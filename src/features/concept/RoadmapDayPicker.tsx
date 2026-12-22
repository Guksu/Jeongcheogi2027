import type { RoadmapDay } from '../../lib/roadmap'
import { TodayIcon } from './TodayIcon'
import { dayStateLabel } from './roadmapText'
import type { DayState, NowLabel } from './roadmapText'

interface RoadmapDayPickerProps {
  days: { day: RoadmapDay; state: DayState }[]
  /** 고른 날 번호 */
  selected: number
  nowLabel: NowLabel
  onSelect: (day: number) => void
}

/** 한 주의 날짜 칸. 누른 날의 내용이 아래에 보인다 */
export function RoadmapDayPicker({ days, selected, nowLabel, onSelect }: RoadmapDayPickerProps) {
  return (
    <ol className="grid grid-cols-7 gap-1">
      {days.map(({ day, state }) => {
        const recap = day.kind === 'recap'
        const picked = day.day === selected
        return (
          <li key={day.day}>
            <button
              type="button"
              aria-pressed={picked}
              aria-current={state === 'now' ? 'step' : undefined}
              onClick={() => onSelect(day.day)}
              className={`w-full rounded-xl border-2 py-2 text-center ${
                picked ? 'border-accent' : 'border-transparent'
              } ${state === 'now' ? 'bg-accent-soft text-accent' : picked ? 'text-ink' : 'text-ink-sub'}`}
            >
              <span className="sr-only">
                {day.day}일째, {dayStateLabel(state, nowLabel)}
                {recap && ', 정리하는 날'}
              </span>
              <span
                aria-hidden="true"
                className={`block text-sub tabular-nums ${picked || state === 'now' ? 'font-bold' : ''}`}
              >
                {day.day}
              </span>
              <span
                aria-hidden="true"
                className="flex h-5 items-center justify-center text-caption whitespace-nowrap"
              >
                {state === 'done' ? (
                  <TodayIcon name="check" className="size-4 text-accent" />
                ) : state === 'now' ? (
                  <span className="font-semibold">{nowLabel}</span>
                ) : (
                  recap && '정리'
                )}
              </span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}
