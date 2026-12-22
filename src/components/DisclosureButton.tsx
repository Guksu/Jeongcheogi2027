import type { ReactNode } from 'react'
import { Button } from './Button'

interface DisclosureButtonProps {
  open: boolean
  /** 펼쳐지는 내용의 id */
  controls: string
  onToggle: () => void
  className?: string
  children: ReactNode
}

/** 아래 내용을 펼치고 접는 버튼. 화살표 방향으로 상태를 보여 준다 */
export function DisclosureButton({
  open,
  controls,
  onToggle,
  className = '',
  children,
}: DisclosureButtonProps) {
  return (
    <Button
      aria-expanded={open}
      aria-controls={open ? controls : undefined}
      onClick={onToggle}
      className={`flex scroll-mb-[calc(var(--bar,0px)+1rem)] items-center justify-center gap-1 whitespace-nowrap ${className}`}
    >
      {children}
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
    </Button>
  )
}
