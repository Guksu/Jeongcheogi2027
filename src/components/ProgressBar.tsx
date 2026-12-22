interface ProgressBarProps {
  value: number
  max: number
  /** 무엇의 진행인지 읽어 줄 이름 */
  label: string
  className?: string
}

/** 얇은 진행 막대 */
export function ProgressBar({ value, max, label, className = '' }: ProgressBarProps) {
  const now = Math.min(Math.max(value, 0), Math.max(max, 0))
  const percent = max > 0 ? (now / max) * 100 : 0

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.max(max, 0)}
      aria-valuenow={now}
      className={`h-1.5 overflow-hidden rounded-full bg-fill-strong ${className}`}
    >
      {/* 폭을 바꾸면 배치를 다시 계산하므로 꽉 찬 막대를 왼쪽으로 밀어 둔다 */}
      <div
        className="h-full rounded-full bg-accent transition-transform duration-200 ease-out motion-reduce:transition-none"
        style={{ transform: `translateX(${percent - 100}%)` }}
      />
    </div>
  )
}
