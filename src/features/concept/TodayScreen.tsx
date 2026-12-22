import { examConfig } from '../../lib/examConfig'
import { addDays, dueReviewIds, planDay } from '../../lib/roadmap'
import type { DayPlan, RoadmapDay, RoadmapStatus } from '../../lib/roadmap'
import type { Progress } from '../../lib/storage'
import type { Concept, StudyItem } from '../../lib/types'
import { ExamNextCard } from './ExamNextCard'
import { TodayAllDone } from './TodayAllDone'
import { TodayFinished } from './TodayFinished'
import { TodayPlan } from './TodayPlan'
import { TodaySide } from './TodaySide'
import type { NowLabel } from './roadmapText'

interface TodayScreenProps {
  days: RoadmapDay[]
  status: RoadmapStatus
  concepts: Concept[]
  items: StudyItem[]
  progress: Progress
  today: string
  /** 오늘 분량을 끝낸 뒤 '내일 것 미리 하기'를 골랐는지 */
  isExtra: boolean
  nowLabel: NowLabel
  /** 읽다가 나온 개념. 없으면 null */
  resumeId: string | null
  /** 다른 화면에서 왔으면 제목으로 포커스를 옮긴다 */
  focusOnMount: boolean
  onOpen: (id: string) => void
  onReview: (ids: string[]) => void
  onQuiz: (plan: DayPlan) => void
  onComplete: (day: number) => void
  onExtra: () => void
  onShowExam: () => void
}

/** 오늘 공부. 할 일이 남았는지, 오늘 것을 끝냈는지, 로드맵을 다 끝냈는지에 따라 화면을 고른다 */
export function TodayScreen({
  days,
  status,
  concepts,
  items,
  progress,
  today,
  isExtra,
  nowLabel,
  resumeId,
  focusOnMount,
  onOpen,
  onReview,
  onQuiz,
  onComplete,
  onExtra,
  onShowExam,
}: TodayScreenProps) {
  const { current } = status
  const shared = {
    aside: <TodaySide days={days} progress={progress} status={status} nowLabel={nowLabel} />,
    examChip: <ExamNextCard today={today} onShow={onShowExam} />,
    focusOnMount,
    onReview,
  }

  if (current === null || (status.finishedToday && !isExtra)) {
    const reviewIds = dueReviewIds(concepts, progress, examConfig, today)
    if (current === null) {
      return <TodayAllDone total={status.total} reviewIds={reviewIds} {...shared} />
    }
    return (
      <TodayFinished
        // 날은 앞에서부터 차례로 끝내므로 다음 날의 바로 앞이 오늘 끝낸 날이다
        finishedDay={current.day - 1}
        tomorrow={planDay(current, days, concepts, items, progress, examConfig, addDays(today, 1))}
        reviewIds={reviewIds}
        onExtra={onExtra}
        {...shared}
      />
    )
  }

  const plan = planDay(current, days, concepts, items, progress, examConfig, today)
  return (
    <TodayPlan
      plan={plan}
      total={status.total}
      concepts={concepts}
      resumeId={resumeId}
      isStart={
        current.day === 1 &&
        status.doneCount === 0 &&
        plan.reviewedToday === 0 &&
        plan.unreadIds.length === plan.newIds.length
      }
      onOpen={onOpen}
      onQuiz={onQuiz}
      onComplete={onComplete}
      {...shared}
    />
  )
}
