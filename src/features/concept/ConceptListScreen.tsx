import { useEffect, useRef } from 'react'
import { OptionGroup } from '../../components/OptionGroup'
import { groupConcepts, nextUnread } from '../../lib/concepts'
import { examConfig } from '../../lib/examConfig'
import type { Concept } from '../../lib/types'
import { ContinueReading } from './ContinueReading'
import { UnitSection } from './UnitSection'
import { unitKey } from './unitKey'

const SUBJECT_OPTIONS = [
  { value: 'all', label: '전체' },
  ...examConfig.written.subjects.map((s) => ({ value: s.id, label: s.name })),
]

interface ConceptListScreenProps {
  concepts: Concept[]
  readIds: string[]
  subjectId: string
  onSubjectChange: (subjectId: string) => void
  /** 펼쳐 둔 주요항목 (unitKey) */
  openUnits: string[]
  onToggleUnit: (key: string) => void
  onOpen: (id: string) => void
  /** 읽기 화면에서 돌아왔을 때 포커스를 옮길 개념. 앱을 처음 열었으면 null */
  returnToId: string | null
}

/** 개념 목록. 이어서 읽을 글을 맨 위에 두고, 나머지는 주요항목마다 접어 둔다 */
export function ConceptListScreen({
  concepts,
  readIds,
  subjectId,
  onSubjectChange,
  openUnits,
  onToggleUnit,
  onOpen,
  returnToId,
}: ConceptListScreenProps) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const returnToIdAtMount = useRef(returnToId)

  const groups = groupConcepts(concepts, examConfig, readIds, subjectId)
  const total = groups.reduce((sum, group) => sum + group.total, 0)
  const read = groups.reduce((sum, group) => sum + group.read, 0)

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
      <h2 ref={headingRef} tabIndex={-1} className="text-3xl font-bold outline-none">
        개념
      </h2>
      {total > 0 && (
        <p className="mt-1 text-ink-sub tabular-nums">
          {total}개 가운데 {read}개를 읽었어요
        </p>
      )}

      {total > 0 && (
        <div className="mt-6">
          <ContinueReading
            concept={nextUnread(concepts, examConfig, readIds, subjectId)}
            hasRead={read > 0}
            onOpen={onOpen}
          />
        </div>
      )}

      <div className="mt-8">
        <OptionGroup
          label="과목"
          options={SUBJECT_OPTIONS}
          value={subjectId}
          onChange={onSubjectChange}
        />
      </div>

      <div ref={listRef} className="mt-8 grid grid-cols-1 gap-12">
        {groups.length === 0 && <p className="text-ink-sub">이 과목에는 아직 개념 글이 없어요.</p>}
        {groups.map((group) => (
          <section key={group.subject.id} aria-labelledby={`concept-subject-${group.subject.id}`}>
            {/* 과목 하나만 볼 때는 이름과 읽은 수가 위에 이미 있어 화면에는 되풀이하지 않는다 */}
            <div
              className={
                subjectId === 'all'
                  ? 'mb-4 flex flex-wrap items-baseline justify-between gap-x-4'
                  : 'sr-only'
              }
            >
              <h3 id={`concept-subject-${group.subject.id}`} className="text-xl font-bold">
                {group.subject.name}
              </h3>
              <p className="text-ink-sub tabular-nums">
                읽음 {group.read} / {group.total}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3">
              {group.units.map((unitGroup) => {
                const key = unitKey({ subject: group.subject.id, unit: unitGroup.unit })
                return (
                  <UnitSection
                    key={key}
                    group={unitGroup}
                    readIds={readIds}
                    open={openUnits.includes(key)}
                    onToggle={() => onToggleUnit(key)}
                    onOpen={onOpen}
                  />
                )
              })}
            </div>
          </section>
        ))}
      </div>
    </section>
  )
}
