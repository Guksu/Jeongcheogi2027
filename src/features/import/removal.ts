import type { Progress } from '../../lib/storage'
import type { StudyItem } from '../../lib/types'

/** 학습 기록 가운데 문제 id를 담은 목록 */
type ProgressList = 'bookmarks' | 'wrongIds' | 'confusedCardIds'

/** 방금 지운 문제 하나. 되돌릴 때 제자리에 넣을 수 있게 위치를 함께 둔다 */
export interface Removal {
  item: StudyItem
  /** 추가한 문제 안에서의 위치 */
  index: number
  /** 문제와 함께 지워진 기록: 목록 이름과 그 안에서의 위치 */
  records: { list: ProgressList; index: number }[]
}

const PROGRESS_LISTS: ProgressList[] = ['bookmarks', 'wrongIds', 'confusedCardIds']

function insertAt<T>(list: T[], index: number, value: T): T[] {
  return [...list.slice(0, index), value, ...list.slice(index)]
}

/** before와 after는 문제를 지우기 전과 지운 뒤의 학습 기록 */
export function captureRemoval(
  importedItems: StudyItem[],
  id: string,
  before: Progress,
  after: Progress,
): Removal | null {
  const index = importedItems.findIndex((item) => item.id === id)
  const item = importedItems[index]
  if (!item) return null
  const records = PROGRESS_LISTS.filter(
    (list) => before[list].includes(id) && !after[list].includes(id),
  ).map((list) => ({ list, index: before[list].indexOf(id) }))
  return { item, index, records }
}

export function restoreItem(current: StudyItem[], { item, index }: Removal): StudyItem[] {
  if (current.some((other) => other.id === item.id)) return current
  return insertAt(current, index, item)
}

export function restoreRecords(current: Progress, { item, records }: Removal): Progress {
  const next = { ...current }
  for (const { list, index } of records) {
    if (!next[list].includes(item.id)) next[list] = insertAt(next[list], index, item.id)
  }
  return next
}
