import type { ReactNode } from 'react'
import { TodayIcon } from './TodayIcon'
import { TodayTask } from './TodayTask'

interface TodayReviewTaskProps {
  /** 남은 복습 수 */
  left: number
  /** 오늘 이미 복습한 수 */
  done: number
  /** 걸리는 시간 어림(분) */
  minutes?: number
  /** 남은 것이 있을 때 덧붙이는 말 */
  hint?: string
  /** 시작 버튼 */
  children?: ReactNode
}

/** 복습 묶음 */
export function TodayReviewTask({ left, done, minutes, hint, children }: TodayReviewTaskProps) {
  return (
    <TodayTask title="복습" aside={left > 0 && minutes ? `${left}개 · 약 ${minutes}분` : undefined}>
      {left > 0 ? (
        <>
          <p className="text-ink-sub tabular-nums">
            {done > 0
              ? `오늘 ${done}개를 복습했어요. ${left}개 남았어요.`
              : `전에 읽은 개념 ${left}개를 다시 볼 차례예요.`}
          </p>
          {hint && <p className="mt-1 text-sub text-ink-sub">{hint}</p>}
        </>
      ) : done > 0 ? (
        <p className="flex items-center gap-1 font-semibold text-accent tabular-nums">
          <TodayIcon name="check" />
          {done}개를 복습했어요
        </p>
      ) : (
        <p className="text-ink-sub">오늘은 복습할 개념이 없어요.</p>
      )}
      {children}
    </TodayTask>
  )
}
