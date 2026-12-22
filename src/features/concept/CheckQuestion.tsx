import { useState } from 'react'
import { AnswerResult } from '../../components/AnswerResult'
import { ChoiceList } from '../../components/ChoiceList'
import { ItemMeta } from '../../components/ItemMeta'
import { QuestionCode } from '../../components/QuestionCode'
import type { WrittenQuestion } from '../../lib/types'

interface CheckQuestionProps {
  question: WrittenQuestion
  /** 답을 처음 고른 순간에 한 번만 부른다 */
  onAnswer: (choice: number) => void
}

/** 확인 문제 장의 필기 문제 하나. 고르면 바로 채점하고, 고른 답은 바꿀 수 없다 */
export function CheckQuestion({ question, onAnswer }: CheckQuestionProps) {
  const [selected, setSelected] = useState<number>()
  const revealed = selected !== undefined

  function select(choice: number) {
    if (revealed) return
    setSelected(choice)
    onAnswer(choice)
  }

  return (
    <>
      <ItemMeta item={question} />
      <h5 className="mt-2 text-title-4 font-semibold whitespace-pre-wrap">{question.question}</h5>
      {question.code && <QuestionCode code={question.code} label={question.codeLabel} />}
      <ChoiceList
        question={question}
        selected={selected}
        revealed={revealed}
        answerIsFinal
        onSelect={select}
      />
      <AnswerResult question={question} selected={selected} revealed={revealed} heading="h6" />
    </>
  )
}
