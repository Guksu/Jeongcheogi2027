import { useEffect, useRef, useState } from 'react'
import { Button } from '../../components/Button'
import { useFocusOnMount } from '../../hooks/useFocusOnMount'
import type { CardVerdict } from '../../lib/cardReview'
import type { Flashcard } from '../../lib/types'
import { CardView } from './CardView'
import { CARD_KIND_LABEL } from './cardKind'

interface CardPlayScreenProps {
  card: Flashcard
  /** 몇 번째 카드인지 (1부터) */
  number: number
  total: number
  onJudge: (verdict: CardVerdict) => void
  onBack: () => void
  onQuit: () => void
}

/** 카드를 한 장씩 넘기는 화면 */
export function CardPlayScreen({
  card,
  number,
  total,
  onJudge,
  onBack,
  onQuit,
}: CardPlayScreenProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  // 화면을 처음 열 때는 제목에, 카드를 넘긴 뒤에는 '정답 보기'에 포커스를 둔다
  const [hasMoved, setHasMoved] = useState(false)
  const rootRef = useRef<HTMLElement>(null)

  // 카드마다 같은 자리에서 시작하게 이 화면의 맨 위로 맞춘다. 부드러운 스크롤은 쓰지 않는다
  useEffect(() => {
    rootRef.current?.scrollIntoView({ block: 'start', behavior: 'instant' })
  }, [card.id])

  return (
    // 아래 여백은 고정된 버튼 막대에 내용이 가리지 않게 비워 둔 자리다. --bar는 막대 높이보다 조금 크다
    <section
      ref={rootRef}
      className="min-h-dvh pb-[calc(var(--bar)+1rem)] [--bar:calc(8.5rem+env(safe-area-inset-bottom))] [@media(max-height:500px)]:pb-0 [@media(max-height:500px)]:[--bar:0px]"
    >
      <div className="flex items-center justify-between gap-4">
        <h2 ref={headingRef} tabIndex={-1} className="font-semibold outline-none">
          플래시카드{' '}
          <span className="tabular-nums">
            {number} / {total}
          </span>
          <span className="font-normal text-zinc-600"> · {CARD_KIND_LABEL[card.cardKind]}</span>
        </h2>
        <Button variant="text" className="-mr-2 shrink-0" onClick={onQuit}>
          그만두기
        </Button>
      </div>

      {/* key를 바꿔 카드마다 정답, 힌트, 비유를 접힌 상태로 시작한다 */}
      <CardView
        key={card.id}
        card={card}
        isFirst={number === 1}
        focusOnMount={hasMoved}
        onJudge={(verdict) => {
          setHasMoved(true)
          onJudge(verdict)
        }}
        onBack={() => {
          setHasMoved(true)
          onBack()
        }}
      />
    </section>
  )
}
