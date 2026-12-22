import { Button } from '../../components/Button'
import { CardAnswer } from '../../components/CardAnswer'
import { ItemMeta } from '../../components/ItemMeta'
import { PageHeader } from '../../components/PageHeader'
import { SectionHeader } from '../../components/SectionHeader'
import { Surface } from '../../components/Surface'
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
    <section className="mx-auto max-w-2xl">
      <PageHeader
        titleRef={headingRef}
        title="복습 결과"
        subtitle={`카드 ${total}장을 모두 봤습니다.`}
      />

      {/* 버튼을 아래에 고정하지 않는다. 마지막 카드에서 '알겠음'을 연달아 눌러도 같은 자리의 버튼이 눌리지 않게 한다 */}
      <Surface>
        <dl className="grid grid-cols-2 gap-4">
          <div>
            <dt className="text-sub font-semibold text-good">알겠음</dt>
            <dd className="mt-1 text-display font-bold tabular-nums">{known}장</dd>
          </div>
          <div>
            <dt className="text-sub font-semibold text-bad">헷갈림</dt>
            <dd className="mt-1 text-display font-bold tabular-nums">{confused}장</dd>
          </div>
        </dl>
        {!hasConfused && <p className="mt-4">이번에 본 카드는 모두 알고 있습니다.</p>}

        <div className="mt-6 flex flex-wrap gap-2">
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
      </Surface>

      {hasConfused && (
        <Surface className="mt-4">
          <SectionHeader title={`헷갈린 카드 ${confused}장`} />
          <ol className="divide-y divide-line">
            {confusedCards.map((card) => (
              <li key={card.id} className="py-6 first:pt-0 last:pb-0">
                <ItemMeta item={card} />
                <h4 className="mt-2 text-title-4 font-semibold whitespace-pre-wrap">{card.question}</h4>
                <div className="mt-4">
                  <CardAnswer card={card} />
                </div>
                <p className="mt-4 text-caption font-semibold text-ink-mute">쉬운 비유</p>
                <p className="mt-1 whitespace-pre-wrap">{card.analogy}</p>
              </li>
            ))}
          </ol>
        </Surface>
      )}
    </section>
  )
}
