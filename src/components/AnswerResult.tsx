import type { WrittenQuestion } from '../lib/types'

interface AnswerResultProps {
  question: WrittenQuestion
  selected: number | undefined
  revealed: boolean
  /** 해설 제목의 단계. 문제 제목보다 한 단계 아래로 준다 */
  heading: 'h4' | 'h6'
}

/** 선지 아래의 채점 결과와 해설. 결과를 읽어 주는 칸은 채점 전부터 있어야 하므로 늘 그려 둔다 */
export function AnswerResult({
  question,
  selected,
  revealed,
  heading: Heading,
}: AnswerResultProps) {
  const isCorrect = selected === question.answer

  return (
    <>
      <div role="status">
        {revealed && (
          <p
            className={`mt-6 text-title-4 font-bold ${isCorrect ? 'text-good' : 'text-bad'}`}
          >
            {isCorrect ? '정답입니다.' : '오답입니다.'} 정답은 {question.answer}번입니다.
          </p>
        )}
      </div>
      {revealed && (
        <div className="mt-2">
          <Heading className="sr-only">해설</Heading>
          <p className="max-w-[44rem] text-read whitespace-pre-wrap">{question.explanation}</p>
        </div>
      )}
    </>
  )
}
