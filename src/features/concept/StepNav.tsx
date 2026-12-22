import { useId } from 'react'
import { Surface } from '../../components/Surface'
import type { ConceptPage } from '../../lib/concepts'

interface StepNavProps {
  pages: ConceptPage[]
  /** 보고 있는 장 (0부터) */
  page: number
  onSelect: (page: number) => void
}

/** 아주 넓은 화면의 오른쪽 단계 목록. 그보다 좁으면 PageProgress가 같은 일을 한다 */
export function StepNav({ pages, page, onSelect }: StepNavProps) {
  const titleId = useId()

  return (
    <Surface className="lg:p-3!">
      <nav aria-labelledby={titleId}>
        <p id={titleId} className="px-3 py-2 text-sub font-semibold text-ink-sub">
          이 글의 단계
        </p>
        <ol>
          {pages.map(({ label }, i) => (
            <li key={i}>
              <button
                type="button"
                aria-label={`${i + 1}단계 ${label}`}
                aria-current={i === page ? 'step' : undefined}
                onClick={() => onSelect(i)}
                className={`flex min-h-11 w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sub -outline-offset-2 ${
                  i === page
                    ? 'bg-accent-soft font-semibold text-accent'
                    : 'text-ink-sub hover:bg-fill hover:text-ink'
                }`}
              >
                <span className="w-4 shrink-0 tabular-nums">{i + 1}</span>
                {label}
              </button>
            </li>
          ))}
        </ol>
      </nav>
    </Surface>
  )
}
