import type { ReactNode } from 'react'
import { BottomBar } from '../../components/BottomBar'
import { Button } from '../../components/Button'
import { Columns } from '../../components/Columns'
import { PageHeader } from '../../components/PageHeader'
import { Surface } from '../../components/Surface'
import { examConfig } from '../../lib/examConfig'
import { estimateMinutes } from '../../lib/roadmap'
import type { DayPlan } from '../../lib/roadmap'
import { TodayDoneTitle } from './TodayDoneTitle'
import { TodayReviewTask } from './TodayReviewTask'
import { planSummary } from './roadmapText'
import { useArrivalTitle } from './useArrivalTitle'

interface TodayFinishedProps {
  /** 오늘 끝낸 날 번호 */
  finishedDay: number
  /** 내일 날짜로 짠 다음 날 분량 */
  tomorrow: DayPlan
  /** 건너뛰어 남은 복습 */
  reviewIds: string[]
  aside: ReactNode
  /** 제목 오른쪽 끝의 시험 일정 칩 */
  examChip: ReactNode
  focusOnMount: boolean
  onReview: (ids: string[]) => void
  onExtra: () => void
}

/** 오늘 분량을 끝낸 뒤의 화면 */
export function TodayFinished({
  finishedDay,
  tomorrow,
  reviewIds,
  aside,
  examChip,
  focusOnMount,
  onReview,
  onExtra,
}: TodayFinishedProps) {
  const titleRef = useArrivalTitle(focusOnMount)
  const hasReview = reviewIds.length > 0

  return (
    <Columns aside={aside} asideNarrow="hide">
      <PageHeader
        title={<TodayDoneTitle>{finishedDay}일째 끝</TodayDoneTitle>}
        action={examChip}
        titleRef={titleRef}
      />
      <Surface className="divide-y divide-line py-2! lg:py-3!">
        {hasReview && <TodayReviewTask left={reviewIds.length} />}
        <div className="py-3 lg:flex lg:items-center lg:justify-between lg:gap-4">
          <div className="min-w-0">
            <p className="font-bold">내일</p>
            <p className="mt-1 text-sub text-ink-sub tabular-nums">
              {planSummary(tomorrow, estimateMinutes(tomorrow, examConfig).total)}
            </p>
          </div>
          <Button className="shrink-0 max-lg:mt-4 max-lg:w-full" onClick={onExtra}>
            내일 것 미리 하기
          </Button>
        </div>
      </Surface>
      {hasReview && (
        <BottomBar>
          <Button
            variant="primary"
            className="w-full lg:w-auto lg:min-w-40"
            onClick={() => onReview(reviewIds)}
          >
            복습하기
          </Button>
        </BottomBar>
      )}
    </Columns>
  )
}
