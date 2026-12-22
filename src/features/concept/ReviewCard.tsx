import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { BottomBar } from '../../components/BottomBar'
import { Button } from '../../components/Button'
import { DisclosureButton } from '../../components/DisclosureButton'
import { Surface } from '../../components/Surface'
import { STEP_KIND_LABEL } from '../../lib/concepts'
import { subjectName } from '../../lib/examConfig'
import type { ReviewRating } from '../../lib/roadmap'
import type { Concept } from '../../lib/types'
import { StepPage } from './StepPage'

interface ReviewCardProps {
  concept: Concept
  answerOpen: boolean
  /** 이 개념을 rating으로 표시하면 며칠 뒤에 다시 나오는지. 더 나오지 않으면 null */
  gapDays: (rating: ReviewRating) => number | null
  onOpenAnswer: () => void
  onRate: (rating: ReviewRating) => void
}

/** Enter를 누르고 있을 때 설명 보기와 표시가 저절로 이어지지 않게 한다 */
function ignoreHeldEnter(event: KeyboardEvent) {
  if (event.key === 'Enter' && event.repeat) event.preventDefault()
}

interface RateButtonProps {
  label: string
  gap: number | null
  primary?: boolean
  onClick: () => void
}

/** 표시 버튼. 이름 아래에 다시 나오는 때를 작게 적는다 */
function RateButton({ label, gap, primary = false, onClick }: RateButtonProps) {
  const when = gap === null ? '복습 끝' : gap === 1 ? '내일 다시' : `${gap}일 뒤`
  const spoken =
    gap === null ? '복습 끝이에요' : gap === 1 ? '내일 다시 나와요' : `${gap}일 뒤에 다시 나와요`

  return (
    <Button
      variant={primary ? 'primary' : 'secondary'}
      className="min-h-14"
      aria-label={`${label}, ${spoken}`}
      onClick={onClick}
    >
      <span className="block">{label}</span>
      <span
        className={`block text-caption font-medium tabular-nums ${primary ? '' : 'text-ink-sub'}`}
      >
        {when}
      </span>
    </Button>
  )
}

/** 복습할 개념 한 장. 개념이 바뀌면 key로 새로 만든다 */
export function ReviewCard({
  concept,
  answerOpen,
  gapDays,
  onOpenAnswer,
  onRate,
}: ReviewCardProps) {
  const [detailOpen, setDetailOpen] = useState(false)
  const detailId = useId()
  const promptId = useId()
  const titleRef = useRef<HTMLHeadingElement>(null)
  const summaryRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  // 자세한 글을 펼치면 화면보다 길어진다. 표시 버튼에 포커스를 두면 넓은 화면에서 답을 건너뛰어 내려가고,
  // 스페이스로 글을 내리려다 표시가 되므로 답의 첫 줄에 둔다
  useEffect(() => {
    if (answerOpen) summaryRef.current?.focus({ preventScroll: true })
  }, [answerOpen])

  /** 장이 바뀌면 포커스가 제목에 있으므로 제목에서도 답을 열 수 있게 한다 */
  function openByKey(event: KeyboardEvent) {
    if (answerOpen || (event.key !== 'Enter' && event.key !== ' ')) return
    event.preventDefault()
    if (!event.repeat) onOpenAnswer()
  }

  const lastStep = concept.steps.length - 1

  return (
    <>
      <Surface>
        <p className="text-caption text-ink-mute">
          {subjectName(concept.subject)} · {concept.unit}
        </p>
        <h2
          ref={titleRef}
          tabIndex={-1}
          aria-describedby={answerOpen ? undefined : promptId}
          onKeyDown={openByKey}
          className="mt-1 text-title-1 font-bold text-balance outline-none lg:text-display"
        >
          {concept.title}
        </h2>
        {answerOpen ? (
          <>
            <p ref={summaryRef} tabIndex={-1} className="mt-3 text-read text-pretty outline-none">
              {concept.summary}
            </p>
            <DisclosureButton
              open={detailOpen}
              controls={detailId}
              onToggle={() => setDetailOpen(!detailOpen)}
              className="mt-4"
            >
              자세히 보기
            </DisclosureButton>
          </>
        ) : (
          <p id={promptId} className="mt-3 text-pretty text-ink-sub">
            뜻을 떠올려 보세요.
          </p>
        )}
      </Surface>

      {/* 첫 단계(뜻)와 마지막 단계(시험 요령)만 다시 보여 준다 */}
      {answerOpen && detailOpen && (
        <div id={detailId} className="mt-4 grid grid-cols-1 gap-4">
          {concept.steps.map(
            (step, i) =>
              (i === 0 || i === lastStep) && (
                <StepPage
                  key={i}
                  step={step}
                  label={STEP_KIND_LABEL[step.kind]}
                  position={`${i + 1}단계`}
                  headingRef={null}
                />
              ),
          )}
        </div>
      )}

      <BottomBar>
        <div role="group" aria-label="복습" onKeyDown={ignoreHeldEnter}>
          {answerOpen ? (
            <div className="grid grid-cols-2 gap-3">
              <RateButton
                label="가물가물해요"
                gap={gapDays('fuzzy')}
                onClick={() => onRate('fuzzy')}
              />
              <RateButton
                primary
                label="기억나요"
                gap={gapDays('remembered')}
                onClick={() => onRate('remembered')}
              />
            </div>
          ) : (
            <Button variant="primary" className="min-h-14 w-full" onClick={onOpenAnswer}>
              설명 보기
            </Button>
          )}
        </div>
      </BottomBar>
    </>
  )
}
