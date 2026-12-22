import { useEffect } from 'react'
import type { RefObject } from 'react'

/** 방향키를 스스로 쓰는 곳에 포커스가 있는지 */
function usesArrows(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable || target.closest('input, textarea, select')) return true
  const code = target.closest('pre')
  return code !== null && code.scrollWidth > code.clientWidth
}

/** 왼쪽·오른쪽 방향키로 장을 넘긴다. 이 화면이 든 탭을 보고 있을 때만 받는다 */
export function usePageKeys(
  rootRef: RefObject<HTMLElement | null>,
  onTurn: (by: 1 | -1) => void,
): void {
  // 포커스가 버튼이나 제목을 떠나 있어도 넘길 수 있게 창 전체에서 듣는다
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      if (event.defaultPrevented || event.isComposing) return
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
      // 다른 탭을 볼 때도 이 화면은 숨은 채로 남아 있다
      if (!rootRef.current || rootRef.current.closest('[hidden]')) return
      if (usesArrows(event.target)) return
      event.preventDefault()
      onTurn(event.key === 'ArrowRight' ? 1 : -1)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  })
}
