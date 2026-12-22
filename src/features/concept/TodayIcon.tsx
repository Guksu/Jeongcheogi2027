const PATHS = {
  check: 'm5 12.5 4.5 4.5L19 7.5',
  next: 'm9 6 6 6-6 6',
  lock: 'M7 11h10a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2zM8 11V8a4 4 0 0 1 8 0v3',
}

interface TodayIconProps {
  name: keyof typeof PATHS
  className?: string
}

/** 오늘 공부와 로드맵에서 쓰는 선 그림. 뜻은 늘 옆의 글자로도 적는다 */
export function TodayIcon({ name, className = 'size-5' }: TodayIconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={name === 'check' ? 2.25 : 1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS[name]} />
    </svg>
  )
}
