import { useEffect, useRef } from 'react'
import { OptionGroup } from '../../components/OptionGroup'
import { groupConcepts } from '../../lib/concepts'
import { examConfig } from '../../lib/examConfig'
import type { Concept } from '../../lib/types'
import { ConceptRow } from './ConceptRow'

const SUBJECT_OPTIONS = [
  { value: 'all', label: '전체' },
  ...examConfig.written.subjects.map((s) => ({ value: s.id, label: s.name })),
]

interface ConceptListScreenProps {
  concepts: Concept[]
  readIds: string[]
  subjectId: string
  onSubjectChange: (subjectId: string) => void
  onOpen: (id: string) => void
  /** 읽기 화면에서 돌아왔을 때 포커스를 옮길 개념. 앱을 처음 열었으면 null */
  returnToId: string | null
}

export function ConceptListScreen({
  concepts,
  readIds,
  subjectId,
  onSubjectChange,
  onOpen,
  returnToId,
}: ConceptListScreenProps) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const returnToIdAtMount = useRef(returnToId)
  const groups = groupConcepts(concepts, examConfig, readIds, subjectId)

  // 긴 목록에서 읽던 자리를 잃지 않게 한다. 다른 과목으로 넘어가 목록에 없으면 제목으로 간다
  useEffect(() => {
    const id = returnToIdAtMount.current
    if (id === null) return
    const row = listRef.current?.querySelector<HTMLElement>(`[data-concept-id="${CSS.escape(id)}"]`)
    if (row) {
      row.focus({ preventScroll: true })
      row.scrollIntoView({ block: 'center', behavior: 'instant' })
    } else {
      headingRef.current?.focus({ preventScroll: true })
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  }, [])

  return (
    <section>
      <h2 ref={headingRef} tabIndex={-1} className="text-xl font-semibold outline-none">
        개념
      </h2>
      <p className="mt-1 text-zinc-600">
        문제를 풀기 전에 읽는 글입니다. 글 아래의 확인 문제로 이해했는지 바로 알아볼 수 있습니다.
      </p>

      <div className="mt-6">
        <OptionGroup
          label="과목"
          options={SUBJECT_OPTIONS}
          value={subjectId}
          onChange={onSubjectChange}
        />
      </div>

      <div ref={listRef} className="mt-8 grid gap-12 border-t border-zinc-200 pt-6">
        {groups.length === 0 && <p className="text-zinc-600">이 과목에는 아직 개념 글이 없습니다.</p>}
        {groups.map(({ subject, units, total, read }) => (
          <section key={subject.id} aria-labelledby={`concept-subject-${subject.id}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <h3 id={`concept-subject-${subject.id}`} className="text-xl font-bold">
                {subject.name}
              </h3>
              <p className="text-zinc-600 tabular-nums">
                읽음 {read} / {total}
              </p>
            </div>
            {units.map(({ unit, concepts: unitConcepts }) => (
              <div key={unit} className="mt-6">
                <h4 className="border-b border-zinc-900 pb-2 font-bold">{unit}</h4>
                <ul className="divide-y divide-zinc-200">
                  {unitConcepts.map((concept) => (
                    <li key={concept.id}>
                      <ConceptRow
                        concept={concept}
                        isRead={readIds.includes(concept.id)}
                        onOpen={() => onOpen(concept.id)}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        ))}
      </div>
    </section>
  )
}
