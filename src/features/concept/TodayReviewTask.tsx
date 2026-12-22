import type { ReactNode } from 'react'
import { TodayIcon } from './TodayIcon'
import { TodayTask } from './TodayTask'

interface TodayReviewTaskProps {
  /** 남은 되살리기 수 */
  left: number
  /** 오늘 이미 되살린 수 */
  done: number
  /** 걸리는 시간 어림(분) */
  minutes?: number
  /** 남은 것이 있을 때 덧붙이는 말 */
  hint?: string
  /** 시작 버튼 */
  children?: ReactNode
}

/** 되살리기 묶음 */
export function TodayReviewTask({ left, done, minutes, hint, children }: TodayReviewTaskProps) {
  return (
    <TodayTask title="되살리기" aside={left > 0 && minutes ? `약 ${minutes}분` : undefined}>
      {left > 0 ? (
        <>
          <p className="tabular-nums">
            {left}개를 떠올려요{done > 0 && ` (오늘 ${done}개 끝냄)`}
          </p>
          {hint && <p className="mt-1 text-sub text-ink-sub">{hint}</p>}
        </>
      ) : done > 0 ? (
        <p className="flex items-center gap-1 font-semibold text-accent tabular-nums">
          <TodayIcon name="check" />
          끝냈어요({done}개)
        </p>
      ) : (
        <p className="text-ink-sub">오늘은 되살릴 개념이 없어요</p>
      )}
      {children}
    </TodayTask>
  )
}
