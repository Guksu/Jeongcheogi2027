import type { ReactNode } from 'react'

interface FoldRowProps {
  open: boolean
  /** 펼쳐지는 내용의 id */
  controls: string
  onToggle: () => void
  /** 줄 앞의 동그란 표시 */
  mark?: ReactNode
  title: string
  /** 줄 오른쪽의 짧은 정보. 길면 한 줄에서 잘린다 */
  aside: ReactNode
}

/** 흰 면 안의 여닫는 줄. 로드맵의 주와 시험 일정의 회차가 함께 쓴다 */
export function FoldRow({ open, controls, onToggle, mark, title, aside }: FoldRowProps) {
  return (
    <h3>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? controls : undefined}
        onClick={onToggle}
        className="flex min-h-11 w-full items-center gap-3 py-3 text-left"
      >
        {mark}
        <span className="shrink-0 font-semibold">{title}</span>
        <span className="ml-auto min-w-0 truncate text-sub text-ink-sub tabular-nums">{aside}</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className={`size-5 shrink-0 text-ink-mute ${open ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
    </h3>
  )
}
