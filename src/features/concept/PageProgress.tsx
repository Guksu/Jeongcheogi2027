import type { ConceptPage } from '../../lib/concepts'

interface PageProgressProps {
  pages: ConceptPage[]
  /** 보고 있는 장 (0부터) */
  page: number
  onSelect: (page: number) => void
}

/** 장 수만큼 나뉜 진행 막대. 칸을 누르면 그 장으로 간다 */
export function PageProgress({ pages, page, onSelect }: PageProgressProps) {
  return (
    <nav aria-label="읽는 단계" className="mt-2">
      <ol className="flex">
        {pages.map(({ label }, i) => (
          <li key={i} className="min-w-0 flex-1">
            {/* 막대는 얇게 보이지만 누르는 영역은 위로 넉넉히 둔다. 칸 사이도 눌리게 틈은 버튼 안에 넣는다 */}
            <button
              type="button"
              aria-label={`${i + 1}단계 ${label}`}
              aria-current={i === page ? 'step' : undefined}
              onClick={() => onSelect(i)}
              className="flex h-11 w-full items-end rounded-md px-0.5 pb-2"
            >
              <span
                className={`h-1.5 w-full rounded-full ${i <= page ? 'bg-accent' : 'bg-fill-strong'}`}
              />
            </button>
          </li>
        ))}
      </ol>
      <div className="flex justify-between gap-4 px-0.5 text-sm text-ink-mute">
        <p className="tabular-nums">
          {page + 1} / {pages.length}
        </p>
        <p className="max-sm:hidden">← → 키로 넘길 수 있어요</p>
      </div>
    </nav>
  )
}
