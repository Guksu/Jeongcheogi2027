import type { WrittenQuestion } from '../lib/types'

interface ChoiceFeedbackProps {
  question: WrittenQuestion
  /** 선지 번호 (1~4) */
  number: number
  /** 내가 고른 번호. 안 풀었으면 undefined */
  selected: number | undefined
}

/** 채점한 뒤 선지의 테두리 색. 글 표시와 늘 함께 쓴다 */
export function choiceBorder({ question, number, selected }: ChoiceFeedbackProps): string {
  if (number === question.answer) return 'border-good'
  if (number === selected) return 'border-bad'
  return 'border-line'
}

/** 채점한 뒤 선지 상자의 테두리와 바탕. 글 표시와 늘 함께 쓴다 */
export function choiceTone({ question, number, selected }: ChoiceFeedbackProps): string {
  if (number === question.answer) return 'border-good bg-good-soft'
  if (number === selected) return 'border-bad bg-bad-soft'
  return 'border-transparent bg-fill'
}

/** 채점한 뒤 선지 아래에 붙는 정답/오답 표시와 이유 */
export function ChoiceFeedback({ question, number, selected }: ChoiceFeedbackProps) {
  const isAnswer = number === question.answer
  const isMine = number === selected
  const why = question.choices[number - 1]?.why

  return (
    <>
      {(isAnswer || isMine) && (
        <p className={`text-sm font-semibold ${isAnswer ? 'text-good' : 'text-bad'}`}>
          {isAnswer ? '정답' : '오답'}
          {isMine && ' (내가 고른 답)'}
        </p>
      )}
      {why && <p className="text-base whitespace-pre-wrap text-ink-sub">{why}</p>}
    </>
  )
}
