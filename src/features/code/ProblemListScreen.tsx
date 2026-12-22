import { OptionGroup } from '../../components/OptionGroup'
import { Surface } from '../../components/Surface'
import { useFocusOnMount } from '../../hooks/useFocusOnMount'
import type { CodeFilter } from '../../lib/codeTrace'
import { formatExamYear } from '../../lib/examConfig'
import type { CodeProblem } from '../../lib/types'
import { emptyReason } from './emptyReason'

const SOURCE_OPTIONS: { value: CodeFilter['sourceType']; label: string }[] = [
  { value: 'all', label: '전체' },
  { value: 'past', label: '실제 기출만' },
  { value: 'expected', label: '예상 문제만' },
]

const LANGUAGE_OPTIONS: { value: CodeFilter['language']; label: string }[] = [
  { value: 'all', label: '전체' },
  { value: 'C', label: 'C' },
  { value: 'Java', label: 'Java' },
  { value: 'Python', label: 'Python' },
]

function describe(problem: CodeProblem): string {
  const source =
    problem.sourceType === 'past'
      ? `기출 ${formatExamYear(problem.examYear)}`.trim()
      : '예상 문제'
  return [problem.language, source, problem.deletedIn2027 && '2027 개편 제외']
    .filter(Boolean)
    .join(' · ')
}

interface ProblemListScreenProps {
  /** 필터를 걸기 전의 코드 문제 전체 */
  problems: CodeProblem[]
  /** 필터에 맞는 문제 */
  shown: CodeProblem[]
  filter: CodeFilter
  onFilterChange: (filter: CodeFilter) => void
  onOpen: (id: string) => void
  /** 문제에서 돌아왔을 때만 제목으로 포커스를 옮긴다 */
  focusOnMount: boolean
}

export function ProblemListScreen({
  problems,
  shown,
  filter,
  onFilterChange,
  onOpen,
  focusOnMount,
}: ProblemListScreenProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>(focusOnMount)

  return (
    <section>
      <Surface>
        <h2 ref={headingRef} tabIndex={-1} className="text-2xl font-bold outline-none">
          코드 트레이서
        </h2>
        <p className="mt-1 text-ink-sub">
          코드를 한 줄씩 따라가며 변수 값이 어떻게 바뀌는지 봅니다.
        </p>

        <div className="mt-6 grid gap-6">
          <OptionGroup
            label="출처"
            options={SOURCE_OPTIONS}
            value={filter.sourceType}
            onChange={(sourceType) => onFilterChange({ ...filter, sourceType })}
          />
          <OptionGroup
            label="언어"
            options={LANGUAGE_OPTIONS}
            value={filter.language}
            onChange={(language) => onFilterChange({ ...filter, language })}
          />
        </div>
      </Surface>

      <Surface className="mt-4">
        <div role="status">
          <p className="text-xl font-bold">{shown.length}문제</p>
          {shown.length === 0 && (
            <p className="mt-1 text-ink-sub">{emptyReason(problems, filter)}</p>
          )}
        </div>
        {shown.length > 0 && (
          <ul className="-mx-3 mt-2 divide-y divide-line">
            {shown.map((problem) => (
              <li key={problem.id}>
                <button
                  type="button"
                  onClick={() => onOpen(problem.id)}
                  className="flex w-full items-center justify-between gap-4 rounded-xl px-3 py-4 text-left hover:bg-fill"
                >
                  <span className="min-w-0">
                    <span className="block font-semibold">{problem.topic}</span>
                    <span className="block text-sm text-ink-mute">{describe(problem)}</span>
                  </span>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="size-5 shrink-0 text-ink-mute"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m9 6 6 6-6 6" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Surface>
    </section>
  )
}
