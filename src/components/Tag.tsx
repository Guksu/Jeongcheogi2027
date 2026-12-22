import type { ReactNode } from 'react'

const TONES = {
  neutral: 'bg-fill-strong text-ink-sub',
  accent: 'bg-accent-soft text-accent',
  good: 'bg-good-soft text-good',
  bad: 'bg-bad-soft text-bad',
}

interface TagProps {
  tone?: keyof typeof TONES
  children: ReactNode
}

/** 작은 꼬리표. 색만으로 뜻을 전하지 않도록 늘 글자를 넣는다 */
export function Tag({ tone = 'neutral', children }: TagProps) {
  return (
    <span
      className={`inline-block rounded-md px-2 py-0.5 text-caption font-semibold whitespace-nowrap ${TONES[tone]}`}
    >
      {children}
    </span>
  )
}
