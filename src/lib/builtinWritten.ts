import writtenData from '../data/written_questions.json'
import { itemsOfType, mergeItems } from './questionBank'
import type { StudyItem, WrittenQuestion } from './types'

/** 앱에 기본으로 들어 있는 필기 문제. 첫 화면(오늘 공부)이 쓰므로 처음부터 함께 받는다 */
export const builtinWritten = writtenData as WrittenQuestion[]

const builtinWrittenIds = new Set(builtinWritten.map((question) => question.id))

/**
 * 기본 필기 문제 + 임포트한 필기 문제. 같은 id면 임포트한 것이 이긴다.
 * combineItems(builtinItems.ts)의 결과에서 필기 문제만 고른 것과 같은 목록을, 카드·코드 문제를 받지 않고 만든다.
 * 임포트한 문제가 기본 필기 문제와 id가 같으면 종류가 달라도 그 문제를 덮어쓴다(전체 목록과 같게).
 */
export function combineWritten(imported: StudyItem[]): WrittenQuestion[] {
  const incoming = imported.filter(
    (item) => item.type === 'written' || builtinWrittenIds.has(item.id),
  )
  return itemsOfType(mergeItems(builtinWritten, incoming, 'overwrite').merged, 'written')
}
