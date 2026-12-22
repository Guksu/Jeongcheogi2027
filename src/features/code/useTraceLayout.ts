import { useEffect, useLayoutEffect, useRef } from 'react'

/**
 * 문제 머리(목록 줄 + 지문)와 조작 막대의 실제 높이를 재서 --head, --bar로 알린다.
 * 코드 상자가 그 둘 사이에 들어가야 지금 줄이 막대 뒤로 숨지 않는다.
 * 문제를 열면 이 화면의 맨 위가 보이도록 페이지도 맞춘다.
 */
export function useTraceLayout() {
  const rootRef = useRef<HTMLElement>(null)
  const navRef = useRef<HTMLDivElement>(null)
  const promptRef = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const root = rootRef.current
    const nav = navRef.current
    const prompt = promptRef.current
    const bar = barRef.current
    if (!root || !nav || !prompt || !bar) return

    function measure() {
      // 숨겨진 동안에는 높이가 0이므로 앞서 잰 값을 그대로 둔다
      if (nav?.offsetHeight && prompt?.offsetHeight) {
        root?.style.setProperty('--head', `${nav.offsetHeight + prompt.offsetHeight}px`)
      }
      if (bar?.offsetHeight) root?.style.setProperty('--bar', `${bar.offsetHeight}px`)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(nav)
    observer.observe(prompt)
    observer.observe(bar)
    return () => observer.disconnect()
  }, [])

  // 제목으로 포커스를 옮긴 다음에 불러야 한다. 부드러운 스크롤은 쓰지 않는다.
  // 이 효과는 useImmersive가 앱 머리를 숨기기 전에 돌 수 있어, 숨긴 뒤의 자리로 맞추려고 그리기 직전까지 미룬다
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      rootRef.current?.scrollIntoView({ block: 'start', behavior: 'instant' })
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  return { rootRef, navRef, promptRef, barRef }
}
