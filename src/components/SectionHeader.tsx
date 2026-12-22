import type { ReactNode } from 'react'

interface SectionHeaderProps {
  title: ReactNode
  /** 제목 아래 설명 한 줄 */
  caption?: ReactNode
  /** 제목 줄 오른쪽 끝의 수나 작은 행동. 예: "1 / 6" */
  aside?: ReactNode
  /** 제목의 단계. 화면 제목이 h2이므로 구역은 h3부터 쓴다 */
  as?: 'h3' | 'h4'
  id?: string
  className?: string
}

/**
 * 구역 제목 덩어리. 간격: 제목 4 → 설명, 덩어리 아래 16(mb-4).
 * 구역과 구역 사이는 넓은 화면 40(mt-10), 휴대폰 32(mt-8)로 벌린다(바깥에서 준다).
 */
export function SectionHeader({
  title,
  caption,
  aside,
  as: Heading = 'h3',
  id,
  className = '',
}: SectionHeaderProps) {
  return (
    <div className={`mb-4 ${className}`}>
      <div className="flex items-baseline justify-between gap-4">
        <Heading id={id} className="min-w-0 text-title-4 font-bold">
          {title}
        </Heading>
        {aside && <div className="shrink-0 text-sub text-ink-sub tabular-nums">{aside}</div>}
      </div>
      {caption && <p className="mt-1 text-sub text-ink-sub">{caption}</p>}
    </div>
  )
}
