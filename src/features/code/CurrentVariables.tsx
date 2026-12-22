import { useLayoutEffect, useRef } from 'react'
import type { TraceTable } from '../../lib/codeTrace'
import { CellValue } from './CellValue'
import { keepVisibleX } from './keepVisible'
import { useOverflowing } from './useOverflowing'

/**
 * 지금 단계의 변수 값 한 줄 요약. 표의 마지막 줄과 같은 정보다.
 * 높이를 고정하고 넘치면 옆으로 스크롤해서, 변수 수가 달라져도 막대 높이가 그대로다.
 */
export function CurrentVariables({ table }: { table: TraceTable }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const overflowing = useOverflowing(boxRef, table)

  const cells = table.rows.at(-1)?.cells ?? []
  const variables = table.columns.flatMap((name, i) => {
    const cell = cells[i]
    return cell && cell.change !== 'absent' ? [{ name, cell }] : []
  })

  // 바뀐 변수가 옆으로 가려져 있으면 보이게 한다
  useLayoutEffect(() => {
    const box = boxRef.current
    const changed = box?.querySelector<HTMLElement>('[data-changed]')
    if (box && changed) keepVisibleX(box, changed)
  }, [table])

  return (
    <div
      ref={boxRef}
      role="group"
      aria-label="지금 변수 값"
      tabIndex={overflowing ? 0 : undefined}
      className="relative mt-1 h-9 short:mt-0 overflow-x-auto overflow-y-hidden -outline-offset-2 [scrollbar-width:thin]"
    >
      {variables.length === 0 ? (
        <p className="text-zinc-600">
          {table.rows.length === 0 ? '변수 값이 여기에 나옵니다.' : '지금은 변수가 없습니다.'}
        </p>
      ) : (
        <ul className="flex w-max gap-5 font-mono whitespace-pre">
          {variables.map(({ name, cell }) => (
            <li key={name} data-changed={cell.change === 'same' ? undefined : ''}>
              <span className="text-zinc-600">{name} = </span>
              <CellValue cell={cell} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
