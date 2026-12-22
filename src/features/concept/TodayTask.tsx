import { useId } from 'react'
import type { ReactNode } from 'react'
import { TodayIcon } from './TodayIcon'

/** done: 끝냈다 / now: 지금 할 차례 / locked: 아직 할 수 없다 / left: 그 밖 */
export type TaskState = 'done' | 'now' | 'locked' | 'left'

const MARKER: Record<TaskState, string> = {
  done: 'bg-accent-soft text-accent',
  now: 'bg-accent text-white',
  locked: 'bg-fill text-ink-mute',
  left: 'bg-fill text-ink-sub',
}

const STATE_TEXT: Record<TaskState, string> = {
  done: '끝냄',
  now: '지금 할 차례',
  locked: '잠김, 개념을 다 읽으면 할 수 있어요',
  left: '아직',
}

interface TodayTaskProps {
  /** 몇 번째 할 일인지 (1부터) */
  order: number
  state: TaskState
  name: string
  /** 오른쪽 끝의 분량. 예: "12개 · 12분" */
  amount?: ReactNode
  open: boolean
  onToggle: () => void
  /** 펼쳤을 때의 내용. 없으면 누를 수 없는 줄로 그린다 */
  children?: ReactNode
}

/** 오늘 할 일 한 줄. 펼칠 내용이 있으면 줄 전체가 여닫는 버튼이다 */
export function TodayTask({
  order,
  state,
  name,
  amount,
  open,
  onToggle,
  children,
}: TodayTaskProps) {
  const panelId = useId()
  const canOpen = Boolean(children)

  const row = (
    <>
      <span
        aria-hidden="true"
        className={`flex size-7 shrink-0 items-center justify-center rounded-full text-sub font-bold tabular-nums ${MARKER[state]}`}
      >
        {state === 'done' ? (
          <TodayIcon name="check" className="size-4" />
        ) : state === 'locked' ? (
          <TodayIcon name="lock" className="size-4" />
        ) : (
          order
        )}
      </span>
      <span
        className={`min-w-0 flex-1 ${
          state === 'now' ? 'font-bold' : state === 'locked' ? 'text-ink-mute' : 'font-medium'
        }`}
      >
        {name}
        <span className="sr-only">, {STATE_TEXT[state]}</span>
      </span>
      <span className="flex shrink-0 items-center gap-1 text-sub text-ink-sub tabular-nums">
        {amount && <span>{amount}</span>}
        {/* 펼칠 것이 없는 줄도 같은 자리를 비워 분량의 오른쪽 끝을 맞춘다 */}
        <span aria-hidden="true" className="size-5">
          {canOpen && (
            <svg
              viewBox="0 0 24 24"
              className={`size-5 text-ink-mute ${open ? 'rotate-180' : ''}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          )}
        </span>
      </span>
    </>
  )
  const rowClass = 'flex min-h-16 w-full items-center gap-3 py-3 text-left'

  return (
    <li aria-current={state === 'now' ? 'step' : undefined}>
      {canOpen ? (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          onClick={onToggle}
          className={rowClass}
        >
          {row}
        </button>
      ) : (
        <div className={rowClass}>{row}</div>
      )}
      {canOpen && open && (
        <div id={panelId} className="pb-4 pl-10">
          {children}
        </div>
      )}
    </li>
  )
}
