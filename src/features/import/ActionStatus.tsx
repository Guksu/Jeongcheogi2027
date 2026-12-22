import type { ReactNode, Ref } from 'react'

interface ActionStatusProps {
  ref?: Ref<HTMLDivElement>
  /** 마지막 저장이 실패했으면 결과 옆에 함께 알린다 */
  saveFailed?: boolean
  /** 알림이 있을 때 앞 내용과의 간격 */
  className?: string
  children?: ReactNode
}

/**
 * 동작의 결과를 알리는 자리. 내용이 없어도 화면에 두어야 스크린 리더가 바뀐 글을 읽는다.
 * 누른 버튼이 사라질 때는 ref로 포커스를 옮겨 온다.
 */
export function ActionStatus({
  ref,
  saveFailed = false,
  className = 'mt-4',
  children,
}: ActionStatusProps) {
  return (
    <div ref={ref} role="status" tabIndex={-1} className="outline-none">
      {children && (
        <div className={className}>
          {children}
          {saveFailed && (
            <p className="font-semibold text-bad">
              다만 브라우저에 저장하지 못했습니다. 이 창을 닫으면 바뀐 내용이 사라집니다.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
