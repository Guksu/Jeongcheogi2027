import { ProgressBar } from '../../components/ProgressBar'
import { Surface } from '../../components/Surface'
import type { ConceptSubjectGroup } from '../../lib/concepts'

interface SubjectNavProps {
  /** 고를 수 있는 과목. '전체'도 들어 있다 */
  options: { value: string; label: string }[]
  /** 모든 과목의 묶음 */
  groups: ConceptSubjectGroup[]
  value: string
  onChange: (subjectId: string) => void
}

/** 넓은 화면의 왼쪽 과목 목차. 좁은 화면에서는 본문의 과목 알약이 같은 일을 한다 */
export function SubjectNav({ options, groups, value, onChange }: SubjectNavProps) {
  return (
    <Surface className="lg:p-3!">
      <nav aria-label="과목">
        <ul className="grid grid-cols-1 gap-1">
          {options.map((option) => {
            const selected = option.value === value
            const counted = groups.filter(
              (group) => option.value === 'all' || group.subject.id === option.value,
            )
            const read = counted.reduce((sum, group) => sum + group.read, 0)
            const total = counted.reduce((sum, group) => sum + group.total, 0)
            return (
              // 막대까지 한 칸으로 눌리고, 포커스 테두리도 칸 전체에 보이게 한다
              <li
                key={option.value}
                className={`relative rounded-xl p-3 -outline-offset-2 outline-accent has-focus-visible:outline-2 ${
                  selected ? 'bg-accent-soft' : 'hover:bg-fill'
                }`}
              >
                <button
                  type="button"
                  aria-current={selected ? 'true' : undefined}
                  onClick={() => onChange(option.value)}
                  className={`flex w-full items-baseline justify-between gap-2 text-left outline-none after:absolute after:inset-0 ${
                    selected ? 'font-semibold text-accent' : 'text-ink'
                  }`}
                >
                  <span className="min-w-0">{option.label}</span>
                  <span
                    className={`shrink-0 text-sub tabular-nums ${selected ? '' : 'text-ink-sub'}`}
                  >
                    <span className="sr-only">읽음 </span>
                    {read} / {total}
                  </span>
                </button>
                {/* 같은 수를 버튼이 이미 읽어 준다 */}
                <div aria-hidden="true" className="mt-2">
                  <ProgressBar value={read} max={total} label={`${option.label}에서 읽은 개념`} />
                </div>
              </li>
            )
          })}
        </ul>
      </nav>
    </Surface>
  )
}
