import type { Flashcard } from '../lib/types'

/** 카드의 정답과 키워드 */
export function CardAnswer({ card }: { card: Flashcard }) {
  return (
    <>
      <p className="text-caption font-semibold text-ink-mute">정답</p>
      <p className="mt-1 text-title-3 font-bold whitespace-pre-wrap">{card.answer}</p>
      {card.keywords.length > 0 && (
        <p className="mt-2 text-sub text-ink-sub">
          <span className="font-semibold text-ink-mute">키워드</span> {card.keywords.join(' · ')}
        </p>
      )}
    </>
  )
}
