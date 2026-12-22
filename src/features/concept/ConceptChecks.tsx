import { relatedItems } from '../../lib/concepts'
import type { Concept, StudyItem, WrittenQuestion } from '../../lib/types'
import { CheckCard } from './CheckCard'
import { CheckQuestion } from './CheckQuestion'

interface ConceptChecksProps {
  concept: Concept
  items: StudyItem[]
  onAnswer: (question: WrittenQuestion, choice: number) => void
}

/** 개념 글 아래의 확인 문제. 이어진 문제가 없으면 아무것도 그리지 않는다 */
export function ConceptChecks({ concept, items, onAnswer }: ConceptChecksProps) {
  const { written, cards, code } = relatedItems(concept, items)
  if (written.length + cards.length + code.length === 0) return null

  return (
    <section aria-labelledby="concept-checks" className="mt-12 border-t border-zinc-200 pt-6">
      <h3 id="concept-checks" className="text-xl font-bold">
        확인 문제
      </h3>

      {written.length > 0 && (
        <div className="mt-6">
          <h4 className="font-bold">필기 문제 {written.length}개</h4>
          <p className="text-zinc-600">
            답을 고르면 바로 채점하고, 틀린 문제는 필기 CBT의 틀린 문제에 남습니다.
          </p>
          <ol className="divide-y divide-zinc-300">
            {written.map((question) => (
              <li key={question.id} className="py-8">
                <CheckQuestion
                  question={question}
                  onAnswer={(choice) => onAnswer(question, choice)}
                />
              </li>
            ))}
          </ol>
        </div>
      )}

      {cards.length > 0 && (
        <div className="mt-6">
          <h4 className="font-bold">카드 {cards.length}장</h4>
          <p className="text-zinc-600">답을 떠올린 뒤 정답을 펼쳐 봅니다.</p>
          <ul className="divide-y divide-zinc-300">
            {cards.map((card) => (
              <li key={card.id} className="py-6">
                <CheckCard card={card} />
              </li>
            ))}
          </ul>
        </div>
      )}

      {code.length > 0 && (
        <div className="mt-6">
          <h4 className="font-bold">코드 문제 {code.length}개</h4>
          <p className="text-zinc-600">코드 트레이서 탭에서 한 줄씩 따라가 볼 수 있습니다.</p>
          <ul className="mt-2 divide-y divide-zinc-200">
            {code.map((problem) => (
              <li key={problem.id} className="py-3">
                <p className="font-semibold">{problem.topic}</p>
                <p className="text-sm text-zinc-600">{problem.language}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
