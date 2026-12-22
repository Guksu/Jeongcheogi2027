import { formatValue } from '../../lib/codeTrace'
import type { TraceCell } from '../../lib/codeTrace'

const CHANGE_MARK = { new: '새로', changed: '바뀜' } as const

interface CellValueProps {
  cell: TraceCell
  /** 어두운 바탕(표의 지금 단계 줄) 위에 놓이는지 */
  onDark?: boolean
}

/** 새로 생기거나 바뀐 값은 굵게 하고 글자 표시를 붙인다. 색만으로 구분하지 않는다 */
export function CellValue({ cell, onDark = false }: CellValueProps) {
  const quiet = onDark ? 'text-zinc-300' : 'text-zinc-600'

  if (cell.value === null || cell.change === 'absent') {
    return (
      <span className={quiet}>
        <span aria-hidden="true">–</span>
        <span className="sr-only">없음</span>
      </span>
    )
  }
  const text = formatValue(cell.value)
  if (cell.change === 'same') return <span className={quiet}>{text}</span>
  return (
    <>
      <strong className="font-bold">{text}</strong>{' '}
      <span className={`font-sans text-xs ${quiet}`}>{CHANGE_MARK[cell.change]}</span>
    </>
  )
}
