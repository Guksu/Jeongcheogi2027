import { formatValue } from '../../lib/codeTrace'
import type { TraceCell } from '../../lib/codeTrace'

const CHANGE_MARK = { new: '새로', changed: '바뀜' } as const

interface CellValueProps {
  cell: TraceCell
}

/** 새로 생기거나 바뀐 값은 굵게 하고 글자 표시를 붙인다. 색만으로 구분하지 않는다 */
export function CellValue({ cell }: CellValueProps) {
  if (cell.value === null || cell.change === 'absent') {
    return (
      <span className="text-ink-sub">
        <span aria-hidden="true">–</span>
        <span className="sr-only">없음</span>
      </span>
    )
  }
  const text = formatValue(cell.value)
  if (cell.change === 'same') return <span className="text-ink-sub">{text}</span>
  return (
    <>
      <strong className="font-bold">{text}</strong>{' '}
      <span className="font-sans text-caption text-ink-sub">{CHANGE_MARK[cell.change]}</span>
    </>
  )
}
