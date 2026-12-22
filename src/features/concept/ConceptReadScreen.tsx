import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { BottomBar } from '../../components/BottomBar'
import { Button } from '../../components/Button'
import { useImmersive } from '../../hooks/useImmersive'
import { clampPage, conceptPages, neighborConcepts, relatedItems } from '../../lib/concepts'
import { examConfig, subjectName } from '../../lib/examConfig'
import type { Concept, StudyItem, WrittenQuestion } from '../../lib/types'
import { ConceptChecks } from './ConceptChecks'
import { PageProgress } from './PageProgress'
import { StepPage } from './StepPage'
import { usePageKeys } from './usePageKeys'

interface ConceptReadScreenProps {
  concept: Concept
  /** 다음 개념을 찾을 전체 목록 */
  concepts: Concept[]
  items: StudyItem[]
  /** 보고 있는 장 (0부터) */
  page: number
  onPageChange: (page: number) => void
  isRead: boolean
  onReadChange: (read: boolean) => void
  onAnswer: (question: WrittenQuestion, choice: number) => void
  onOpen: (id: string) => void
  /** 읽던 장을 남겨 두고 목록으로 */
  onBack: () => void
  /** 끝까지 읽고 목록으로 */
  onFinish: () => void
}

/** 개념 하나를 한 장씩 넘기며 읽는 화면. 개념이 바뀌면 key로 새로 만든다 */
export function ConceptReadScreen({
  concept,
  concepts,
  items,
  page: savedPage,
  onPageChange,
  isRead,
  onReadChange,
  onAnswer,
  onOpen,
  onBack,
  onFinish,
}: ConceptReadScreenProps) {
  useImmersive(true)
  const rootRef = useRef<HTMLElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const stepTitleRef = useRef<HTMLHeadingElement>(null)
  const checkTitleRef = useRef<HTMLHeadingElement>(null)
  const [hasCleared, setHasCleared] = useState(false)

  const pages = conceptPages(concept, relatedItems(concept, items))
  // 문제를 지워 확인 문제 장이 없어졌을 때를 대비한다
  const page = clampPage(savedPage, pages.length)
  const current = pages[page]
  const last = pages.at(-1)
  const isFirst = page === 0
  const isLast = page === pages.length - 1
  const { next } = neighborConcepts(concepts, examConfig, concept.id)

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  function goTo(target: number) {
    if (target === page || target !== clampPage(target, pages.length)) return
    // 새 장의 제목이 그려진 뒤에 포커스를 옮긴다
    flushSync(() => onPageChange(target))
    const title = pages[target]?.type === 'check' ? checkTitleRef : stepTitleRef
    title.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  usePageKeys(rootRef, (by) => goTo(page + by))

  function clearRead() {
    setHasCleared(true)
    onReadChange(false)
    // 누른 버튼이 사라지므로 포커스를 제목에 둔다
    titleRef.current?.focus({ preventScroll: true })
  }

  function finish() {
    if (!isRead) onReadChange(true)
    onFinish()
  }

  return (
    <section ref={rootRef}>
      <div className="flex min-h-12 items-center justify-between gap-4">
        <Button
          variant="text"
          className="-ml-2 flex shrink-0 items-center gap-1"
          onClick={onBack}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m15 6-6 6 6 6" />
          </svg>
          목록
        </Button>
        <div>
          {/* 읽어 주는 칸은 글이 바뀌기 전부터 있어야 하므로 늘 그려 둔다 */}
          <p role="status" className="text-sm text-ink-sub">
            {!isRead && hasCleared && '읽음 표시를 지웠어요'}
          </p>
          {isRead && (
            <Button variant="text" className="-mr-2" onClick={clearRead}>
              읽음 표시 지우기
            </Button>
          )}
        </div>
      </div>

      <p className="mt-2 text-sm text-ink-mute">
        {subjectName(concept.subject)} · {concept.unit}
      </p>
      <h2 ref={titleRef} tabIndex={-1} className="mt-1 text-xl font-bold outline-none">
        {concept.title}
      </h2>
      {/* 요약은 첫 장에서만 보여 준다. 장마다 되풀이하면 좁은 화면에서 본문이 절반 아래로 밀린다 */}
      {isFirst && <p className="mt-1 text-ink-sub">{concept.summary}</p>}

      <PageProgress pages={pages} page={page} onSelect={goTo} />

      <div className="mt-4">
        {/* key를 바꿔 장마다 제목을 새로 만든다. 같은 제목에 다시 포커스하면 화면 읽기가 읽지 않는다 */}
        {current?.type === 'step' && (
          <StepPage key={page} step={current.step} label={current.label} headingRef={stepTitleRef} />
        )}
        {/* 앞 장에 다녀와도 고른 답이 남도록 지우지 않고 숨기기만 한다 */}
        {last?.type === 'check' && (
          <div hidden={!isLast}>
            <ConceptChecks related={last.related} headingRef={checkTitleRef} onAnswer={onAnswer} />
          </div>
        )}
      </div>

      {isLast && next && (
        <Button variant="text" className="mt-4 -ml-2 py-2 text-left" onClick={() => onOpen(next.id)}>
          다음 개념 · {next.title}
        </Button>
      )}

      <BottomBar className="flex gap-2">
        {!isFirst && (
          <Button className="shrink-0" onClick={() => goTo(page - 1)}>
            이전
          </Button>
        )}
        {isLast ? (
          <Button variant="primary" className="flex-1" onClick={finish}>
            {isRead ? '목록으로' : '다 읽었어요'}
          </Button>
        ) : (
          <Button variant="primary" className="flex-1" onClick={() => goTo(page + 1)}>
            다음
          </Button>
        )}
      </BottomBar>
    </section>
  )
}
