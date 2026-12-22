import { useEffect, useRef } from 'react'

/** 화면이 바뀌어 들어왔으면 맨 위로 올리고 제목에 포커스를 둔다. 앱을 처음 열었을 때는 그대로 둔다 */
export function useArrivalTitle(enabled: boolean) {
  const ref = useRef<HTMLHeadingElement>(null)
  const enabledAtMount = useRef(enabled)

  useEffect(() => {
    const title = ref.current
    // 다른 탭을 보는 동안 날짜가 바뀌어 새로 그려진 것이면 그 탭의 스크롤을 건드리지 않는다
    if (!enabledAtMount.current || !title || title.getClientRects().length === 0) return
    title.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  return ref
}
