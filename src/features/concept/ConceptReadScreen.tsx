import { useEffect, useRef, useState } from 'react'
import { Button } from '../../components/Button'
import { neighborConcepts } from '../../lib/concepts'
import { examConfig, subjectName } from '../../lib/examConfig'
import type { Concept, StudyItem, WrittenQuestion } from '../../lib/types'
import { ConceptArticle } from './ConceptArticle'
import { ConceptChecks } from './ConceptChecks'

interface ConceptReadScreenProps {
  concept: Concept
  /** 앞뒤 개념을 찾을 전체 목록 */
  concepts: Concept[]
  items: StudyItem[]
  isRead: boolean
  onReadChange: (read: boolean) => void
  onAnswer: (question: WrittenQuestion, choice: number) => void
  onOpen: (id: string) => void
  onBack: () => void
}

/** 개념 하나를 읽는 화면. 개념이 바뀌면 key로 새로 만든다 */
export function ConceptReadScreen({
  concept,
  concepts,
  items,
  isRead,
  onReadChange,
  onAnswer,
  onOpen,
  onBack,
}: ConceptReadScreenProps) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  const [hasToggled, setHasToggled] = useState(false)
  const { prev, next } = neighborConcepts(concepts, examConfig, concept.id)

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  function toggleRead() {
    setHasToggled(true)
    onReadChange(!isRead)
  }

  return (
    <section>
      <Button variant="text" className="-mt-4 -ml-2" onClick={onBack}>
        목록으로
      </Button>
      <p className="mt-2 text-sm text-zinc-600">
        {subjectName(concept.subject)} · {concept.unit}
      </p>
      <h2 ref={headingRef} tabIndex={-1} className="mt-1 text-2xl font-bold outline-none">
        {concept.title}
      </h2>

      <ConceptArticle concept={concept} />

      <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button variant={isRead ? 'secondary' : 'primary'} onClick={toggleRead}>
          {isRead ? '읽음 표시 지우기' : '읽었어요'}
        </Button>
        <p role="status" className="text-zinc-600">
          {isRead ? '읽음으로 표시했습니다.' : hasToggled ? '읽음 표시를 지웠습니다.' : ''}
        </p>
      </div>

      <ConceptChecks concept={concept} items={items} onAnswer={onAnswer} />

      <nav
        aria-label="개념 넘기기"
        className="mt-12 grid grid-cols-2 gap-2 border-t border-zinc-200 pt-6"
      >
        <Button disabled={prev === null} onClick={() => prev && onOpen(prev.id)}>
          이전 개념
        </Button>
        <Button disabled={next === null} onClick={() => next && onOpen(next.id)}>
          다음 개념
        </Button>
      </nav>
    </section>
  )
}
