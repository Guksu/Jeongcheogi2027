import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { BottomBar } from '../../components/BottomBar'
import { Button } from '../../components/Button'
import { Columns } from '../../components/Columns'
import { PageHeader } from '../../components/PageHeader'
import { useImmersive } from '../../hooks/useImmersive'
import {
  clampPage,
  conceptPages,
  groupConcepts,
  neighborConcepts,
  relatedItems,
} from '../../lib/concepts'
import { examConfig, subjectName } from '../../lib/examConfig'
import type { Concept, StudyItem, WrittenQuestion } from '../../lib/types'
import { BackButton } from './BackButton'
import { ConceptChecks } from './ConceptChecks'
import { PageProgress } from './PageProgress'
import { StepNav } from './StepNav'
import { StepPage } from './StepPage'
import { UnitNav } from './UnitNav'
import { usePageKeys } from './usePageKeys'

interface ConceptReadScreenProps {
  concept: Concept
  /** 다음 개념을 찾을 전체 목록 */
  concepts: Concept[]
  items: StudyItem[]
  readIds: string[]
  /** 보고 있는 장 (0부터) */
  page: number
  onPageChange: (page: number) => void
  onReadChange: (read: boolean) => void
  onAnswer: (question: WrittenQuestion, choice: number) => void
  onOpen: (id: string) => void
  /** 돌아갈 화면의 이름. back은 넓은 화면의 뒤로 버튼, short는 좁은 화면, finish는 다 읽은 뒤의 버튼 */
  exitLabels: { back: string; short: string; finish: string }
  /** 끝 장에 목록 순서의 다음 개념을 보여 줄지. 로드맵의 순서와는 다르다 */
  showNext: boolean
  /** 읽던 장을 남겨 두고 왔던 화면으로 */
  onBack: () => void
  /** 끝까지 읽고 왔던 화면으로 */
  onFinish: () => void
}

/** 개념 하나를 한 장씩 넘기며 읽는 화면. 개념이 바뀌면 key로 새로 만든다 */
export function ConceptReadScreen({
  concept,
  concepts,
  items,
  readIds,
  page: savedPage,
  onPageChange,
  onReadChange,
  onAnswer,
  onOpen,
  exitLabels,
  showNext,
  onBack,
  onFinish,
}: ConceptReadScreenProps) {
  useImmersive(true)
  const rootRef = useRef<HTMLElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const stepTitleRef = useRef<HTMLHeadingElement>(null)
  const checkTitleRef = useRef<HTMLHeadingElement>(null)
  const [hasCleared, setHasCleared] = useState(false)

  const isRead = readIds.includes(concept.id)
  const unitGroup = groupConcepts(concepts, examConfig, readIds, concept.subject)
    .flatMap((group) => group.units)
    .find((group) => group.unit === concept.unit)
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

  /** 넓은 화면은 제목 옆, 좁은 화면은 맨 위 줄에 놓는다. 한 번에 한쪽만 보인다 */
  const readMark = (
    <>
      {/* 읽어 주는 칸은 글이 바뀌기 전부터 있어야 하므로 늘 그려 둔다 */}
      <p role="status" className="text-sub text-ink-sub">
        {!isRead && hasCleared && '읽음 표시를 지웠어요'}
      </p>
      {isRead && (
        <Button variant="text" className="-mr-2" onClick={clearRead}>
          읽음 표시 지우기
        </Button>
      )}
    </>
  )

  return (
    <section ref={rootRef}>
      <Columns
        side={
          <>
            <BackButton label={exitLabels.back} className="mb-2 -outline-offset-2" onClick={onBack} />
            {unitGroup && (
              <UnitNav
                group={unitGroup}
                readIds={readIds}
                currentId={concept.id}
                onOpen={onOpen}
              />
            )}
          </>
        }
        aside={<StepNav pages={pages} page={page} onSelect={goTo} />}
        asideNarrow="hide"
      >
        <div className="lg:max-w-[44rem]">
          <div className="mb-2 flex min-h-12 items-center justify-between gap-4 lg:hidden">
            <BackButton label={exitLabels.short} className="-ml-2 shrink-0" onClick={onBack} />
            <div>{readMark}</div>
          </div>

          <PageHeader
            eyebrow={`${subjectName(concept.subject)} · ${concept.unit}`}
            title={concept.title}
            // 좁은 화면에서는 첫 장에서만 보여 준다. 장마다 되풀이하면 본문이 절반 아래로 밀린다
            subtitle={<span className={isFirst ? '' : 'max-lg:hidden'}>{concept.summary}</span>}
            action={<div className="max-lg:hidden">{readMark}</div>}
            titleRef={titleRef}
          />

          <PageProgress pages={pages} page={page} onSelect={goTo} />

          {/* key를 바꿔 장마다 제목을 새로 만든다. 같은 제목에 다시 포커스하면 화면 읽기가 읽지 않는다 */}
          {current?.type === 'step' && (
            <StepPage
              key={page}
              step={current.step}
              label={current.label}
              position={`${page + 1} / ${pages.length}`}
              headingRef={stepTitleRef}
            />
          )}
          {/* 앞 장에 다녀와도 고른 답이 남도록 지우지 않고 숨기기만 한다 */}
          {last?.type === 'check' && (
            <div hidden={!isLast}>
              <ConceptChecks
                related={last.related}
                position={`${pages.length} / ${pages.length}`}
                headingRef={checkTitleRef}
                onAnswer={onAnswer}
              />
            </div>
          )}

          {isLast && showNext && next && (
            <Button
              variant="text"
              className="mt-4 -ml-2 py-2 text-left"
              onClick={() => onOpen(next.id)}
            >
              다음 개념 · {next.title}
            </Button>
          )}

          <BottomBar className="flex items-center gap-3">
            {!isFirst && (
              <Button className="shrink-0 lg:min-w-40" onClick={() => goTo(page - 1)}>
                이전
              </Button>
            )}
            <p className="ml-auto text-caption text-ink-mute max-lg:hidden">
              ← → 키로 넘길 수 있어요
            </p>
            {isLast ? (
              <Button
                variant="primary"
                className="flex-1 lg:min-w-40 lg:flex-none"
                onClick={finish}
              >
                {isRead ? exitLabels.finish : '다 읽었어요'}
              </Button>
            ) : (
              <Button
                variant="primary"
                className="flex-1 lg:min-w-40 lg:flex-none"
                onClick={() => goTo(page + 1)}
              >
                다음
              </Button>
            )}
          </BottomBar>
        </div>
      </Columns>
    </section>
  )
}
