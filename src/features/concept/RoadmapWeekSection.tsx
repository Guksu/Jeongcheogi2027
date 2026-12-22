import { useId } from 'react'
import { Surface } from '../../components/Surface'
import { findConcept } from '../../lib/concepts'
import { subjectName } from '../../lib/examConfig'
import type { RoadmapStatus, RoadmapWeek } from '../../lib/roadmap'
import type { Progress } from '../../lib/storage'
import type { Concept } from '../../lib/types'
import { RoadmapDayRow } from './RoadmapDayRow'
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
}

/** 로드맵의 한 주. 머리를 누르면 날마다의 줄이 펼쳐진다 */
export function RoadmapWeekSection({
  week,
  concepts,
  progress,
  status,
  nowLabel,
  open,
  onToggle,
  onOpen,
}: RoadmapWeekSectionProps) {
  const listId = useId()
  const rows = week.days.map((day) => ({
    day,
    state: dayState(day, progress, status),
    concepts: day.conceptIds
      .map((id) => findConcept(concepts, id))
      .filter((concept) => concept !== null),
  }))
  const subjects = [...new Set(rows.flatMap((row) => row.concepts.map((c) => c.subject)))]
  const done = rows.filter((row) => row.state === 'done').length

  return (
    <Surface>
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          onClick={onToggle}
          className="flex min-h-11 w-full items-center justify-between gap-4 text-left"
        >
          <span className="min-w-0">
            <span className="block text-title-4 font-bold">{week.week}주차</span>
            <span className="mt-1 block text-sub text-ink-sub">
              {subjects.map((id) => subjectName(id)).join(' · ')}
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-1 text-sub text-ink-sub">
            <span className="tabular-nums">
              <span className="sr-only">끝낸 날 </span>
              {done} / {week.days.length}일
            </span>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className={`size-5 text-ink-mute ${open ? 'rotate-180' : ''}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </span>
        </button>
      </h3>

      {open && (
        <ol id={listId} className="mt-4 -mb-3 divide-y divide-line">
          {rows.map((row) => (
            <RoadmapDayRow
              key={row.day.day}
              day={row.day}
              concepts={row.concepts}
              readIds={progress.readConceptIds}
              state={row.state}
              nowLabel={nowLabel}
              onOpen={onOpen}
            />
          ))}
        </ol>
      )}
    </Surface>
  )
}
