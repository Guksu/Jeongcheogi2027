import { useEffect, useId, useRef } from 'react'
import { Surface } from '../../components/Surface'
import type { ConceptUnitGroup } from '../../lib/concepts'

interface UnitNavProps {
  group: ConceptUnitGroup
  readIds: string[]
  /** 지금 읽는 개념 */
  currentId: string
  onOpen: (id: string) => void
}

/** 넓은 화면의 왼쪽 목차. 같은 주요항목의 다른 글로 바로 옮겨 간다 */
export function UnitNav({ group, readIds, currentId, onOpen }: UnitNavProps) {
  const titleId = useId()
  const currentRef = useRef<HTMLButtonElement>(null)

  // 글을 옮기면 목차가 새로 그려져 맨 위로 돌아간다. 창의 스크롤은 읽기 화면이 뒤이어 맨 위로 맞춘다
  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }, [])

  return (
    <Surface className="lg:p-3!">
      <nav aria-labelledby={titleId}>
        <p id={titleId} className="px-3 py-2 text-sub font-semibold text-ink-sub">
          {group.unit}
        </p>
        <ul>
          {group.concepts.map((concept) => {
            const current = concept.id === currentId
            return (
              <li key={concept.id}>
                <button
                  ref={current ? currentRef : undefined}
                  type="button"
                  aria-current={current ? 'page' : undefined}
                  onClick={() => onOpen(concept.id)}
                  className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sub -outline-offset-2 ${
                    current ? 'bg-accent-soft font-semibold text-accent' : 'text-ink hover:bg-fill'
                  }`}
                >
                  <span className="min-w-0">{concept.title}</span>
                  {readIds.includes(concept.id) && (
                    <>
                      <span className="sr-only">읽음</span>
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        className="size-4 shrink-0 text-accent"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.25"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="m5 12.5 4.5 4.5L19 7.5" />
                      </svg>
                    </>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </nav>
    </Surface>
  )
}
