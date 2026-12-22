import { Button } from '../../components/Button'
import { CardAnswer } from '../../components/CardAnswer'
import { ItemMeta } from '../../components/ItemMeta'
import { useFocusOnMount } from '../../hooks/useFocusOnMount'
import { summarizeCardSession } from '../../lib/cardReview'
import type { CardSession } from '../../lib/cardReview'
import type { Flashcard } from '../../lib/types'

interface CardResultScreenProps {
  /** 다 본 복습 */
  session: CardSession
  onRetryConfused: (cards: Flashcard[]) => void
  /** 마지막 카드로 돌아가 다시 판정한다 */
  onBack: () => void
  onHome: () => void
}

export function CardResultScreen({
  session,
  onRetryConfused,
  onBack,
  onHome,
}: CardResultScreenProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  const { total, known, confused, confusedCards } = summarizeCardSession(session)
  const hasConfused = confusedCards.length > 0

  return (
    <section>
      <h2 ref={headingRef} tabIndex={-1} className="text-xl font-semibold outline-none">
        복습 결과
      </h2>
      <p className="mt-1 text-zinc-600">카드 {total}장을 모두 봤습니다.</p>

      <dl className="mt-4 flex gap-10">
        <div>
          <dt>알겠음</dt>
          <dd className="text-4xl font-bold tabular-nums">{known}장</dd>
        </div>
        <div>
          <dt>헷갈림</dt>
          <dd className="text-4xl font-bold tabular-nums">{confused}장</dd>
        </div>
      </dl>
      {!hasConfused && <p className="mt-4">이번에 본 카드는 모두 알고 있습니다.</p>}

      <div className="mt-8 flex flex-wrap gap-2">
        {hasConfused && (
          <Button variant="primary" onClick={() => onRetryConfused(confusedCards)}>
            헷갈린 카드만 다시 보기
          </Button>
        )}
        <Button variant={hasConfused ? 'secondary' : 'primary'} onClick={onHome}>
          처음으로
        </Button>
        <Button variant="text" onClick={onBack}>
          이전 카드
        </Button>
      </div>

      {hasConfused && (
        <>
          <h3 className="mt-12 text-lg font-semibold">헷갈린 카드 {confused}장</h3>
          <ol className="divide-y divide-zinc-300">
            {confusedCards.map((card) => (
              <li key={card.id} className="py-8">
                <ItemMeta item={card} />
                <h4 className="mt-2 text-lg font-semibold whitespace-pre-wrap">{card.question}</h4>
                <div className="mt-4">
                  <CardAnswer card={card} />
                </div>
                <p className="mt-4 text-sm text-zinc-600">쉬운 비유</p>
                <p className="whitespace-pre-wrap">{card.analogy}</p>
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  )
}
