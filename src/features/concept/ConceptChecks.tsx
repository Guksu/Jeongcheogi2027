import type { Ref } from 'react'
import { Surface } from '../../components/Surface'
import type { RelatedItems } from '../../lib/concepts'
import type { WrittenQuestion } from '../../lib/types'
import { CheckCard } from './CheckCard'
import { CheckQuestion } from './CheckQuestion'

interface ConceptChecksProps {
  related: RelatedItems
  headingRef: Ref<HTMLHeadingElement>
  onAnswer: (question: WrittenQuestion, choice: number) => void
}

/** 개념 글의 마지막 장. 이어진 문제를 풀며 이해했는지 알아본다 */
export function ConceptChecks({ related, headingRef, onAnswer }: ConceptChecksProps) {
  const { written, cards, code } = related

  return (
    <section aria-labelledby="concept-checks">
      <h3
        id="concept-checks"
        ref={headingRef}
        tabIndex={-1}
        className="mt-6 text-2xl font-bold outline-none"
      >
        확인 문제
      </h3>

      {written.length > 0 && (
        <div className="mt-6">
          <h4 className="text-lg font-bold">필기 문제 {written.length}개</h4>
          <p className="mt-1 text-ink-sub">
            답을 고르면 바로 채점해요. 틀린 문제는 필기 CBT의 틀린 문제에 남아요.
          </p>
          <ol className="mt-4 grid grid-cols-1 gap-3">
            {written.map((question) => (
              <li key={question.id}>
                <Surface>
                  <CheckQuestion
                    question={question}
                    onAnswer={(choice) => onAnswer(question, choice)}
                  />
                </Surface>
              </li>
            ))}
          </ol>
        </div>
      )}

      {cards.length > 0 && (
        <div className="mt-8">
          <h4 className="text-lg font-bold">카드 {cards.length}장</h4>
          <p className="mt-1 text-ink-sub">답을 떠올린 뒤 정답을 펼쳐 보세요.</p>
          <ul className="mt-4 grid grid-cols-1 gap-3">
            {cards.map((card) => (
              <li key={card.id}>
                <Surface>
                  <CheckCard card={card} />
                </Surface>
              </li>
            ))}
          </ul>
        </div>
      )}

      {code.length > 0 && (
        <div className="mt-8">
          <h4 className="text-lg font-bold">코드 문제 {code.length}개</h4>
          <p className="mt-1 text-ink-sub">
            코드 트레이서 탭에서 한 줄씩 따라가며 풀 수 있어요.
          </p>
        </div>
      )}
    </section>
  )
}
