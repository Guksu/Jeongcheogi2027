import { Button } from '../../components/Button'

interface BackButtonProps {
  label: string
  className?: string
  onClick: () => void
}

/** 읽기 화면에서 왔던 화면으로 나가는 글자 버튼 */
export function BackButton({ label, className = '', onClick }: BackButtonProps) {
  return (
    <Button variant="text" className={`flex items-center gap-1 ${className}`} onClick={onClick}>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m15 6-6 6 6 6" />
      </svg>
      {label}
    </Button>
  )
}
