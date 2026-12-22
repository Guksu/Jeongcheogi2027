import type { Ref } from 'react'
import { SectionHeader } from '../../components/SectionHeader'
import { Surface } from '../../components/Surface'
import type { RelatedItems } from '../../lib/concepts'
import type { WrittenQuestion } from '../../lib/types'
import { CheckCard } from './CheckCard'
import { CheckQuestion } from './CheckQuestion'

interface ConceptChecksProps {
  related: RelatedItems
  /** 몇 번째 장인지. 예: "7 / 7" */
  position: string
  headingRef: Ref<HTMLHeadingElement>
  onAnswer: (question: WrittenQuestion, choice: number) => void
}

/** 개념 글의 마지막 장. 이어진 문제를 풀며 이해했는지 알아본다 */
export function ConceptChecks({ related, position, headingRef, onAnswer }: ConceptChecksProps) {
  const { written, cards, code } = related

  return (
    <section aria-labelledby="concept-checks">
      <p className="text-caption font-semibold text-accent tabular-nums">{position}</p>
      <h3
        id="concept-checks"
        ref={headingRef}
        tabIndex={-1}
        className="mt-2 text-title-3 font-bold outline-none lg:text-title-2"
      >
        확인 문제
      </h3>

      {written.length > 0 && (
        <div className="mt-6">
          <SectionHeader
            as="h4"
            title={`필기 문제 ${written.length}개`}
            caption="답을 고르면 바로 채점해요. 틀린 문제는 필기 CBT의 틀린 문제에 남아요."
          />
          <ol className="grid grid-cols-1 gap-3">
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
        <div className="mt-8 lg:mt-10">
          <SectionHeader
            as="h4"
            title={`카드 ${cards.length}장`}
            caption="답을 떠올린 뒤 정답을 펼쳐 보세요."
          />
          <ul className="grid grid-cols-1 gap-3">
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
        <div className="mt-8 lg:mt-10">
          <SectionHeader
            as="h4"
            title={`코드 문제 ${code.length}개`}
            caption="코드 트레이서 탭에서 한 줄씩 따라가며 풀 수 있어요."
          />
        </div>
      )}
    </section>
  )
}
