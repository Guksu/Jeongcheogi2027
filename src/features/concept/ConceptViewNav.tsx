/** 개념 탭의 네 화면 */
export type ConceptView = 'today' | 'roadmap' | 'all' | 'exam'

const VIEWS: { id: ConceptView; label: string }[] = [
  { id: 'today', label: '오늘 공부' },
  { id: 'roadmap', label: '로드맵' },
  { id: 'all', label: '전체 개념' },
  { id: 'exam', label: '시험 일정' },
]

interface ConceptViewNavProps {
  value: ConceptView
  onChange: (view: ConceptView) => void
}

/** 개념 탭 맨 위의 길잡이. 집중하는 화면(읽기, 되살리기, 문제 풀이)에는 두지 않는다 */
export function ConceptViewNav({ value, onChange }: ConceptViewNavProps) {
  return (
    <nav aria-label="개념 화면" className="mb-6 border-b border-line-strong lg:mb-8">
      <ul className="flex gap-4 sm:gap-6">
        {VIEWS.map((view) => {
          const current = view.id === value
          return (
            <li key={view.id}>
              <button
                type="button"
                aria-current={current ? 'page' : undefined}
                onClick={() => {
                  if (!current) onChange(view.id)
                }}
                className={`relative min-h-12 whitespace-nowrap -outline-offset-2 ${
                  current
                    ? 'font-bold text-ink after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:bg-ink'
                    : 'font-medium text-ink-sub hover:text-ink'
                }`}
              >
                {view.label}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
