import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'

/**
 * 긴 목록을 일부만 보여 주고 더 펼친다.
 * 펼치면 버튼이 밀려나거나 사라지므로 새로 나온 첫 항목으로 포커스를 옮긴다. 항목에는 tabIndex={-1}을 준다.
 */
export function useShowMore<T extends HTMLElement>(initial: number, step: number) {
  const listRef = useRef<T>(null)
  const [limit, setLimit] = useState(initial)

  function showMore() {
    flushSync(() => setLimit(limit + step))
    const next = listRef.current?.children[limit]
    if (next instanceof HTMLElement) next.focus()
  }

  return { listRef, limit, showMore, reset: () => setLimit(initial) }
}
