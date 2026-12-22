import type { Flashcard } from '../../lib/types'

/** 정답과 키워드. 카드 화면과 결과 화면이 함께 쓴다 */
export function CardAnswer({ card }: { card: Flashcard }) {
  return (
    <>
      <p className="text-sm text-zinc-600">정답</p>
      <p className="text-lg font-bold whitespace-pre-wrap">{card.answer}</p>
      {card.keywords.length > 0 && (
        <p className="mt-1">
          <span className="text-sm text-zinc-600">키워드</span> {card.keywords.join(' · ')}
        </p>
      )}
    </>
  )
}
