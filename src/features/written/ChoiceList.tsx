import { useId } from 'react'
import type { KeyboardEvent } from 'react'
import type { WrittenQuestion } from '../../lib/types'
import { ChoiceFeedback, choiceBorder } from './ChoiceFeedback'

interface ChoiceListProps {
  question: WrittenQuestion
  selected: number | undefined
  revealed: boolean
  /** 연습처럼 한 번 고르면 바꿀 수 없는지 */
  answerIsFinal: boolean
  onSelect: (choice: number) => void
}

const ARROW_STEP: Record<string, number> = {
  ArrowDown: 1,
  ArrowRight: 1,
  ArrowUp: -1,
  ArrowLeft: -1,
}

export function ChoiceList({
  question,
  selected,
  revealed,
  answerIsFinal,
  onSelect,
}: ChoiceListProps) {
  const id = useId()

  // 라디오는 방향키를 누르는 즉시 선택된다. 바로 채점되는 연습에서는
  // 훑어보다가 답이 정해지지 않도록 포커스만 옮기고, 선택은 스페이스로 한다.
  function handleKeyDown(event: KeyboardEvent<HTMLFieldSetElement>) {
    const step = ARROW_STEP[event.key]
    if (!answerIsFinal || step === undefined) return
    event.preventDefault()
    const radios = [...event.currentTarget.querySelectorAll<HTMLInputElement>('input[type=radio]')]
    const at = radios.findIndex((radio) => radio === document.activeElement)
    radios[(at + step + radios.length) % radios.length]?.focus()
  }

  return (
    <fieldset
      className="mt-6 min-w-0"
      onKeyDown={handleKeyDown}
      aria-describedby={answerIsFinal ? `${id}-hint` : undefined}
    >
      <legend className="sr-only">선지</legend>
      {answerIsFinal && (
        <p id={`${id}-hint`} className="sr-only">
          방향키로 옮기고 스페이스 키로 고릅니다. 고르면 바로 채점합니다.
        </p>
      )}
      <div className="grid gap-2">
        {question.choices.map((choice, i) => {
          const number = i + 1
          const isMine = selected === number
          const border = revealed
            ? choiceBorder({ question, number, selected })
            : isMine
              ? 'border-zinc-900 inset-ring inset-ring-zinc-900'
              : 'border-zinc-300 hover:border-zinc-500'

          return (
            <div
              key={number}
              className={`rounded-lg border bg-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-zinc-900 ${border}`}
            >
              <label
                className={`relative flex min-h-12 items-start gap-3 px-4 py-3 ${
                  revealed ? '' : 'cursor-pointer'
                }`}
              >
                {/* 채점 뒤에도 disabled로 막지 않는다. 막으면 포커스가 사라진다 */}
                <input
                  type="radio"
                  name={id}
                  value={number}
                  checked={isMine}
                  aria-disabled={revealed || undefined}
                  aria-describedby={revealed ? `${id}-${number}` : undefined}
                  onChange={() => onSelect(number)}
                  className="mt-1.5 size-4 shrink-0 accent-zinc-900 outline-none"
                />
                <span className={`min-w-0 whitespace-pre-wrap ${isMine ? 'font-semibold' : ''}`}>
                  {number}. {choice.text}
                </span>
              </label>
              {revealed && (
                <div id={`${id}-${number}`} className="pr-4 pb-3 pl-11">
                  <ChoiceFeedback question={question} number={number} selected={selected} />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </fieldset>
  )
}
