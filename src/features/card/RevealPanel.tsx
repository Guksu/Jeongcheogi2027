import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'

/**
 * 펼쳐진 내용 한 덩어리. 펼칠 때만 화면에 넣는다.
 * 고정된 아래 버튼 막대 뒤로 숨는 만큼만 페이지를 올린다. 이미 다 보이면 움직이지 않는다.
 */
export function RevealPanel({ id, children }: { id: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    ref.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }, [])

  return (
    // 카드의 막대는 버튼이 두 줄이라 공통 scroll-padding보다 높다. 모자란 만큼 더 비운다
    <div
      ref={ref}
      id={id}
      className="mt-4 scroll-mb-12 rounded-xl bg-fill p-4 low:scroll-mb-4"
    >
      {children}
    </div>
  )
}
