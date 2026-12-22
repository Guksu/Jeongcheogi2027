import { useState } from 'react'
import type { ReactNode } from 'react'
import { BottomBar } from '../../components/BottomBar'
import { Button } from '../../components/Button'
import { Columns } from '../../components/Columns'
import { PageHeader } from '../../components/PageHeader'
import { Surface } from '../../components/Surface'
import { findConcept } from '../../lib/concepts'
import { examConfig } from '../../lib/examConfig'
import { estimateMinutes } from '../../lib/roadmap'
import type { DayPlan } from '../../lib/roadmap'
import type { Concept } from '../../lib/types'
import { TodayConceptRow } from './TodayConceptRow'
import { TodaySteps } from './TodaySteps'
import { TodayTask } from './TodayTask'
import type { TaskState } from './TodayTask'
import { useArrivalTitle } from './useArrivalTitle'

type TaskId = 'review' | 'learn' | 'closing'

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
  /** 제목 오른쪽 끝의 시험 일정 칩 */
  examChip: ReactNode
  focusOnMount: boolean
  onOpen: (id: string) => void
  onReview: (ids: string[]) => void
  onQuiz: (plan: DayPlan) => void
  onComplete: (day: number) => void
}

/** 하루치 할 일. 할 일마다 한 줄이고, 지금 할 차례 하나만 강조한 버튼으로 둔다 */
export function TodayPlan({
  plan,
  total,
  concepts,
  resumeId,
  isStart,
  aside,
  examChip,
  focusOnMount,
  onOpen,
  onReview,
  onQuiz,
  onComplete,
}: TodayPlanProps) {
  const titleRef = useArrivalTitle(focusOnMount)
  /** 손댄 줄만 적는다. 손대기 전에는 지금 할 차례인 줄만 펼친다 */
  const [toggled, setToggled] = useState<Partial<Record<TaskId, boolean>>>({})

  const { day } = plan
  // 개념은 아직 읽지 않은 것의 시간만 센다
  const minutes = estimateMinutes({ ...plan, newIds: plan.unreadIds }, examConfig)
  const reviewLeft = plan.reviewIds.length
  const hasQuiz = plan.quiz.length > 0
  const firstUnread = plan.unreadIds[0]

  const closing = hasQuiz
    ? { label: '문제 풀기', run: () => onQuiz(plan) }
    : { label: '오늘 공부 끝내기', run: () => onComplete(day.day) }

  /** 지금 할 차례 */
  const next: { task: TaskId; label: string; run: () => void } =
    reviewLeft > 0
      ? { task: 'review', label: '복습하기', run: () => onReview(plan.reviewIds) }
      : firstUnread !== undefined
        ? {
            task: 'learn',
            label: firstUnread === resumeId ? '이어서 읽기' : '읽기 시작',
            run: () => onOpen(firstUnread),
          }
        : { task: 'closing', ...closing }

  const tasks: { id: TaskId; done: boolean; name: string; amount?: ReactNode; panel?: ReactNode }[] =
    []

  // 남은 복습은 늘 지금 할 차례라 아래 막대의 버튼으로 시작한다
  if (reviewLeft > 0 || plan.reviewedToday > 0) {
    tasks.push({
      id: 'review',
      done: reviewLeft === 0,
      name: '복습',
      amount: reviewLeft > 0 ? `${reviewLeft}개 · ${minutes.review}분` : `${plan.reviewedToday}개 끝`,
    })
  }

  if (day.kind === 'learn') {
    tasks.push({
      id: 'learn',
      done: plan.canComplete,
      name: '개념 읽기',
      amount: plan.canComplete ? (
        `${plan.newIds.length}개 끝`
      ) : (
        <>
          <span className="sr-only">읽은 개념 </span>
          {plan.newIds.length - plan.unreadIds.length} / {plan.newIds.length} ·{' '}
          <span className="sr-only">남은 시간 </span>
          {minutes.learn}분
        </>
      ),
      panel: (
        <ul>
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
      ),
    })
  }

  tasks.push({
    id: 'closing',
    done: false,
    name: hasQuiz ? '문제' : '마무리',
    amount: hasQuiz ? `${plan.quiz.length}문제 · ${minutes.quiz}분` : undefined,
    // 복습을 남겨 두고 먼저 할 수 있다
    panel: plan.canComplete && next.task !== 'closing' && (
      <Button onClick={closing.run}>{closing.label}</Button>
    ),
  })

  function stateOf(task: { id: TaskId; done: boolean }): TaskState {
    if (task.done) return 'done'
    if (task.id === next.task) return 'now'
    return task.id === 'closing' && !plan.canComplete ? 'locked' : 'left'
  }

  return (
    <Columns aside={aside} asideNarrow="hide">
      <PageHeader
        title={
          <span className="tabular-nums">
            {day.day}일째{' '}
            <span className="text-body font-medium whitespace-nowrap text-ink-sub">/ {total}일</span>
          </span>
        }
        subtitle={
          day.kind === 'recap'
            ? '정리하는 날'
            : isStart && `하루 1시간쯤, ${total}일이면 모든 개념을 한 번씩 읽어요.`
        }
        action={examChip}
        titleRef={titleRef}
      />

      <TodaySteps steps={tasks.map((task) => task.done)} />

      <Surface className="py-2! lg:py-3!">
        <ol className="divide-y divide-line">
          {tasks.map((task, index) => {
            const open = toggled[task.id] ?? task.id === next.task
            return (
              <TodayTask
                key={task.id}
                order={index + 1}
                state={stateOf(task)}
                name={task.name}
                amount={task.amount}
                open={open}
                onToggle={() => setToggled((current) => ({ ...current, [task.id]: !open }))}
              >
                {task.panel}
              </TodayTask>
            )
          })}
        </ol>
      </Surface>

      <BottomBar>
        <Button variant="primary" className="w-full lg:w-auto lg:min-w-40" onClick={next.run}>
          {next.label}
        </Button>
      </BottomBar>
    </Columns>
  )
}
