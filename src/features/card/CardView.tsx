import { useId, useState } from 'react'
import { CardAnswer } from '../../components/CardAnswer'
import { DisclosureButton } from '../../components/DisclosureButton'
import { ItemMeta } from '../../components/ItemMeta'
import { Surface } from '../../components/Surface'
import type { CardVerdict } from '../../lib/cardReview'
import type { Flashcard } from '../../lib/types'
import { CardActions } from './CardActions'
import { RevealPanel } from './RevealPanel'

/** 폭 320px에서도 글자가 한 줄에 들어가게 여백과 글자를 줄인다 */
const NARROW = 'max-sm:px-2 max-[360px]:text-sub'

interface CardViewProps {
  card: Flashcard
  isFirst: boolean
  /** 앞 카드에서 넘어왔으면 '정답 보기'에 포커스를 둔다 */
  focusOnMount: boolean
  onJudge: (verdict: CardVerdict) => void
  onBack: () => void
}

/** 카드 한 장. 카드가 바뀌면 key로 새로 만든다 */
export function CardView({ card, isFirst, focusOnMount, onJudge, onBack }: CardViewProps) {
  const id = useId()
  const [answerOpen, setAnswerOpen] = useState(false)
  const [hintOpen, setHintOpen] = useState(false)
  const [analogyOpen, setAnalogyOpen] = useState(false)

  return (
    <>
      <Surface>
        <ItemMeta item={card} />
        <h3
          id={`${id}-question`}
          className="mt-2 text-title-3 font-bold whitespace-pre-wrap lg:text-title-2"
        >
          {card.question}
        </h3>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <DisclosureButton
            open={hintOpen}
            controls={`${id}-hint`}
            onToggle={() => setHintOpen(!hintOpen)}
            className={NARROW}
          >
            초성 힌트
          </DisclosureButton>
          <DisclosureButton
            open={analogyOpen}
            controls={`${id}-analogy`}
            onToggle={() => setAnalogyOpen(!analogyOpen)}
            className={NARROW}
          >
            쉬운 비유
          </DisclosureButton>
        </div>

        {/* 정답은 비유가 길어도 바로 보이게 맨 위에 둔다. 포커스가 옮겨 간 '알겠음'이 이 내용을 읽어 준다 */}
        {answerOpen && (
          <RevealPanel id={`${id}-answer`}>
            <CardAnswer card={card} />
          </RevealPanel>
        )}
        {/* 새로 펼친 내용을 스크린 리더가 읽는다 */}
        <div aria-live="polite">
          {hintOpen && (
            <RevealPanel id={`${id}-hint`}>
              <p className="text-caption font-semibold text-ink-mute">초성 힌트</p>
              <p className="mt-1 whitespace-pre-wrap">{card.chosungHint}</p>
            </RevealPanel>
          )}
          {analogyOpen && (
            <RevealPanel id={`${id}-analogy`}>
              <p className="text-caption font-semibold text-ink-mute">쉬운 비유</p>
              <p className="mt-1 whitespace-pre-wrap">{card.analogy}</p>
            </RevealPanel>
          )}
        </div>
      </Surface>

      <CardActions
        answerOpen={answerOpen}
        questionId={`${id}-question`}
        answerId={`${id}-answer`}
        isFirst={isFirst}
        focusOnMount={focusOnMount}
        onToggleAnswer={setAnswerOpen}
        onJudge={onJudge}
        onBack={onBack}
      />
    </>
  )
}
