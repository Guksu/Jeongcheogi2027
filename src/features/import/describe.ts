import type { Progress } from '../../lib/storage'
import type { ItemType, StudyItem } from '../../lib/types'
import type { ValidationError } from '../../lib/validate'

export const ITEM_TYPES: ItemType[] = ['written', 'code', 'card']

export const TYPE_LABEL: Record<ItemType, string> = {
  written: '필기',
  code: '코드',
  card: '카드',
}

/** "필기 3개 · 코드 1개 · 카드 0개" */
export function describeTypes(counts: Record<ItemType, number>): string {
  return ITEM_TYPES.map((type) => `${TYPE_LABEL[type]} ${counts[type]}개`).join(' · ')
}

/** "북마크 3개, 틀린 문제 2개, 헷갈린 카드 0개" */
export function describeProgress(progress: Progress): string {
  return [
    `북마크 ${progress.bookmarks.length}개`,
    `틀린 문제 ${progress.wrongIds.length}개`,
    `헷갈린 카드 ${progress.confusedCardIds.length}개`,
  ].join(', ')
}

export function isProgressEmpty(progress: Progress): boolean {
  return (
    progress.bookmarks.length + progress.wrongIds.length + progress.confusedCardIds.length === 0
  )
}

/** 오류가 하나라도 있는 문제의 수. 전체에 대한 오류(-1)는 세지 않는다 */
export function failedItemCount(errors: ValidationError[]): number {
  return new Set(errors.filter((e) => e.index >= 0).map((e) => e.index)).size
}

/** 목록에 보여 줄 문제 글 */
export function itemText(item: StudyItem): string {
  return item.type === 'code' ? item.prompt : item.question
}
