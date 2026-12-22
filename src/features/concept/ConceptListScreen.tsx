import { useEffect, useRef } from 'react'
import { Columns } from '../../components/Columns'
import { OptionGroup } from '../../components/OptionGroup'
import { PageHeader } from '../../components/PageHeader'
import { SectionHeader } from '../../components/SectionHeader'
import { groupConcepts, nextUnread } from '../../lib/concepts'
import { examConfig } from '../../lib/examConfig'
import type { Concept } from '../../lib/types'
import { ContinueReading } from './ContinueReading'
import { SubjectNav } from './SubjectNav'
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
  /** 읽기 화면에서 돌아왔을 때 포커스를 옮길 개념. 길잡이로 들어왔으면 null */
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

  // 긴 목록에서 읽던 자리를 잃지 않게 한다. 목록에 없거나 길잡이로 들어왔으면 제목으로 간다
  useEffect(() => {
    const id = returnToIdAtMount.current
    const row =
      id === null
        ? null
        : listRef.current?.querySelector<HTMLElement>(`[data-concept-id="${CSS.escape(id)}"]`)
    if (row) {
      row.focus({ preventScroll: true })
      row.scrollIntoView({ block: 'center', behavior: 'instant' })
    } else {
      headingRef.current?.focus({ preventScroll: true })
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  }, [])

  return (
    <Columns
      side={
        <SubjectNav
          options={SUBJECT_OPTIONS}
          groups={groupConcepts(concepts, examConfig, readIds, 'all')}
          value={subjectId}
          onChange={onSubjectChange}
        />
      }
    >
      <PageHeader
        title="전체 개념"
        subtitle={
          total > 0 && (
            <span className="tabular-nums">
              {total}개 가운데 {read}개를 읽었어요
            </span>
          )
        }
        titleRef={headingRef}
      />

      {total > 0 && (
        <ContinueReading
          concept={nextUnread(concepts, examConfig, readIds, subjectId)}
          hasRead={read > 0}
          onOpen={onOpen}
        />
      )}

      {/* 넓은 화면에서는 왼쪽 목차가 같은 일을 한다 */}
      <div className="mt-8 lg:hidden">
        <OptionGroup
          label="과목"
          options={SUBJECT_OPTIONS}
          value={subjectId}
          onChange={onSubjectChange}
        />
      </div>

      <div ref={listRef} className="mt-8 grid grid-cols-1 gap-8 lg:mt-10 lg:gap-10">
        {groups.length === 0 && <p className="text-ink-sub">이 과목에는 아직 개념 글이 없어요.</p>}
        {groups.map((group) => (
          <section key={group.subject.id} aria-labelledby={`concept-subject-${group.subject.id}`}>
            {/* 과목 하나만 볼 때는 이름과 읽은 수가 위에 이미 있어 화면에는 되풀이하지 않는다 */}
            <SectionHeader
              id={`concept-subject-${group.subject.id}`}
              title={group.subject.name}
              // 넓은 화면에서는 같은 수가 왼쪽 목차에 보인다
              aside={
                <span className="lg:hidden">
                  읽음 {group.read} / {group.total}
                </span>
              }
              className={subjectId === 'all' ? '' : 'sr-only'}
            />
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
    </Columns>
  )
}
