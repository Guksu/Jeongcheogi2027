import { useLayoutEffect, useRef } from 'react'
import { keepVisibleY } from './keepVisible'

interface CodeBlockProps {
  code: string[]
  /** 지금 실행 줄 (1부터). 시작 전이면 null */
  activeLine: number | null
  label: string
}

/**
 * 줄 번호가 붙은 코드. 긴 코드와 긴 줄은 이 상자 안에서만 스크롤한다.
 * 문제 머리 바로 아래에 붙어 한 면처럼 보인다. 높이는 문제 머리(--head)와 조작 막대(--bar) 사이에 들어가는 만큼만 쓴다.
 * 넓은 화면에서는 조작 막대가 옆 칸에 있어(--bar 0) 화면 아래 끝까지 쓴다.
 */
export function CodeBlock({ code, activeLine, label }: CodeBlockProps) {
  const boxRef = useRef<HTMLDivElement>(null)
  const activeRef = useRef<HTMLLIElement>(null)

  // 지금 줄과 그 앞뒤 한 줄이 상자 안에 보이게 한다. 처음으로 돌아가면 맨 위로 올린다
  useLayoutEffect(() => {
    const box = boxRef.current
    const active = activeRef.current
    if (!box) return
    if (active) keepVisibleY(box, active, active.offsetHeight)
    else box.scrollTop = 0
  }, [activeLine])

  return (
    <div
      ref={boxRef}
      role="region"
      aria-label={label}
      tabIndex={0}
      className="relative isolate max-h-[max(11rem,calc(100dvh-var(--app-header)-var(--head)-var(--bar)-0.75rem))] overflow-auto rounded-b-2xl border-t border-line bg-surface py-2 font-mono text-sub leading-7 low:max-h-[70dvh] lg:max-h-[max(11rem,calc(100dvh-var(--app-header)-var(--head)-3.5rem))]! lg:-outline-offset-2"
    >
      <ol className="w-max min-w-full">
        {code.map((text, i) => {
          const isActive = i + 1 === activeLine
          return (
            <li
              key={i}
              ref={isActive ? activeRef : undefined}
              aria-current={isActive ? 'step' : undefined}
              className={`flex ${isActive ? 'bg-accent-soft' : 'bg-surface'}`}
            >
              {/* 표시 자리를 늘 비워 두어 지금 줄이 바뀌어도 글자가 움직이지 않는다 */}
              <span
                className={`sticky left-0 flex shrink-0 items-center gap-1 bg-inherit pr-3 pl-2 select-none ${
                  isActive ? 'font-bold text-accent' : 'text-ink-mute'
                }`}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 12 12"
                  className={`size-3 ${isActive ? '' : 'invisible'}`}
                  fill="currentColor"
                >
                  <path d="M2 1v10l9-5z" />
                </svg>
                <span className="min-w-[2ch] text-right tabular-nums">{i + 1}</span>
              </span>
              <code className="pr-4 whitespace-pre [tab-size:4]">{text}</code>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
