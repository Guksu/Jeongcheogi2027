import { useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Button } from '../../components/Button'
import type { CardVerdict } from '../../lib/cardReview'

interface CardActionsProps {
  answerOpen: boolean
  /** 버튼에 포커스가 갔을 때 함께 읽어 줄 문제 글과 정답 */
  questionId: string
  answerId: string
  isFirst: boolean
  focusOnMount: boolean
  onToggleAnswer: (open: boolean) => void
  onJudge: (verdict: CardVerdict) => void
  onBack: () => void
}

/** Enter를 누르고 있을 때 정답 보기와 판정이 저절로 이어지지 않게 한다 */
function ignoreHeldEnter(event: KeyboardEvent) {
  if (event.key === 'Enter' && event.repeat) event.preventDefault()
}

/**
 * 화면 아래에 고정한 버튼 막대. '정답 보기'와 판정 버튼은 늘 같은 자리에 있다.
 * 높이가 낮은 화면(가로로 든 휴대폰)에서는 카드를 가리지 않게 고정을 푼다.
 */
export function CardActions({
  answerOpen,
  questionId,
  answerId,
  isFirst,
  focusOnMount,
  onToggleAnswer,
  onJudge,
  onBack,
}: CardActionsProps) {
  // 정답을 보거나 가리면 누른 버튼이 사라지므로 새로 나온 버튼이 포커스를 이어받는다
  const [hasToggled, setHasToggled] = useState(false)

  function toggleAnswer(open: boolean) {
    setHasToggled(true)
    onToggleAnswer(open)
  }

  return (
    <div
      role="group"
      aria-label="카드 넘기기"
      onKeyDown={ignoreHeldEnter}
      className="fixed inset-x-0 bottom-0 z-20 border-t border-zinc-300 bg-zinc-50 pt-1 pb-[max(0.75rem,env(safe-area-inset-bottom))] [@media(max-height:500px)]:static [@media(max-height:500px)]:mt-6"
    >
      <div className="mx-auto max-w-3xl px-4 [@media(max-height:500px)]:px-0">
        <div className="flex justify-between gap-4">
          <Button variant="text" className="-ml-2" disabled={isFirst} onClick={onBack}>
            이전 카드
          </Button>
          {answerOpen && (
            <Button variant="text" className="-mr-2" onClick={() => toggleAnswer(false)}>
              정답 가리기
            </Button>
          )}
        </div>
        {answerOpen ? (
          <div className="mt-1 grid grid-cols-2 gap-3">
            <Button className="min-h-14" onClick={() => onJudge('confused')}>
              헷갈림
            </Button>
            <Button
              variant="primary"
              autoFocus
              aria-describedby={answerId}
              className="min-h-14"
              onClick={() => onJudge('known')}
            >
              알겠음
            </Button>
          </div>
        ) : (
          <Button
            variant="primary"
            autoFocus={focusOnMount || hasToggled}
            aria-describedby={questionId}
            className="mt-1 min-h-14 w-full"
            onClick={() => toggleAnswer(true)}
          >
            정답 보기
          </Button>
        )}
      </div>
    </div>
  )
}
