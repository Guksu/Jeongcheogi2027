import type { ReactNode } from 'react'
import { TodayIcon } from './TodayIcon'

/** 끝낸 뒤 화면의 제목 글. 앞에 체크를 붙인다 */
export function TodayDoneTitle({ children }: { children: ReactNode }) {
  return (
    <span className="flex items-center gap-2 tabular-nums">
      <TodayIcon name="check" className="size-7 text-accent" />
      <span className="min-w-0">{children}</span>
    </span>
  )
}
