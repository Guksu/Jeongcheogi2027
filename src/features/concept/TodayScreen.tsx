import { examConfig } from '../../lib/examConfig'
import { addDays, dueReviewIds, planDay, reviewedTodayCount } from '../../lib/roadmap'
import type { DayPlan, RoadmapDay, RoadmapStatus } from '../../lib/roadmap'
import type { Progress } from '../../lib/storage'
import type { Concept, StudyItem } from '../../lib/types'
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
  const aside = (
    <TodaySide
      days={days}
      progress={progress}
      status={status}
      nowLabel={nowLabel}
      today={today}
      onShowExam={onShowExam}
    />
  )

  if (current === null || (status.finishedToday && !isExtra)) {
    const review = {
      reviewIds: dueReviewIds(concepts, progress, examConfig, today),
      reviewedToday: reviewedTodayCount(progress, today),
      onReview,
    }
    if (current === null) {
      return (
        <TodayAllDone total={status.total} aside={aside} focusOnMount={focusOnMount} {...review} />
      )
    }
    return (
      <TodayFinished
        tomorrow={planDay(current, days, concepts, items, progress, examConfig, addDays(today, 1))}
        concepts={concepts}
        aside={aside}
        focusOnMount={focusOnMount}
        onExtra={onExtra}
        {...review}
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
      aside={aside}
      focusOnMount={focusOnMount}
      onOpen={onOpen}
      onReview={onReview}
      onQuiz={onQuiz}
      onComplete={onComplete}
    />
  )
}
