import { useId } from 'react'
import type { Ref } from 'react'
import { Button } from '../../components/Button'
import { ItemMeta } from '../../components/ItemMeta'
import type { StudyItem } from '../../lib/types'
import { TYPE_LABEL, itemText } from './describe'

interface ItemRowProps {
  item: StudyItem
  /** 방금 되돌린 문제면 포커스를 옮기려고 준다 */
  rowRef?: Ref<HTMLLIElement>
  onRemove: () => void
}

/** 추가한 문제 한 줄 */
export function ItemRow({ item, rowRef, onRemove }: ItemRowProps) {
  const id = useId()

  return (
    <li ref={rowRef} tabIndex={-1} className="flex items-start justify-between gap-3 py-4">
      <div className="min-w-0">
        <p className="line-clamp-2">{itemText(item)}</p>
        <div className="mt-1">
          <ItemMeta item={item} />
          <p id={id} className="text-sm text-zinc-600">
            {TYPE_LABEL[item.type]} · {item.id}
          </p>
        </div>
      </div>
      <Button
        variant="text"
        aria-describedby={id}
        onClick={onRemove}
        className="-mt-2 shrink-0"
      >
        삭제
      </Button>
    </li>
  )
}

interface RemovedRowProps {
  item: StudyItem
  saveFailed: boolean
  rowRef: Ref<HTMLLIElement>
  onUndo: () => void
}

/** 방금 지운 문제가 있던 자리. 다른 동작을 하기 전까지 되돌릴 수 있다 */
export function RemovedRow({ item, saveFailed, rowRef, onUndo }: RemovedRowProps) {
  const id = useId()

  return (
    <li ref={rowRef} tabIndex={-1} className="flex items-start justify-between gap-3 py-4">
      <div id={id} className="min-w-0 text-zinc-600">
        <p>문제를 지웠습니다.</p>
        <p className="text-sm">{item.id}</p>
        {saveFailed && (
          <p className="font-semibold text-red-700">다만 브라우저에 저장하지 못했습니다.</p>
        )}
      </div>
      <Button
        variant="text"
        aria-describedby={id}
        onClick={onUndo}
        className="-mt-2 shrink-0"
      >
        되돌리기
      </Button>
    </li>
  )
}
