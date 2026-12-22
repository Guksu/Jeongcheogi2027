import { useId, useState } from 'react'
import { findConcept } from '../../lib/concepts'
import { subjectName } from '../../lib/examConfig'
import type { RoadmapStatus, RoadmapWeek } from '../../lib/roadmap'
import type { Progress } from '../../lib/storage'
import type { Concept } from '../../lib/types'
import { FoldRow } from './FoldRow'
import { RoadmapDayContent } from './RoadmapDayContent'
import { RoadmapDayPicker } from './RoadmapDayPicker'
import { TodayIcon } from './TodayIcon'
import { dayState } from './roadmapText'
import type { NowLabel } from './roadmapText'

interface RoadmapWeekSectionProps {
  week: RoadmapWeek
  concepts: Concept[]
  progress: Progress
  status: RoadmapStatus
  nowLabel: NowLabel
  open: boolean
  onToggle: () => void
  onOpen: (id: string) => void
  /** 읽고 돌아온 개념. 이 주에 있으면 그날을 골라 둔 채로 시작한다 */
  returnToId: string | null
}

/** 처음 골라 둘 날: 읽고 돌아온 개념의 날 → 지금 할 날 → 첫날 */
function firstPick(week: RoadmapWeek, status: RoadmapStatus, returnToId: string | null) {
  const returned = week.days.find(
    (day) => day.kind === 'learn' && returnToId !== null && day.conceptIds.includes(returnToId),
  )
  const current = week.days.find((day) => day.day === status.current?.day)
  return (returned ?? current ?? week.days[0])?.day ?? 0
}

/** 로드맵의 한 주. 누르면 날짜 칸과 고른 하루의 내용이 펼쳐진다 */
export function RoadmapWeekSection({
  week,
  concepts,
  progress,
  status,
  nowLabel,
  open,
  onToggle,
  onOpen,
  returnToId,
}: RoadmapWeekSectionProps) {
  const contentId = useId()
  const [picked, setPicked] = useState(() => firstPick(week, status, returnToId))

  const days = week.days.map((day) => ({ day, state: dayState(day, progress, status) }))
  const done = days.filter(({ state }) => state === 'done').length
  const allDone = done === days.length
  const isNow = status.current?.week === week.week
  const conceptsOf = (ids: string[]) =>
    ids.map((id) => findConcept(concepts, id)).filter((concept) => concept !== null)
  const pickedDay = week.days.find((day) => day.day === picked)

  const subjects = [
    ...new Set(conceptsOf(week.days.flatMap((day) => day.conceptIds)).map((c) => c.subject)),
  ]

  return (
    <li aria-current={isNow ? 'step' : undefined}>
      <FoldRow
        open={open}
        controls={contentId}
        onToggle={onToggle}
        mark={
          <span
            aria-hidden="true"
            className={`flex size-8 shrink-0 items-center justify-center rounded-full text-sub font-semibold tabular-nums ${
              allDone
                ? 'bg-accent-soft text-accent'
                : isNow
                  ? 'bg-accent text-white'
                  : 'bg-fill text-ink-sub'
            }`}
          >
            {allDone ? <TodayIcon name="check" /> : week.week}
          </span>
        }
        title={`${week.week}주차`}
        aside={
          done === 0 && !isNow ? (
            <span className="text-ink-mute">{subjects.map((id) => subjectName(id)).join(' · ')}</span>
          ) : (
            <>
              <span className="sr-only">끝낸 날 </span>
              {done} / {days.length}
            </>
          )
        }
      />
      {open && (
        <div id={contentId} className="pb-4">
          <RoadmapDayPicker
            days={days}
            selected={picked}
            nowLabel={nowLabel}
            onSelect={setPicked}
          />
          {pickedDay && (
            <div className="mt-2">
              <RoadmapDayContent
                day={pickedDay}
                concepts={conceptsOf(pickedDay.conceptIds)}
                readIds={progress.readConceptIds}
                onOpen={onOpen}
              />
            </div>
          )}
        </div>
      )}
    </li>
  )
}
