import { useId } from 'react'
import { ProgressBar } from '../../components/ProgressBar'
import { Surface } from '../../components/Surface'
import type { ConceptUnitGroup } from '../../lib/concepts'
import { ConceptRow } from './ConceptRow'

interface UnitSectionProps {
  group: ConceptUnitGroup
  readIds: string[]
  open: boolean
  onToggle: () => void
  onOpen: (id: string) => void
}

/** 주요항목 하나. 머리를 누르면 개념 줄이 펼쳐진다 */
export function UnitSection({ group, readIds, open, onToggle, onOpen }: UnitSectionProps) {
  const listId = useId()

  return (
    <Surface>
      {/* 진행 막대는 버튼 안에 넣으면 따로 읽히지 않는다. 밖에 두고 누르는 영역만 막대까지 넓힌다 */}
      <div className="relative">
        <h4>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={open ? listId : undefined}
            onClick={onToggle}
            className="flex min-h-11 w-full items-center justify-between gap-4 text-left after:absolute after:inset-0"
          >
            <span className="min-w-0 text-title-4 font-bold">{group.unit}</span>
            <span className="flex shrink-0 items-center gap-1 text-sub text-ink-sub">
              <span className="tabular-nums">
                <span className="sr-only">읽음 </span>
                {group.read} / {group.concepts.length}
              </span>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className={`size-5 text-ink-mute ${open ? 'rotate-180' : ''}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </span>
          </button>
        </h4>
        <ProgressBar
          value={group.read}
          max={group.concepts.length}
          label={`${group.unit}에서 읽은 개념`}
          className="mt-2"
        />
      </div>

      {open && (
        <ul id={listId} className="mt-4 -mb-3 divide-y divide-line">
          {group.concepts.map((concept, i) => (
            <li key={concept.id}>
              <ConceptRow
                concept={concept}
                number={i + 1}
                isRead={readIds.includes(concept.id)}
                onOpen={() => onOpen(concept.id)}
              />
            </li>
          ))}
        </ul>
      )}
    </Surface>
  )
}
