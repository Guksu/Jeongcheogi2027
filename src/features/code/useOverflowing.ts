import { useLayoutEffect, useState } from 'react'
import type { RefObject } from 'react'

/** 내용이 상자보다 커서 스크롤되는지. 스크롤될 때만 키보드 포커스를 받게 하려고 쓴다 */
export function useOverflowing(ref: RefObject<HTMLElement | null>, content: unknown): boolean {
  const [overflowing, setOverflowing] = useState(false)

  useLayoutEffect(() => {
    const box = ref.current
    if (!box) return
    const measure = () =>
      setOverflowing(
        box.scrollWidth > box.clientWidth + 1 || box.scrollHeight > box.clientHeight + 1,
      )
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(box)
    return () => observer.disconnect()
  }, [ref, content])

  return overflowing
}
