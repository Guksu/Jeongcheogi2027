import { ChoiceFeedback, choiceBorder } from '../../components/ChoiceFeedback'
import { ItemMeta } from '../../components/ItemMeta'
import { QuestionCode } from '../../components/QuestionCode'
import type { AnswerSheet } from '../../lib/scoring'
import type { WrittenQuestion } from '../../lib/types'

interface WrongQuestionListProps {
  questions: WrittenQuestion[]
  answers: AnswerSheet
}

/** 틀린 문제와 해설 목록 */
export function WrongQuestionList({ questions, answers }: WrongQuestionListProps) {
  return (
    <ol className="divide-y divide-line">
      {questions.map((question) => {
        const selected = answers[question.id]
        return (
          <li key={question.id} className="py-6 first:pt-0 last:pb-0">
            <ItemMeta item={question} />
            <h4 className="mt-2 max-w-[44rem] text-title-4 font-semibold whitespace-pre-wrap">{question.question}</h4>
            {question.code && <QuestionCode code={question.code} label={question.codeLabel} />}
            <p className="mt-3">
              <span className="font-semibold text-bad">
                {selected === undefined ? '풀지 않은 문제' : `내가 고른 답 ${selected}번`}
              </span>
              {' · '}
              <span className="font-semibold text-good">정답 {question.answer}번</span>
            </p>
            <ul className="mt-4 grid gap-4">
              {question.choices.map((choice, i) => {
                const feedback = { question, number: i + 1, selected }
                return (
                  <li key={i} className={`border-l-2 pl-4 ${choiceBorder(feedback)}`}>
                    <p className="whitespace-pre-wrap">
                      {i + 1}. {choice.text}
                    </p>
                    <ChoiceFeedback {...feedback} />
                  </li>
                )
              })}
            </ul>
            <h5 className="mt-6 font-semibold">해설</h5>
            <p className="mt-1 max-w-[44rem] text-read whitespace-pre-wrap">{question.explanation}</p>
          </li>
        )
      })}
    </ol>
  )
}
