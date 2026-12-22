import { useEffect, useRef, useState } from 'react'
import { Button } from '../../components/Button'
import { ProgressBar } from '../../components/ProgressBar'
import { useFocusOnMount } from '../../hooks/useFocusOnMount'
import { useImmersive } from '../../hooks/useImmersive'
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
  useImmersive(true)
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  // 화면을 처음 열 때는 제목에, 카드를 넘긴 뒤에는 '정답 보기'에 포커스를 둔다
  const [hasMoved, setHasMoved] = useState(false)
  const rootRef = useRef<HTMLElement>(null)

  // 카드마다 같은 자리에서 시작하게 이 화면의 맨 위로 맞춘다. 부드러운 스크롤은 쓰지 않는다
  useEffect(() => {
    rootRef.current?.scrollIntoView({ block: 'start', behavior: 'instant' })
  }, [card.id])

  return (
    // 앱 머리가 보이는 넓은 화면에서는 짧은 카드도 머리줄 바로 아래로 맞출 수 있게 높이를 채운다.
    // scroll-mt는 본문 위 여백(App의 main)과 같아야 카드를 넘길 때 화면이 튀지 않는다
    <section ref={rootRef} className="mx-auto max-w-3xl scroll-mt-4 sm:min-h-[calc(100dvh-var(--app-header)-5rem)] sm:scroll-mt-8 lg:min-h-[calc(100dvh-var(--app-header)-5.5rem)] lg:max-w-2xl lg:scroll-mt-10">
      <div className="flex items-center justify-between gap-4">
        <h2 ref={headingRef} tabIndex={-1} className="font-semibold outline-none">
          플래시카드{' '}
          <span className="tabular-nums">
            {number} / {total}
          </span>
          <span className="font-normal text-ink-sub"> · {CARD_KIND_LABEL[card.cardKind]}</span>
        </h2>
        <Button variant="text" className="-mr-2 shrink-0" onClick={onQuit}>
          그만두기
        </Button>
      </div>
      <ProgressBar label="카드 진행" value={number} max={total} className="mt-1 mb-4" />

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
