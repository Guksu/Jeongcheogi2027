import type { ConceptPage } from '../../lib/concepts'

interface PageProgressProps {
  pages: ConceptPage[]
  /** 보고 있는 장 (0부터) */
  page: number
  onSelect: (page: number) => void
}

/** 장 수만큼 나뉜 진행 막대. 칸을 누르면 그 장으로 간다. 더 넓은 화면에서는 StepNav가 대신한다 */
export function PageProgress({ pages, page, onSelect }: PageProgressProps) {
  return (
    // 누르는 영역의 위쪽이 비어 보이므로 제목 덩어리의 아래 여백과 겹친다
    <nav aria-label="읽는 단계" className="-mt-6 mb-2 xl:hidden">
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
                className={`h-1.5 w-full rounded-full ${i <= page ? 'bg-accent' : 'bg-track'}`}
              />
            </button>
          </li>
        ))}
      </ol>
    </nav>
  )
}
