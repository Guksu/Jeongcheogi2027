import { useEffect, useId, useRef } from 'react'
import { Button } from './Button'

interface ConfirmDialogProps {
  title: string
  description: string
  cancelLabel: string
  confirmLabel: string
  onCancel: () => void
  onConfirm: () => void
}

/**
 * 한 번 더 확인받는 창. 열 때만 화면에 넣는다.
 * dialog 요소를 써서 Esc로 닫기와 닫은 뒤 원래 버튼으로 포커스 돌려주기를 브라우저에 맡긴다.
 */
export function ConfirmDialog({
  title,
  description,
  cancelLabel,
  confirmLabel,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
      onClose={onCancel}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-surface p-6 text-ink backdrop:bg-black/40"
    >
      <h2 id={`${id}-title`} className="text-title-4 font-bold">
        {title}
      </h2>
      <p id={`${id}-description`} className="mt-2 text-body text-ink-sub">
        {description}
      </p>
      <div className="mt-6 flex flex-wrap gap-2">
        <Button className="flex-1 whitespace-nowrap" onClick={() => ref.current?.close()}>
          {cancelLabel}
        </Button>
        <Button variant="primary" className="flex-1 whitespace-nowrap" onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </dialog>
  )
}
