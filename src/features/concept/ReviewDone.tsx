import { useEffect, useRef } from 'react'
import { BottomBar } from '../../components/BottomBar'
import { Button } from '../../components/Button'
import { Surface } from '../../components/Surface'
import type { ReviewRating } from '../../lib/roadmap'

interface ReviewDoneProps {
  /** 이번에 표시한 결과. 복습할 개념이 없었으면 빈 배열 */
  ratings: ReviewRating[]
  onExit: () => void
}

/** 복습의 마무리 장 */
export function ReviewDone({ ratings, onExit }: ReviewDoneProps) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  const total = ratings.length
  const fuzzy = ratings.filter((rating) => rating === 'fuzzy').length

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  return (
    <section className="mx-auto max-w-3xl lg:max-w-2xl">
      <Surface>
        <h2 ref={headingRef} tabIndex={-1} className="text-title-2 font-bold outline-none">
          {total > 0 ? `${total}개를 복습했어요` : '복습할 개념이 없어요'}
        </h2>
        {total > 0 && (
          <p className="mt-2 font-medium text-ink-sub tabular-nums">
            기억나요 {total - fuzzy}개 · 가물가물해요 {fuzzy}개
          </p>
        )}
        {fuzzy > 0 && <p className="mt-4">가물가물한 개념은 내일 다시 나와요.</p>}
      </Surface>

      <BottomBar>
        <Button variant="primary" className="min-h-14 w-full" onClick={onExit}>
          오늘 공부로 돌아가기
        </Button>
      </BottomBar>
    </section>
  )
}
