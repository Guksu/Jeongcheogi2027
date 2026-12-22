import type { ReactNode } from 'react'
import { BottomBar } from '../../components/BottomBar'
import { Button } from '../../components/Button'
import { Columns } from '../../components/Columns'
import { PageHeader } from '../../components/PageHeader'
import { findConcept } from '../../lib/concepts'
import { examConfig } from '../../lib/examConfig'
import { estimateMinutes } from '../../lib/roadmap'
import type { DayPlan } from '../../lib/roadmap'
import type { Concept } from '../../lib/types'
import { TodayConceptRow } from './TodayConceptRow'
import { TodayIcon } from './TodayIcon'
import { TodayReviewTask } from './TodayReviewTask'
import { TodayTask } from './TodayTask'
import { planSummary } from './roadmapText'
import { useArrivalTitle } from './useArrivalTitle'

interface TodayPlanProps {
  plan: DayPlan
  /** 로드맵의 전체 날 수 */
  total: number
  concepts: Concept[]
  /** 읽다가 나온 개념. 없으면 null */
  resumeId: string | null
  /** 로드맵을 처음 시작하는 때인지 (안내를 보여 준다) */
  isStart: boolean
  aside: ReactNode
  focusOnMount: boolean
  onOpen: (id: string) => void
  onReview: (ids: string[]) => void
  onQuiz: (plan: DayPlan) => void
  onComplete: (day: number) => void
}

/** 하루치 할 일. 지금 할 차례 하나만 강조한 버튼으로 둔다 */
export function TodayPlan({
  plan,
  total,
  concepts,
  resumeId,
  isStart,
  aside,
  focusOnMount,
  onOpen,
  onReview,
  onQuiz,
  onComplete,
}: TodayPlanProps) {
  const titleRef = useArrivalTitle(focusOnMount)
  const { day } = plan
  const minutes = estimateMinutes(plan, examConfig)
  const summary = planSummary(plan, minutes.total)
  const hasQuiz = plan.quiz.length > 0
  const unread = plan.unreadIds.length
  const firstUnread = plan.unreadIds[0]

  const closing = hasQuiz
    ? { label: '문제 풀기', run: () => onQuiz(plan) }
    : { label: '오늘 공부 끝내기', run: () => onComplete(day.day) }

  /** 지금 할 차례 */
  const next =
    plan.reviewIds.length > 0
      ? { task: 'review', label: '되살리기 시작', run: () => onReview(plan.reviewIds) }
      : firstUnread !== undefined
        ? {
            task: 'learn',
            label: firstUnread === resumeId ? '이어서 읽기' : '읽기 시작',
            run: () => onOpen(firstUnread),
          }
        : { task: 'closing', ...closing }

  /** 넓은 화면에서는 할 차례인 묶음 안에, 좁은 화면에서는 아래 막대에 놓는다. 한 번에 한쪽만 보인다 */
  function primaryIn(task: string) {
    return (
      next.task === task && (
        <Button variant="primary" className="mt-4 min-w-40 max-lg:hidden" onClick={next.run}>
          {next.label}
        </Button>
      )
    )
  }

  return (
    <>
      <Columns aside={aside}>
        <PageHeader
          eyebrow={
            <span className="tabular-nums">
              {day.week}주차 · {day.day}일째 / {total}일
            </span>
          }
          title="오늘 공부"
          subtitle={summary && <span className="tabular-nums">{summary}</span>}
          titleRef={titleRef}
        />

        {isStart && (
          <div className="mb-6 text-ink-sub">
            <p>하루에 약 1시간씩, {total}일 동안 모든 개념을 순서대로 읽는 로드맵이에요.</p>
            <p className="mt-1">쉰 날이 있으면 남은 날이 그만큼 뒤로 밀려요. 몰아서 하지 않아도 돼요.</p>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3">
          <TodayReviewTask
            left={plan.reviewIds.length}
            done={plan.reviewedToday}
            minutes={minutes.review}
            hint="제목만 보고 뜻을 떠올려요. 건너뛰고 아래부터 해도 돼요."
          >
            {primaryIn('review')}
          </TodayReviewTask>

          {day.kind === 'recap' ? (
            <TodayTask title="정리하는 날이에요">
              <p className="text-ink-sub tabular-nums">
                새 개념 없이 이번 주에 읽은 {day.conceptIds.length}개를 섞어 풀어요
              </p>
            </TodayTask>
          ) : (
            <TodayTask
              title="새 개념"
              aside={`읽음 ${plan.newIds.length - unread} / ${plan.newIds.length}`}
            >
              <ul className="-mb-3 divide-y divide-line">
                {plan.newIds.map((id) => {
                  const concept = findConcept(concepts, id)
                  return (
                    concept && (
                      <li key={id}>
                        <TodayConceptRow
                          concept={concept}
                          isRead={!plan.unreadIds.includes(id)}
                          onOpen={() => onOpen(id)}
                        />
                      </li>
                    )
                  )
                })}
              </ul>
              {primaryIn('learn')}
            </TodayTask>
          )}

          <TodayTask
            title={hasQuiz ? '마무리 문제' : '마무리'}
            aside={hasQuiz ? `약 ${minutes.quiz}분` : undefined}
          >
            {plan.canComplete ? (
              <p className="text-ink-sub tabular-nums">
                {hasQuiz
                  ? `${plan.quiz.length}문제를 풀면 오늘 공부가 끝나요`
                  : '오늘은 풀 문제가 없어요. 여기서 끝내면 돼요.'}
              </p>
            ) : (
              <p className="flex items-start gap-2 text-ink-sub tabular-nums">
                <TodayIcon name="lock" className="mt-0.5 size-5 text-ink-mute" />
                <span className="min-w-0">
                  아직 잠겨 있어요. 새 개념 {unread}개를 더 읽으면{' '}
                  {hasQuiz ? `${plan.quiz.length}문제를 풀 수 있어요.` : '오늘 공부를 끝낼 수 있어요.'}
                </span>
              </p>
            )}
            {primaryIn('closing')}
            {plan.canComplete && next.task !== 'closing' && (
              <Button className="mt-4 max-lg:w-full lg:min-w-40" onClick={closing.run}>
                {closing.label}
              </Button>
            )}
          </TodayTask>
        </div>
      </Columns>

      {/* 좁은 화면에서는 옆 칸이 본문 아래로 오므로, 가려지지 않게 그보다 뒤에 둔다 */}
      <div className="lg:hidden">
        <BottomBar>
          <Button variant="primary" className="w-full" onClick={next.run}>
            {next.label}
          </Button>
        </BottomBar>
      </div>
    </>
  )
}
