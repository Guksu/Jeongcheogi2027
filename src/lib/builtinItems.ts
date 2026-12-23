import cardData from '../data/practical_cards.json'
import codeData from '../data/practical_code.json'
import { builtinWritten } from './builtinWritten'
import { mergeItems } from './questionBank'
import type { CodeProblem, Flashcard, StudyItem } from './types'

/*
 * 카드·코드 문제까지 담은 전체 목록. 첫 화면에는 필요 없어 나중에 받는 묶음에 들어간다.
 * 처음부터 뜨는 화면(App, 개념 탭의 오늘 공부·로드맵·목록)에서 이 파일이나 useStudyItems를 불러오지 않는다.
 * 테스트(src/lib/bundle.test.ts)가 확인한다.
 */

/** 앱에 기본으로 들어 있는 문제 */
export const builtinItems: StudyItem[] = [
  ...builtinWritten,
  ...(codeData as CodeProblem[]),
  ...(cardData as Flashcard[]),
]

/** 기본 문제 + 임포트한 문제. 같은 id면 임포트한 것이 이긴다 */
export function combineItems(imported: StudyItem[]): StudyItem[] {
  return mergeItems(builtinItems, imported, 'overwrite').merged
}
