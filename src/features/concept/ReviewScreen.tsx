import { useRef, useState } from 'react'
import { Button } from '../../components/Button'
import { ProgressBar } from '../../components/ProgressBar'
import { useImmersive } from '../../hooks/useImmersive'
import type { ReviewRating } from '../../lib/roadmap'
import type { Concept } from '../../lib/types'
import { ReviewCard } from './ReviewCard'
import { ReviewDone } from './ReviewDone'

export interface ReviewScreenProps {
  /** 오늘 복습할 개념 (순서대로). 화면에 들어올 때 정한 목록이고, 도중에 바뀌지 않는다 */
  concepts: Concept[]
  /** 개념 하나를 떠올린 결과. 부르면 바로 학습 기록에 적힌다 */
  onRate: (conceptId: string, rating: ReviewRating) => void
  /** 그 개념을 rating으로 표시하면 며칠 뒤에 다시 나오는지. 더 나오지 않으면 null */
  gapDays: (conceptId: string, rating: ReviewRating) => number | null
  /** 다 끝냈거나 도중에 그만둘 때 (오늘 공부로 돌아간다) */
  onExit: () => void
}

/** 버튼이 같은 자리에서 바뀐 뒤 이 시간(밀리초) 안에 누른 것은 연달아 누른 것으로 본다 */
const DOUBLE_PRESS_MS = 400

/** 복습: 전에 읽은 개념을 제목만 보고 떠올린 뒤 스스로 표시하는 화면 */
export function ReviewScreen({ concepts, onRate, gapDays, onExit }: ReviewScreenProps) {
  useImmersive(true)
  const [ratings, setRatings] = useState<ReviewRating[]>([])
  const [answerOpen, setAnswerOpen] = useState(false)
  const changedAt = useRef<number | null>(null)

  const total = concepts.length
  const index = ratings.length
  const concept = concepts[index]

  /** 표시는 되돌릴 수 없으므로, 두 번 눌린 버튼이 다음 단계까지 누르지 않게 한다 */
  function change(action: () => void) {
    const now = performance.now()
    if (changedAt.current !== null && now - changedAt.current < DOUBLE_PRESS_MS) return
    changedAt.current = now
    action()
  }

  if (!concept) {
    return <ReviewDone ratings={ratings} onExit={() => change(onExit)} />
  }

  return (
    <section aria-label="복습" className="mx-auto max-w-3xl lg:max-w-2xl">
      <div className="flex items-center justify-between gap-4">
        <p className="font-semibold">
          복습{' '}
          <span className="tabular-nums">
            {index + 1} / {total}
          </span>
        </p>
        <Button variant="text" className="-mr-2 shrink-0" onClick={onExit}>
          그만두기
        </Button>
      </div>
      <ProgressBar label="복습 진행" value={index + 1} max={total} className="mt-1 mb-4" />

      {/* key를 바꿔 장마다 제목을 새로 만들고 포커스를 옮긴다 */}
      <ReviewCard
        key={concept.id}
        concept={concept}
        answerOpen={answerOpen}
        gapDays={(rating) => gapDays(concept.id, rating)}
        onOpenAnswer={() => change(() => setAnswerOpen(true))}
        onRate={(rating) =>
          change(() => {
            onRate(concept.id, rating)
            setRatings([...ratings, rating])
            setAnswerOpen(false)
          })
        }
      />
    </section>
  )
}
