import { isDayDone } from '../../lib/roadmap'
import type { DayPlan, RoadmapDay, RoadmapStatus } from '../../lib/roadmap'
import type { Progress } from '../../lib/storage'

/** 'YYYY-MM-DD' → "2월 9일" */
export function formatMonthDay(key: string): string {
  const [, month, day] = key.split('-')
  return `${Number(month)}월 ${Number(day)}일`
}

/** "18일째 · 복습 12 · 개념 3 · 문제 8 · 약 61분". 없는 묶음은 뺀다 */
export function planSummary(plan: DayPlan, minutes: number): string {
  const counts = [
    { name: '복습', count: plan.reviewIds.length },
    { name: '개념', count: plan.newIds.length },
    { name: '문제', count: plan.quiz.length },
  ]
    .filter((part) => part.count > 0)
    .map((part) => `${part.name} ${part.count}`)
  return [
    `${plan.day.day}일째`,
    ...(plan.day.kind === 'recap' ? ['정리하는 날'] : []),
    ...counts,
    ...(minutes > 0 ? [`약 ${minutes}분`] : []),
  ].join(' · ')
}

/** done: 끝낸 날 / now: 지금 할 차례 / left: 남은 날 */
export type DayState = 'done' | 'now' | 'left'

export function dayState(day: RoadmapDay, progress: Progress, status: RoadmapStatus): DayState {
  if (isDayDone(progress, day.day)) return 'done'
  return status.current?.day === day.day ? 'now' : 'left'
}

/** 지금 할 차례인 날의 이름. 오늘 분량을 끝냈으면 그날은 오늘 할 것이 아니다 */
export type NowLabel = '오늘' | '다음'

export function dayStateLabel(state: DayState, nowLabel: NowLabel): string {
  return { done: '끝냄', now: nowLabel, left: '아직' }[state]
}
