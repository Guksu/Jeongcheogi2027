import { useEffect, useRef } from 'react'

/** 화면 단계가 바뀔 때 새 화면의 제목으로 포커스를 옮긴다. 제목에는 tabIndex={-1}을 준다 */
export function useFocusOnMount<T extends HTMLElement>(enabled = true) {
  const ref = useRef<T>(null)
  const enabledAtMount = useRef(enabled)

  useEffect(() => {
    if (enabledAtMount.current) ref.current?.focus()
  }, [])

  return ref
}
