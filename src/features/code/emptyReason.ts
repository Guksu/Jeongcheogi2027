import { filterCodeProblems } from '../../lib/codeTrace'
import type { CodeFilter } from '../../lib/codeTrace'
import type { CodeProblem } from '../../lib/types'

/** 조건에 맞는 문제가 0개일 때 그 까닭을 한두 문장으로 알려 준다 */
export function emptyReason(all: CodeProblem[], filter: CodeFilter): string {
  if (
    filter.sourceType === 'past' &&
    filterCodeProblems(all, { ...filter, language: 'all' }).length === 0
  ) {
    return "기본 데이터에는 실제 기출이 들어 있지 않습니다. '문제 추가' 탭에서 넣을 수 있습니다."
  }
  if (
    filter.language !== 'all' &&
    filterCodeProblems(all, { ...filter, sourceType: 'all' }).length === 0
  ) {
    return "이 언어에는 아직 문제가 없습니다. '문제 추가' 탭에서 넣을 수 있습니다."
  }
  return '이 조건을 모두 만족하는 문제가 없습니다. 출처나 언어를 바꿔 보세요.'
}
