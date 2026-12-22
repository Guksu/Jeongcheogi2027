import { useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

interface BottomBarProps {
  children: ReactNode
  /** 버튼을 담는 안쪽 칸에 붙인다 */
  className?: string
}

/**
 * 화면 아래에 고정한 행동 막대. 화면 내용의 맨 끝에 둔다.
 * 높이가 낮은 화면(가로로 든 휴대폰)에서는 내용을 가리지 않게 고정을 푼다.
 * 넓은 화면(lg 이상)에서도 고정하지 않고 놓인 자리에 그대로 둔다. 버튼의 폭과 정렬은 className으로 정한다.
 */
export function BottomBar({ children, className = '' }: BottomBarProps) {
  const barRef = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState(0)

  // 버튼 수와 글자 크기에 따라 높이가 달라지므로 재서 같은 높이의 빈 자리를 둔다
  useLayoutEffect(() => {
    const bar = barRef.current
    if (!bar) return
    // 다른 탭을 보는 동안에는 높이가 0으로 재어진다. 그 값을 쓰면 돌아왔을 때 빈 자리가 사라져 스크롤이 어긋난다
    const measure = () => {
      if (bar.offsetHeight > 0) setHeight(bar.offsetHeight)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(bar)
    return () => observer.disconnect()
  }, [])

  return (
    <>
      <div aria-hidden="true" className="low:hidden lg:hidden" style={{ height }} />
      {/* 탭 줄이 아래에 있으면 그 위에 올린다. 그때 안전 영역은 탭 줄이 이미 비워 두었다 */}
      <div
        ref={barRef}
        data-bottom-bar
        className="fixed inset-x-0 bottom-(--tab-bar,0px) z-20 border-t border-line bg-surface pt-3 pb-[max(0.75rem,calc(env(safe-area-inset-bottom)-var(--tab-bar,0px)))] low:static low:mt-6 low:border-t-0 low:bg-transparent lg:static lg:mt-6 lg:border-t-0 lg:bg-transparent lg:p-0"
      >
        <div className="mx-auto max-w-3xl px-page low:px-0 lg:max-w-none lg:px-0">
          <div className={className}>{children}</div>
        </div>
      </div>
    </>
  )
}
