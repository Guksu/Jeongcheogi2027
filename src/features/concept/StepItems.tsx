import { RichText } from '../../components/RichText'
import type { ConceptStepItem } from '../../lib/types'

interface StepItemsProps {
  items: ConceptStepItem[]
  /** 순서에 뜻이 있어 번호를 붙이는지 */
  ordered: boolean
  /** 번호가 앞 단계에서 이어질 때의 시작 번호 */
  start?: number
}

/** 단계 안의 용어와 풀이 목록 */
export function StepItems({ items, ordered, start = 1 }: StepItemsProps) {
  const List = ordered ? 'ol' : 'ul'

  return (
    <List className="grid grid-cols-1 gap-4" start={ordered ? start : undefined}>
      {items.map(({ term, meaning }, i) => (
        <li key={i} className="flex gap-3">
          {ordered && (
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sub font-semibold text-accent tabular-nums">
              {start + i}
            </span>
          )}
          <div className="min-w-0">
            <p className="font-semibold">
              <RichText text={term} />
            </p>
            <p className="mt-0.5 leading-[1.6875rem] whitespace-pre-wrap">
              <RichText text={meaning} />
            </p>
          </div>
        </li>
      ))}
    </List>
  )
}
