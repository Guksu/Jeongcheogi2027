import { useLayoutEffect, useRef } from 'react'
import { Surface } from '../../components/Surface'
import type { TraceTable } from '../../lib/codeTrace'
import { CellValue } from './CellValue'
import { keepVisibleX } from './keepVisible'

/** 손으로 그리는 디버깅 표처럼 한 줄이 한 단계인 변수 표 */
export function TraceTableView({ table }: { table: TraceTable }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const { columns, rows } = table
  const lastStep = rows.length

  // 새 줄은 늘 맨 아래에 생긴다. 바뀐 칸이 옆으로 가려져 있으면 그 칸도 보이게 한다
  useLayoutEffect(() => {
    const box = boxRef.current
    if (!box) return
    box.scrollTop = box.scrollHeight
    const changed = box.querySelector<HTMLElement>('tr[aria-current] td[data-changed]')
    const stepCell = box.querySelector<HTMLElement>('tr[aria-current] th')
    if (changed) keepVisibleX(box, changed, stepCell?.offsetWidth)
  }, [lastStep])

  return (
    <Surface as="section" className="mt-4">
      <h3 className="text-title-4 font-bold">변수 표</h3>
      {rows.length === 0 ? (
        <p className="mt-1 text-sub text-ink-sub">
          '다음 줄'을 누를 때마다 그 줄을 실행한 뒤의 변수 값이 한 줄씩 쌓입니다.
        </p>
      ) : (
        <>
          <div
            ref={boxRef}
            role="region"
            aria-label="변수 표"
            tabIndex={0}
            className="relative isolate mt-3 max-h-[45dvh] min-h-40 overflow-auto"
          >
            {/* 머리칸을 붙여 두려면 테두리를 겹치지 않아야 한다 (border-separate) */}
            <table className="min-w-full border-separate border-spacing-0 text-left text-sub">
              <caption className="sr-only">단계마다 그 줄을 실행한 뒤의 변수 값</caption>
              <thead className="text-caption text-ink-mute">
                <tr className="*:sticky *:top-0 *:border-b *:border-line-strong *:bg-surface *:py-2 *:font-semibold *:whitespace-nowrap">
                  <th scope="col" className="left-0 z-20 px-3 text-right">
                    단계
                  </th>
                  <th scope="col" className="z-10 px-3 text-right">
                    줄 번호
                  </th>
                  {columns.map((name) => (
                    <th key={name} scope="col" className="z-10 px-3 font-mono">
                      {name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {rows.map((row, i) => {
                  const isCurrent = i === rows.length - 1
                  return (
                    <tr
                      key={row.stepIndex}
                      aria-current={isCurrent ? 'step' : undefined}
                      className={`*:border-b *:border-line *:px-3 *:py-2 *:whitespace-pre ${
                        isCurrent ? 'bg-accent-soft' : 'bg-surface'
                      }`}
                    >
                      <th
                        scope="row"
                        className={`sticky left-0 bg-inherit text-right font-mono ${
                          isCurrent ? 'font-bold text-accent' : 'font-medium'
                        }`}
                      >
                        {row.stepIndex + 1}
                      </th>
                      <td className="text-right font-mono">{row.line}</td>
                      {row.cells.map((cell, c) => (
                        <td
                          key={columns[c]}
                          data-changed={
                            cell.change === 'new' || cell.change === 'changed' ? '' : undefined
                          }
                          className="font-mono"
                        >
                          <CellValue cell={cell} />
                        </td>
                      ))}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {columns.length === 0 && (
            <p className="mt-3 text-sub text-ink-sub">아직 만들어진 변수가 없습니다.</p>
          )}
        </>
      )}
    </Surface>
  )
}
