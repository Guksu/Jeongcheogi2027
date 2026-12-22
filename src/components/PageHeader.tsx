import type { ReactNode, Ref } from 'react'

interface PageHeaderProps {
  /** 제목 위의 작은 위치 표시. 예: "소프트웨어 개발 · 애플리케이션 설계" */
  eyebrow?: ReactNode
  title: ReactNode
  /** 제목 아래 한두 줄. 제목을 되풀이하지 않고 수나 조건을 말한다 */
  subtitle?: ReactNode
  /** 제목 줄 오른쪽에 두는 작은 행동(글자 버튼 등) */
  action?: ReactNode
  /** 화면이 바뀌었을 때 포커스를 옮길 제목 */
  titleRef?: Ref<HTMLHeadingElement>
  className?: string
}

/**
 * 화면 맨 위의 제목 덩어리. 화면마다 하나만 쓴다.
 * 간격: 위치 표시 4 → 제목 8 → 부제, 덩어리 아래 24(mb-6). 아래 내용은 여백 없이 바로 붙여 쓴다.
 */
export function PageHeader({
  eyebrow,
  title,
  subtitle,
  action,
  titleRef,
  className = '',
}: PageHeaderProps) {
  return (
    <header className={`mb-6 ${className}`}>
      {eyebrow && <p className="mb-1 text-caption text-ink-mute">{eyebrow}</p>}
      <div className="flex items-start justify-between gap-4">
        <h2
          ref={titleRef}
          tabIndex={titleRef ? -1 : undefined}
          className="min-w-0 text-title-1 font-bold text-balance outline-none lg:text-display"
        >
          {title}
        </h2>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {subtitle && (
        <p className="mt-2 text-body font-medium text-pretty text-ink-sub">{subtitle}</p>
      )}
    </header>
  )
}
