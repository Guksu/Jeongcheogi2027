import writtenData from '../data/written_questions.json'
import codeData from '../data/practical_code.json'
import cardData from '../data/practical_cards.json'
import type { CodeProblem, Flashcard, ItemType, SourceType, StudyItem, WrittenQuestion } from './types'

/** 앱에 기본으로 들어 있는 문제 */
export const builtinItems: StudyItem[] = [
  ...(writtenData as WrittenQuestion[]),
  ...(codeData as CodeProblem[]),
  ...(cardData as Flashcard[]),
]

/** 같은 id가 이미 있을 때: 새 것으로 덮어쓰기 / 기존 것을 두고 건너뛰기 */
export type MergeMode = 'overwrite' | 'skip'

export interface MergeResult {
  merged: StudyItem[]
  /** 새로 들어간 id */
  added: string[]
  /** 덮어쓴 id */
  updated: string[]
  /** 건너뛴 id */
  skipped: string[]
}

/**
 * base에 incoming을 합친다. 순서는 base를 유지하고 새 항목은 뒤에 붙인다.
 */
export function mergeItems(
  base: StudyItem[],
  incoming: StudyItem[],
  mode: MergeMode,
): MergeResult {
  const merged = [...base]
  const position = new Map(base.map((item, i) => [item.id, i]))
  const added: string[] = []
  const updated: string[] = []
  const skipped: string[] = []

  for (const item of incoming) {
    const at = position.get(item.id)
    if (at === undefined) {
      position.set(item.id, merged.length)
      merged.push(item)
      added.push(item.id)
    } else if (mode === 'overwrite') {
      merged[at] = item
      updated.push(item.id)
    } else {
      skipped.push(item.id)
    }
  }
  return { merged, added, updated, skipped }
}

/** 기본 문제 + 임포트한 문제. 같은 id면 임포트한 것이 이긴다 */
export function combineItems(imported: StudyItem[]): StudyItem[] {
  return mergeItems(builtinItems, imported, 'overwrite').merged
}

export interface ItemFilter {
  /** 전체 / 실제 기출만 / 예상 문제만 */
  sourceType: 'all' | SourceType
  /** 전체 또는 과목 id */
  subject: 'all' | string
  /** 2027 개편 제외 항목 숨기기 */
  hideDeleted: boolean
}

export const DEFAULT_FILTER: ItemFilter = { sourceType: 'all', subject: 'all', hideDeleted: true }

export function filterItems<T extends StudyItem>(items: T[], filter: ItemFilter): T[] {
  return items.filter(
    (item) =>
      (filter.sourceType === 'all' || item.sourceType === filter.sourceType) &&
      (filter.subject === 'all' || item.subject === filter.subject) &&
      !(filter.hideDeleted && item.deletedIn2027),
  )
}

type ItemOfType<K extends ItemType> = Extract<StudyItem, { type: K }>

/** 종류별로 골라낸다. 예: itemsOfType(items, 'written') */
export function itemsOfType<K extends ItemType>(items: StudyItem[], type: K): ItemOfType<K>[] {
  return items.filter((item): item is ItemOfType<K> => item.type === type)
}
