import type { ReactNode } from 'react'
import { Button } from '../../components/Button'
import { Columns } from '../../components/Columns'
import { PageHeader } from '../../components/PageHeader'
import { findConcept } from '../../lib/concepts'
import { examConfig, subjectName } from '../../lib/examConfig'
import { estimateMinutes } from '../../lib/roadmap'
import type { DayPlan } from '../../lib/roadmap'
import type { Concept } from '../../lib/types'
import { TodayReviewTask } from './TodayReviewTask'
import { TodayTask } from './TodayTask'
import { planSummary } from './roadmapText'
import { useArrivalTitle } from './useArrivalTitle'

interface TodayFinishedProps {
  /** 내일 날짜로 짠 다음 날 분량 */
  tomorrow: DayPlan
  concepts: Concept[]
  /** 건너뛰어 남은 되살리기 */
  reviewIds: string[]
  reviewedToday: number
  aside: ReactNode
  focusOnMount: boolean
  onReview: (ids: string[]) => void
  onExtra: () => void
}

/** 오늘 분량을 끝낸 뒤의 화면 */
export function TodayFinished({
  tomorrow,
  concepts,
  reviewIds,
  reviewedToday,
  aside,
  focusOnMount,
  onReview,
  onExtra,
}: TodayFinishedProps) {
  const titleRef = useArrivalTitle(focusOnMount)
  const { day } = tomorrow

  return (
    <Columns aside={aside}>
      <PageHeader
        title="오늘 공부를 끝냈어요"
        subtitle="내일 이어서 하면 돼요"
        titleRef={titleRef}
      />
      <div className="grid grid-cols-1 gap-3">
        {reviewIds.length > 0 && (
          <TodayReviewTask left={reviewIds.length} done={reviewedToday}>
            <Button
              className="mt-4 max-lg:w-full lg:min-w-40"
              onClick={() => onReview(reviewIds)}
            >
              되살리기 시작
            </Button>
          </TodayReviewTask>
        )}
        <TodayTask title="내일 할 것" aside={`${day.week}주차 · ${day.day}일째`}>
          <p className="text-sub text-ink-sub tabular-nums">
            {planSummary(tomorrow, estimateMinutes(tomorrow, examConfig).total)}
          </p>
          {day.kind === 'recap' ? (
            <p className="mt-3 tabular-nums">
              정리하는 날이에요. 새 개념 없이 이번 주에 읽은 {day.conceptIds.length}개를 섞어 풀어요.
            </p>
          ) : (
            <ul className="mt-3 grid grid-cols-1 gap-3">
              {tomorrow.newIds.map((id) => {
                const concept = findConcept(concepts, id)
                return (
                  concept && (
                    <li key={id}>
                      <p className="font-semibold">{concept.title}</p>
                      <p className="mt-0.5 text-caption text-ink-mute">
                        {subjectName(concept.subject)}
                      </p>
                    </li>
                  )
                )
              })}
            </ul>
          )}
          <Button className="mt-4 max-lg:w-full lg:min-w-40" onClick={onExtra}>
            하루 더 하기
          </Button>
        </TodayTask>
      </div>
    </Columns>
  )
}
