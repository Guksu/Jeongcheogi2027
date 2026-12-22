import { useEffect, useRef } from 'react'
import { Columns } from '../../components/Columns'
import { PageHeader } from '../../components/PageHeader'
import { Surface } from '../../components/Surface'
import { groupByWeek } from '../../lib/roadmap'
import type { RoadmapDay, RoadmapStatus } from '../../lib/roadmap'
import type { Progress } from '../../lib/storage'
import type { Concept } from '../../lib/types'
import { RoadmapProgress } from './RoadmapProgress'
import { RoadmapWeekSection } from './RoadmapWeekSection'
import type { NowLabel } from './roadmapText'

interface RoadmapScreenProps {
  days: RoadmapDay[]
  status: RoadmapStatus
  concepts: Concept[]
  progress: Progress
  nowLabel: NowLabel
  /** 펼쳐 둔 주차 */
  openWeeks: number[]
  onToggleWeek: (week: number) => void
  onOpen: (id: string) => void
  /** 읽기 화면에서 돌아왔을 때 포커스를 옮길 개념. 길잡이로 들어왔으면 null */
  returnToId: string | null
}

/** 로드맵 전체. 지금 하는 주만 펼쳐 두고, 펼친 주에서도 고른 하루의 내용만 보여 준다 */
export function RoadmapScreen({
  days,
  status,
  concepts,
  progress,
  nowLabel,
  openWeeks,
  onToggleWeek,
  onOpen,
  returnToId,
}: RoadmapScreenProps) {
  const titleRef = useRef<HTMLHeadingElement>(null)
  const listRef = useRef<HTMLOListElement>(null)
  const returnToIdAtMount = useRef(returnToId)

  // 읽던 줄로 돌아간다. 그 줄이 접혀 있거나 길잡이로 들어왔으면 제목으로 간다
  useEffect(() => {
    const id = returnToIdAtMount.current
    const row =
      id === null
        ? null
        : listRef.current?.querySelector<HTMLElement>(`[data-concept-id="${CSS.escape(id)}"]`)
    if (row) {
      row.focus({ preventScroll: true })
      row.scrollIntoView({ block: 'center', behavior: 'instant' })
    } else {
      titleRef.current?.focus({ preventScroll: true })
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  }, [])

  const summary = (
    <Surface className="lg:p-5!">
      <RoadmapProgress status={status} />
    </Surface>
  )

  return (
    <Columns aside={summary} asideNarrow="hide">
      <PageHeader title="로드맵" titleRef={titleRef} />
      {/* 넓은 화면에서는 같은 요약이 오른쪽 칸에 보인다 */}
      <div className="mb-3 lg:hidden">{summary}</div>
      <Surface className="py-2! lg:py-3!">
        <ol ref={listRef} className="divide-y divide-line">
          {groupByWeek(days).map((week) => (
            <RoadmapWeekSection
              key={week.week}
              week={week}
              concepts={concepts}
              progress={progress}
              status={status}
              nowLabel={nowLabel}
              open={openWeeks.includes(week.week)}
              onToggle={() => onToggleWeek(week.week)}
              onOpen={onOpen}
              returnToId={returnToId}
            />
          ))}
        </ol>
      </Surface>
    </Columns>
  )
}
